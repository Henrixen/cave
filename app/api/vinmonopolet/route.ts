import {randomUUID} from "node:crypto";
import {getUser,adminClient,allowedToUseAPI} from "../../../lib/supabase-server";
import {fetchVMP,cacheVMP,vinmonopoletOwner} from "../../../lib/vinmonopolet";
export const dynamic="force-dynamic";
export const maxDuration=60;
const reply=(body:unknown,status=200)=>Response.json(body,{status,headers:{"Cache-Control":"private, no-store"}});
async function authorized(req:Request){
 const user=await getUser(req);return user&&allowedToUseAPI(user.email)&&vinmonopoletOwner(user.email)?user:null;
}
export async function GET(req:Request){
 const user=await authorized(req);if(!user)return reply({error:"Ingen tilgang til denne private Vinmonopolet-koblingen."},403);
 const admin=adminClient();if(!admin)return reply({error:"Supabase-servernøkkel mangler."},503);
 const [count,sync]=await Promise.all([
  admin.from("cave_vmp_products").select("product_id",{head:true,count:"exact"}).eq("user_id",user.id),
  admin.from("cave_vmp_sync").select("next_start,complete,updated_at").eq("user_id",user.id).maybeSingle()
 ]);
 return reply({configured:!!process.env.VINMONOPOLET_API_KEY,ready:!count.error&&!sync.error,count:count.count||0,sync:sync.data,
  error:count.error||sync.error?"Kjør cave_vinmonopolet.sql i Supabase.":undefined});
}
export async function POST(req:Request){
 const user=await authorized(req);if(!user)return reply({error:"Ingen tilgang."},403);
 if(!process.env.VINMONOPOLET_API_KEY)return reply({error:"VINMONOPOLET_API_KEY mangler i Vercel."},503);
 const admin=adminClient();if(!admin)return reply({error:"Supabase-servernøkkel mangler."},503);
 if(new URL(req.url).searchParams.get("op")==="test"){
  try{
   const sample=await fetchVMP(new URLSearchParams({maxResults:"1",start:"0"}),user.id);
   return reply({connected:true,returned:sample.rows.length});
  }catch(e:any){return reply({error:e.message},502)}
 }
 const now=new Date().toISOString(),token=randomUUID();
 // Reserve the current cursor; multiple devices cannot process competing pages.
 const initial=await admin.from("cave_vmp_sync").upsert({user_id:user.id},{onConflict:"user_id",ignoreDuplicates:true});
 if(initial.error)return reply({error:"Kjør cave_vinmonopolet.sql først."},503);
 const claimed=await admin.from("cave_vmp_sync").update({token,locked_until:new Date(Date.now()+120000).toISOString()}).eq("user_id",user.id).lte("locked_until",now).select("next_start,complete").maybeSingle();
 if(claimed.error||!claimed.data)return reply({error:"En synkronisering pågår. Prøv om to minutter."},409);
 try{
  const start=claimed.data.complete?0:claimed.data.next_start,limit=500;
  const result=await fetchVMP(new URLSearchParams({start:String(start),maxResults:String(limit)}),user.id);
  await cacheVMP(result.rows,user.id);
  const next=start+result.rows.length;
  const complete=result.rows.length<limit||(result.total!==undefined&&next>=result.total);
  const saved=await admin.from("cave_vmp_sync").update({next_start:next,complete,updated_at:new Date().toISOString(),locked_until:now,token:null}).eq("user_id",user.id).eq("token",token);
  if(saved.error)throw Error("Kunne ikke lagre fremdrift. Siste side kan hentes igjen.");
  return reply({processed:result.rows.length,next,total:result.total,complete});
 }catch(e:any){return reply({error:e.message||"Synkronisering mislyktes."},502)}
 finally{await admin.from("cave_vmp_sync").update({locked_until:now,token:null}).eq("user_id",user.id).eq("token",token)}
}
