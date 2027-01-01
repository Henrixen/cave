import {vmpSearchQueries,matchesWineQuery} from "../../../lib/wine-query";
import {searchArchive,archiveDetail,type ArchiveProvider} from "../../../lib/wine-archives";
import archiveManifest from "../../../data/wine-archives/manifest.json";
import {searchName} from "../../../lib/wine-search";
import {cachedVMPSearch,fetchVMP,cacheVMP,normalizeVMP,vinmonopoletOwner} from "../../../lib/vinmonopolet";
import {getUser,allowedToUseAPI,logUsage,usage} from "../../../lib/supabase-server";
import {matchingBottleImages,matchesFrom,normalizeWine,type Provider,type Quota} from "../../wine-data";
export const dynamic="force-dynamic";
export const maxDuration=45;
const reply=(data:unknown,status=200)=>Response.json(data,{status,headers:{"Cache-Control":"private, no-store"}});
const key=(p:Provider)=>p==="wineapi"?process.env.WINEAPI_API_KEY:process.env.WINEVERY_API_KEY;
function quota(r:Response,d:any,p:Provider):Quota{
 const value=p==="winevery"?d?.meta?.creditsRemaining??r.headers.get("X-Credits-Remaining"):r.headers.get("X-RateLimit-Remaining");
 const n=value!=null&&value!==""?Number(value):NaN;
 return {provider:p,remaining:Number.isFinite(n)&&n>=0?n:undefined,reset:typeof d?.meta?.quotaResetsAt==="string"?d.meta.quotaResetsAt:undefined};
}
async function request(p:Provider,path:string,userId:string,operation:"search"|"detail"){
 const started=performance.now();
 const secret=key(p);
 if(!secret)return {error:"API-nøkkel er ikke konfigurert.",status:503};
 try{
  const base=p==="wineapi"?"https://api.wineapi.io":"https://www.winevery.com/api/v1";
  const headers:Record<string,string>={Accept:"application/json",...(p==="wineapi"?{"X-API-Key":secret}:{Authorization:"Bearer "+secret})};
  const r=await fetch(base+path,{headers,signal:AbortSignal.timeout(10000),redirect:"error",cache:"no-store"});
  const d:any=await r.json().catch(()=>null);
  const q=quota(r,d,p);
  await logUsage(userId,p,operation,r.status,performance.now()-started,q,p==="winevery"?(r.ok?1:0):undefined);
  if(!r.ok)return {error:r.status===429?"Kvoten eller hastighetsgrensen er nådd.":r.status===401||r.status===403?"API-nøkkelen må kontrolleres.":r.status===404?"Vinen finnes ikke i databasen.":"Databasen er midlertidig utilgjengelig.",status:r.status,quota:q};
  if(!d)return {error:"Ugyldig svar fra databasen.",status:502,quota:q};
  return {data:d,quota:q,retryAfter:Math.min(3600,Math.max(0,Number(r.headers.get("Retry-After"))||0)),pending:r.headers.get("X-Update-Status")==="pending"};
 }catch{await logUsage(userId,p,operation,null,performance.now()-started);return {error:"Kunne ikke nå databasen. Prøv igjen senere.",status:503}}
}
export async function GET(req:Request){
 const user=await getUser(req);if(!user)return reply({error:"Logg inn for å bruke eksterne vindatabaser."},401);
 const allowed=allowedToUseAPI(user.email);
 const u=new URL(req.url),op=u.searchParams.get("op")||"status";
 if(op==="status")return reply({xwines:allowed,winetasting:allowed,archives:archiveManifest,wineapi:allowed&&!!key("wineapi"),winevery:allowed&&!!key("winevery"),vinmonopolet:allowed&&vinmonopoletOwner(user.email)&&!!process.env.VINMONOPOLET_API_KEY,allowed,usage:allowed?await usage(user.id):null});
 if(!allowed)return reply({error:"Denne kontoen har ikke tilgang til API-ene. Angi CAVE_ALLOWED_EMAILS i Vercel."},403);
 const selected=u.searchParams.get("provider")||"auto";
 if(!["wineapi","winevery","vinmonopolet","xwines","winetasting","auto"].includes(selected))return reply({error:"Ugyldig database."},400);
 if(op==="detail"){
  const id=u.searchParams.get("id")||"";
  if(selected==="auto"||!id||id.length>160||!/^[a-zA-Z0-9_-]+$/.test(id))return reply({error:"Ugyldig vin-ID."},400);
  if(selected==="xwines"||selected==="winetasting"){try{const match=await archiveDetail(selected,id);return match?reply({match}):reply({error:"Vinen finnes ikke i arkivet."},404)}catch{return reply({error:"Arkivfilen er ikke installert."},503)}}
  if(selected==="vinmonopolet"){
   if(!vinmonopoletOwner(user.email))return reply({error:"Ingen tilgang til Vinmonopolet."},403);
   try{
    const result=await fetchVMP(new URLSearchParams({productId:id,maxResults:"1"}),user.id);
    const match=normalizeVMP(result.rows[0]);if(!match)return reply({error:"Produktet finnes ikke."},404);
    await cacheVMP(result.rows,user.id);return reply({match});
   }catch(e:any){return reply({error:e.message},502)}
  }
  const p=selected as Provider, r=await request(p,"/wines/"+encodeURIComponent(id),user.id,"detail");
  if(r.error)return reply({error:r.error,quota:r.quota},r.status===429?429:502);
  const match=normalizeWine(p==="wineapi"?r.data:r.data?.data,p);
  if(!match)return reply({error:"Ingen tilgjengelig vinprofil.",quota:r.quota},502);
  return reply({match,quota:r.quota,pending:r.pending,retryAfter:r.retryAfter});
 }
 if(op!=="search")return reply({error:"Ugyldig handling."},400);
 const rawQuery=(u.searchParams.get("q")||"").trim();
 const q=searchName(rawQuery);
 if(q.length<2||rawQuery.length>120)return reply({error:"Skriv mellom 2 og 120 tegn."},400);
 const page=Math.min(100,Math.max(1,Number(u.searchParams.get("page"))||1));
 const limit=24;
 const regionQuery=/^(bourgogne|burgundy|bordeaux|piemonte|piedmont|toscana|tuscany|champagne|rhône|rhone|rioja|mosel|loire)$/i.test(q);
 const useVMP=vinmonopoletOwner(user.email)&&!!process.env.VINMONOPOLET_API_KEY;
 const providers:Provider[]=selected==="auto"?[...(useVMP?["vinmonopolet" as const]:[]),...(regionQuery?["winevery","wineapi"] as const:["wineapi","winevery"] as const),"xwines","winetasting"]:[selected as Provider];
 // Keep candidates from each source separate: a matching name is not proof of identity.
 const results=await Promise.all(providers.map(async p=>{
  if(p==="xwines"||p==="winetasting"){try{return {provider:p,...await searchArchive(p,q,page,limit)}}catch{return {provider:p,error:"Arkivfilen er ikke installert",matches:[],hasNext:false}}}
  if(p==="vinmonopolet"){
   if(!useVMP)return {provider:p,error:"Ikke konfigurert for denne kontoen",matches:[],hasNext:false};
   try{
    const cached=await cachedVMPSearch(q,user.id,page,limit);
    if(cached)return {provider:p,...cached};
    const numeric=/^\d{1,12}$/.test(q);
    let last:any={provider:p,matches:[],hasNext:false};const searchStarted=Date.now();
    for(const candidate of vmpSearchQueries(q)){
     if(Date.now()-searchStarted>20000)break;
     const batchSize=96,offset=(page-1)*limit,batchStart=Math.floor(offset/batchSize)*batchSize,withinBatch=offset%batchSize;
     const params=new URLSearchParams({maxResults:String(numeric?1:batchSize),start:String(numeric?0:batchStart)});
     params.set(numeric?"productId":"productShortNameContains",candidate);
     const result=await fetchVMP(params,user.id);await cacheVMP(result.rows,user.id).catch(()=>{});
     const matches=result.rows.map(normalizeVMP).filter((m):m is NonNullable<typeof m>=>!!m&&(numeric||matchesWineQuery(m,q)));
     last={provider:p,matches:matches.slice(withinBatch,withinBatch+limit),hasNext:withinBatch+limit<matches.length||result.rows.length===batchSize};
     if(matches.length)return last;
    }
    return last;
   }catch(e:any){return {provider:p,error:e.message,matches:[],hasNext:false}}
  }
  if(!key(p))return {provider:p,error:"Ikke konfigurert",matches:[],hasNext:false};
  const result=await request(p,p==="wineapi"?"/wines/search?q="+encodeURIComponent(q.toLowerCase()==="bourgogne"?"Burgundy":q)+"&limit="+limit+"&offset="+((page-1)*limit):"/wines?q="+encodeURIComponent(q)+"&limit="+limit+"&page="+page,user.id,"search");
  if(result.error)return {provider:p,error:result.error,quota:result.quota,matches:[],hasNext:false};
  const matches=matchesFrom(result.data,p);
  return {provider:p,quota:result.quota,matches,hasNext:p==="winevery"?!!result.data?.data?.pagination?.hasNext:typeof result.data?.total==="number"?page*limit<result.data.total:matches.length>=limit};
 }));
 const attempts=results.map(({provider,error,quota}:any)=>({provider,error,quota}));
 if(results.some(x=>!x.error))return reply({matches:matchingBottleImages(results.flatMap(x=>x.matches)),provider:selected,attempts,page,hasNext:results.some(x=>x.hasNext)});
 const providerError=selected!=='auto'?attempts.find(a=>a.provider===selected)?.error:undefined;
 return reply({error:providerError||(selected==='auto'?"Ingen database tilgjengelig. Kontroller API-nøkler eller kvote.":"Den valgte databasen svarte ikke."),attempts},502);
}
