import {after} from "next/server";
import {createClient} from "@supabase/supabase-js";
import {timingSafeEqual} from "node:crypto";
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
 try{
  // Fail closed when the database rate limiter cannot be reached.
  const guard=await admin.rpc("cave_claim_pin_attempt");
  if(guard.error||!guard.data||typeof guard.data.allowed!=="boolean")return reply({error:"PIN-innlogging er ikke tilgjengelig. Kontroller databaseoppsettet."},503);
  if(!guard.data.allowed)return reply({error:"For mange forsøk. Prøv igjen senere."},429,Math.max(1,Number(guard.data.retry_after)||3600));
  if(!timingSafeEqual(Buffer.from(pin),Buffer.from(secret)))return reply({error:"Feil PIN. Prøv igjen."},401);
  // Once the PIN is verified, perform the independent account check and
  // proof generation in parallel. Both must succeed before token exchange.
  const [account,link]=await Promise.all([
   admin.rpc("cave_pin_account",{p_email:email}),
   admin.auth.admin.generateLink({type:"magiclink",email})
  ]);
  if(account.error||!account.data)return reply({error:"Eierkontoen må være opprettet og bekreftet i Supabase."},503);
  if(link.error||link.data.user?.id!==account.data||!link.data.properties?.hashed_token)return reply({error:"Kunne ikke åpne eierkontoen. Prøv igjen senere."},503);
  const client=createClient(supabaseUrl,publishableKey,opts);
  const result=await client.auth.verifyOtp({token_hash:link.data.properties.hashed_token,type:"email"});
  const session=result.data.session;
  if(result.error||!session||session.user.id!==account.data)return reply({error:"Kunne ikke opprette en sikker økt. Prøv igjen senere."},503);
  after(async()=>{await admin.rpc("cave_reset_pin_attempts")});
  return reply({access_token:session.access_token,refresh_token:session.refresh_token});
 }catch{return reply({error:"Kunne ikke koble til innloggingen. Prøv igjen senere."},503)}
}
