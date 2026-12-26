"use client";
import {supabaseBrowser} from "./supabase-browser";
import type {ExternalSource,Quota,WineMatch} from "../app/wine-data";
export type WineDetail={match:WineMatch;quota?:Quota;pending?:boolean;retryAfter?:number};
type Thumb={key:string;url:string|null;expires:number};
const profiles=new Map<string,{value:WineDetail;expires:number}>(),inflight=new Map<string,Promise<WineDetail>>(),blocked=new Map<string,number>();
const queue:Array<()=>void>=[];let active=0;
export function safeWineImageURL(value:unknown):string|undefined{if(typeof value!=="string"||value.length>4000)return;try{const u=new URL(value);if(u.protocol==="https:"&&!u.username&&!u.password)return u.href}catch{}}
const sourceKey=(source:ExternalSource)=>source.provider+":"+source.id;
async function session(){const {data:{session}}=await supabaseBrowser().auth.getSession();if(!session)throw Error("Logg inn på nytt.");return session}
function readThumbs(owner:string):Thumb[]{try{const data=JSON.parse(localStorage.getItem("cave-wine-images-v1:"+owner)||"[]");return Array.isArray(data)?data.slice(0,200).filter(x=>typeof x?.key==="string"&&Number.isFinite(x.expires)&&x.expires>Date.now()&&(x.url===null||safeWineImageURL(x.url))):[]}catch{return[]}}
function saveThumb(owner:string,source:ExternalSource,url:string|null,ttl:number){
 const entry={key:sourceKey(source),url,expires:Date.now()+ttl};const next=[entry,...readThumbs(owner).filter(x=>x.key!==entry.key)].slice(0,200);
 try{localStorage.setItem("cave-wine-images-v1:"+owner,JSON.stringify(next))}catch{}
}
export async function cachedWineImage(source:ExternalSource){const s=await session(),entry=readThumbs(s.user.id).find(x=>x.key===sourceKey(source));return {known:!!entry,url:entry?.url,blocked:(blocked.get(s.user.id)||0)>Date.now()}}
function limited<T>(task:()=>Promise<T>):Promise<T>{return new Promise((resolve,reject)=>{const run=()=>{active++;task().then(resolve,reject).finally(()=>{active--;queue.shift()?.()})};if(active<2)run();else queue.push(run)})}
export async function wineDetail(source:ExternalSource,{force=false}:{force?:boolean}={}):Promise<WineDetail>{
 const s=await session(),owner=s.user.id,key=owner+":"+sourceKey(source),cached=profiles.get(key);
 if(!force&&cached&&cached.expires>Date.now())return cached.value;
 const pending=inflight.get(key);if(pending)return pending;
 if((blocked.get(owner)||0)>Date.now())throw Error("Databasegrensen er nådd. Vent før nytt oppslag.");
 const promise=limited(async()=>{
  if((blocked.get(owner)||0)>Date.now())throw Error("Databasegrensen er nådd. Vent før nytt oppslag.");
  const response=await fetch("/api/wine-data?op=detail&provider="+source.provider+"&id="+encodeURIComponent(source.id),{headers:{Authorization:"Bearer "+s.access_token},cache:"no-store"});
  const value=await response.json().catch(()=>null);
  if(!response.ok){if(response.status===429)blocked.set(owner,Date.now()+Math.max(60,Math.min(300,Number(response.headers.get("Retry-After"))||60))*1000);throw Error(value?.error||"Kunne ikke hente vinprofilen.")}
  if(value?.match?.external?.provider!==source.provider||value?.match?.external?.id!==source.id)throw Error("Vinprofilen svarte med feil kilde eller ID.");
  const result=value as WineDetail,url=safeWineImageURL(result.match.bottleImage);
  result.match={...result.match,bottleImage:url};
  profiles.set(key,{value:result,expires:Date.now()+(result.pending?Math.max(30,Math.min(300,result.retryAfter||60)):300)*1000});
  if(profiles.size>100)profiles.delete(profiles.keys().next().value!);
  saveThumb(owner,source,url||null,result.pending?Math.max(30,result.retryAfter||60)*1000:url?86400000:21600000);
  return result;
 });
 inflight.set(key,promise);
 try{return await promise}finally{if(inflight.get(key)===promise)inflight.delete(key)}
}
export async function brokenWineImage(source:ExternalSource,url:string){
 const s=await session(),entry=readThumbs(s.user.id).find(x=>x.key===sourceKey(source));if(entry?.url===url)saveThumb(s.user.id,source,null,21600000);
}
