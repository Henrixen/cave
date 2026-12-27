import {getUser,allowedToUseAPI} from "../../../lib/supabase-server";
export const dynamic="force-dynamic";
const checked=new Map<string,{available:boolean;expires:number}>(),limits=new Map<string,{count:number;until:number}>();
const photos=new Map<string,{bytes:Uint8Array;expires:number}>();
let dummy:Promise<Uint8Array>|undefined;
async function bytes(id:string){
 const response=await fetch("https://bilder.vinmonopolet.no/cache/515x515-0/"+id+"-1.jpg",{cache:"no-store",redirect:"error",signal:AbortSignal.timeout(8000)});
 if(!response.ok||!response.headers.get("content-type")?.startsWith("image/")||Number(response.headers.get("content-length"))>2000000)throw Error("Bilde ikke tilgjengelig");
 const value=new Uint8Array(await response.arrayBuffer());if(!value.length||value.length>2000000)throw Error("Ugyldig bilde");return value;
}
const reply=(value:unknown,status=200)=>Response.json(value,{status,headers:{"Cache-Control":"private, no-store"}});
export async function GET(req:Request){
 const user=await getUser(req);if(!user)return reply({error:"Logg inn på nytt."},401);
 if(!allowedToUseAPI(user.email))return reply({error:"Ingen tilgang."},403);
 const params=new URL(req.url).searchParams,render=params.get("render")==="1";
 const input=params.get("id")||"";
 if(!/^\d{1,12}$/.test(input))return reply({error:"Ugyldig produkt-ID."},400);
 const id=input.replace(/^0+/,"")||"0",cached=checked.get(id);if(cached&&cached.expires>Date.now()&&!render)return reply({available:cached.available});
 const photo=photos.get(id);if(render&&photo&&photo.expires>Date.now())return new Response(photo.bytes.slice().buffer,{headers:{"Content-Type":"image/jpeg","Cache-Control":"private, max-age=300","X-Content-Type-Options":"nosniff"}});
 let limit=limits.get(user.id);if(!limit||limit.until<Date.now()){limit={count:0,until:Date.now()+60000};limits.set(user.id,limit)}
 if(limit.count>=24)return reply({error:"Vent litt før flere bilder hentes."},429);limit.count++;
 if(limits.size>1000)for(const [key,value] of limits)if(value.until<Date.now())limits.delete(key);
 try{
  // Missing product IDs return a valid JPEG silhouette. Do not treat it as a photo.
  dummy??=bytes("0").catch(error=>{dummy=undefined;throw error});
  const [image,placeholder]=await Promise.all([bytes(id),dummy]);
  const available=image.length!==placeholder.length||image.some((value,i)=>value!==placeholder[i]);
  checked.set(id,{available,expires:Date.now()+3600000});if(checked.size>1000)checked.delete(checked.keys().next().value!);
  if(available){photos.set(id,{bytes:image,expires:Date.now()+300000});if(photos.size>12)photos.delete(photos.keys().next().value!)}
  if(render)return available?new Response(image.slice().buffer,{headers:{"Content-Type":"image/jpeg","Cache-Control":"private, max-age=300","X-Content-Type-Options":"nosniff"}}):reply({error:"Bilde mangler."},404);
  return reply({available});
 }catch{return reply({error:"Bildet kunne ikke kontrolleres. Prøv igjen."},502)}
}
