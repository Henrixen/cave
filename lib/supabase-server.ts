import {createClient} from "@supabase/supabase-js";
import {supabaseUrl,publishableKey} from "./config";
import type {Provider,Quota} from "../app/wine-data";
const options={auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false}};
export async function getUser(request:Request){
 const token=request.headers.get("Authorization")?.match(/^Bearer (\S+)$/i)?.[1];
 if(!token)return null;
 try{const client=createClient(supabaseUrl,publishableKey,options);const {data,error}=await client.auth.getUser(token);return error?null:data.user}catch{return null}
}
export function allowedToUseAPI(email?:string){
 const allowed=(process.env.CAVE_ALLOWED_EMAILS||"").split(",").map(x=>x.trim().toLowerCase()).filter(Boolean);
 return !!email&&allowed.includes(email.toLowerCase());
}
export function adminClient(){
 const key=process.env.SUPABASE_SECRET_KEY||process.env.SUPABASE_SERVICE_ROLE_KEY;
 return key?createClient(supabaseUrl,key,options):null;
}
export async function logUsage(userId:string,provider:Provider|"openfoodfacts",operation:"search"|"detail"|"barcode",status:number|null,elapsed:number,quota?:Quota,used?:number){
 const admin=adminClient();if(!admin)return;
 try{await admin.from("cave_api_usage_log").insert({user_id:userId,provider:provider==="vinmonopolet"?"other":provider,operation,status_code:status,credits_used:used??null,quota_remaining:quota?.remaining??null,quota_resets_at:quota?.reset??null,elapsed_ms:Math.round(elapsed)})}catch{/* API result remains usable if logging temporarily fails. */}
}
export async function usage(userId:string){
 const admin=adminClient();if(!admin)return null;
 try{
 const now=new Date(),day=new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth(),now.getUTCDate())).toISOString(),month=new Date(Date.UTC(now.getUTCFullYear(),now.getUTCMonth(),1)).toISOString();
 const [w,v]=await Promise.all([
  admin.from("cave_api_usage_log").select("id",{count:"exact",head:true}).eq("provider","wineapi").gte("created_at",day),
  admin.from("cave_api_usage_log").select("id",{count:"exact",head:true}).eq("provider","winevery").gte("created_at",month).eq("credits_used",1)
 ]);
 if(w.error||v.error)return null;
 return {wineapi:{used:w.count??0,limit:100,period:"day"},winevery:{used:v.count??0,limit:250,period:"month"}};
 }catch{return null}
}
