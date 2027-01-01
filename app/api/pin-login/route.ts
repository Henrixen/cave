import {after} from "next/server";
import {createClient} from "@supabase/supabase-js";
import {timingSafeEqual,randomUUID} from "node:crypto";
import {adminClient,allowedToUseAPI} from "../../../lib/supabase-server";
import {supabaseUrl,publishableKey} from "../../../lib/config";

export const runtime="nodejs";
export const dynamic="force-dynamic";
export const maxDuration=25;
const opts={auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}};
function reply(body:Record<string,unknown>,status=200,retryAfter?:number){
 const headers:Record<string,string>={"Cache-Control":"no-store, private","Pragma":"no-cache"};
 if(retryAfter)headers["Retry-After"]=String(retryAfter);
 return Response.json(body,{status,headers});
}
// Never log upstream objects/messages: they can include account or credential data.
const knownCodes=new Set(['otp_expired','otp_disabled','over_request_rate_limit','over_email_send_rate_limit','email_provider_disabled','provider_disabled','user_banned','user_not_found','email_not_confirmed','signup_disabled','bad_jwt','captcha_failed','unexpected_failure','conflict','request_timeout','invalid_api_key','owner_mismatch','missing_session','invalid_link','account_unavailable','attempt_guard_unavailable','network_error','42883','42501','PGRST202']);
function failureCode(error:unknown,fallback='unexpected_failure'){
 const e=error as {code?:unknown;status?:unknown;message?:unknown;name?:unknown}|null;
 if(typeof e?.code==='string'&&knownCodes.has(e.code))return e.code;
 const message=typeof e?.message==='string'?e.message:'';
 if(/invalid api key|invalid apikey/i.test(message))return 'invalid_api_key';
 if(e?.status===429)return 'over_request_rate_limit';
 if(e?.name==='AbortError'||e?.name==='TimeoutError')return 'request_timeout';
 return fallback;
}
function failed(step:string,error:unknown,message:string,fallback='unexpected_failure'){
 const reference=randomUUID(),code=failureCode(error,fallback);
 const upstream=(error as {status?:unknown}|null)?.status;
 console.error('cave_pin_login_failed',{step,code,reference,status:typeof upstream==='number'?upstream:null});
 const rateLimited=code==='over_request_rate_limit'||code==='over_email_send_rate_limit';
 const detail=code==='invalid_api_key'?'Supabase-tilgangen er feil konfigurert.':code==='otp_expired'?'Innloggingsnøkkelen er utløpt eller erstattet av en annen innlogging.':rateLimited?'Supabase har midlertidig begrenset innloggingen. Prøv igjen senere.':message;
 return reply({error:detail+' Feilkode: '+code+'. Referanse: '+reference,code,reference},rateLimited?429:503,rateLimited?60:undefined);
}
let lastWarm=0;
// Start the runtime and the outbound connection while the keypad is visible.
// This endpoint never claims an attempt, checks a PIN or creates a session.
export async function HEAD(){
 const now=Date.now();
 if(now-lastWarm>60000){lastWarm=now;after(async()=>{try{await fetch(supabaseUrl+'/auth/v1/health',{headers:{apikey:publishableKey},cache:'no-store',signal:AbortSignal.timeout(3000)})}catch{/* Warming is optional; POST remains authoritative. */}})}
 return new Response(null,{status:204,headers:{'Cache-Control':'no-store, private'}});
}
export async function POST(request:Request){
 // Require the PIN to be explicitly provided with a JSON POST.
 if(!request.headers.get("content-type")?.toLowerCase().startsWith("application/json"))return reply({error:"Ugyldig forespørsel."},415);
 const secret=process.env.CAVE_PIN_CODE||"";
 const allowed=(process.env.CAVE_ALLOWED_EMAILS||"").split(",").map(e=>e.trim().toLowerCase()).filter(Boolean);
 const email=(process.env.CAVE_PIN_EMAIL|| (allowed.length===1?allowed[0]:"")).trim().toLowerCase();
 const admin=adminClient();
 if(!/^\d{4}$/.test(secret)||!email||!allowedToUseAPI(email)||!admin)return reply({error:"PIN-innlogging er ikke konfigurert på serveren."},503);
 let pin:unknown;
 try{const body=await request.json();pin=body?.pin}catch{return reply({error:"Ugyldig forespørsel."},400)}
 if(typeof pin!=="string"||!/^\d{4}$/.test(pin))return reply({error:"Skriv fire siffer."},400);
 let step="attempt_guard";
 try{
  // Fail closed when the database rate limiter cannot be reached.
  const guard=await admin.rpc("cave_claim_pin_attempt");
  if(guard.error||!guard.data||typeof guard.data.allowed!=="boolean")return failed(step,guard.error,"PIN-innlogging er ikke tilgjengelig. Kontroller databaseoppsettet.","attempt_guard_unavailable");
  if(!guard.data.allowed)return reply({error:"For mange forsøk. Prøv igjen senere."},429,Math.max(1,Number(guard.data.retry_after)||3600));
  if(!timingSafeEqual(Buffer.from(pin),Buffer.from(secret)))return reply({error:"Feil PIN. Prøv igjen."},401);
  // Once the PIN is verified, perform the independent account check and
  // proof generation in parallel. Both must succeed before token exchange.
  step="account_and_link";
  const [account,link]=await Promise.all([
   admin.rpc("cave_pin_account",{p_email:email}),
   admin.auth.admin.generateLink({type:"magiclink",email})
  ]);
  if(account.error||!account.data)return failed("account_check",account.error,"Eierkontoen må være opprettet og bekreftet i Supabase.","account_unavailable");
  if(link.error||link.data.user?.id!==account.data||!link.data.properties?.hashed_token)return failed("generate_link",link.error,"Kunne ikke åpne eierkontoen. Prøv igjen senere.","invalid_link");
  step="session_exchange";
  const client=createClient(supabaseUrl,publishableKey,opts);
  const result=await client.auth.verifyOtp({token_hash:link.data.properties.hashed_token,type:"email"});
  const session=result.data.session;
  if(result.error)return failed(step,result.error,"Kunne ikke opprette en sikker økt. Prøv igjen senere.");
  if(!session?.access_token||!session.refresh_token||!session.user)return failed(step,null,"Supabase returnerte ingen fullstendig innloggingsøkt.","missing_session");
  if(session.user.id!==account.data)return failed(step,null,"Innloggingen ble stoppet fordi økten tilhører en annen konto.","owner_mismatch");
  after(async()=>{await admin.rpc("cave_reset_pin_attempts")});
  return reply({access_token:session.access_token,refresh_token:session.refresh_token,user_id:session.user.id,session});
 }catch(error){return failed(step,error,"Kunne ikke koble til innloggingen. Prøv igjen senere.","network_error")}
}
