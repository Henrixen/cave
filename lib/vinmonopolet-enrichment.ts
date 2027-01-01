"use client";
import type {Wine} from "../app/data";
import {wineTitle,type WineMatch} from "../app/wine-data";
import {authFetch} from "./supabase-browser";
import {wineDetail} from "./wine-details";
import {vinmonopoletProductID,sameVinmonopoletProduct} from "./vmp-product-identity";
import {sameWine,searchName} from "./wine-search";
const inflight=new Map<string,Promise<WineMatch|null>>(),cached=new Map<string,{value:WineMatch|null;until:number}>();
export async function vinmonopoletProfile(wine:Wine,owner:string,force=false):Promise<WineMatch|null>{
 const key=owner+':'+wine.id+':'+wine.vintage,stored=cached.get(key);
 if(!force&&stored&&stored.until>Date.now())return stored.value;
 const pending=inflight.get(key);if(pending)return pending;
 const productID=vinmonopoletProductID(wine);
 const product=async(id:string)=>{const r=await authFetch('/api/vmp-product?id='+encodeURIComponent(id)+(force?'&force=1':''));const d=await r.json();if(!r.ok||!d.match||!sameVinmonopoletProduct(wine,d.match))return null;return d.match as WineMatch};
 const publicJob=productID?product(productID).catch(()=>null):null;
 const api=async()=>{
  const response=await authFetch('/api/wine-data?op=status');const status=await response.json();
  if(!response.ok)throw Error('Kunne ikke kontrollere tilkoblingen til Vinmonopolet.');
  if(!status.vinmonopolet)throw Error('Vinmonopolet er ikke aktivert for denne kontoen.');
  const sources=[...(wine.sources||[]),...(wine.external?[wine.external]:[])];
  const source=wine.vinmonopolet?{provider:'vinmonopolet' as const,id:wine.vinmonopolet.id,at:wine.vinmonopolet.at}:sources.find(s=>s.provider==='vinmonopolet');
  if(source){const result=(await wineDetail(source,{force})).match;if(result.external.provider!=='vinmonopolet'||result.external.id!==source.id)throw Error('Vinmonopolet svarte med et annet produkt.');return result}
  const target={...wine,producer:wine.producer==='Ukjent produsent'?'':wine.producer,external:wine.external||{provider:'wineapi' as const,id:wine.id,at:''}};
  const query=searchName(wineTitle(target));
  const r=await authFetch('/api/wine-data?op=search&provider=vinmonopolet&q='+encodeURIComponent(query.slice(0,120)));const data=await r.json();
  if(!r.ok)throw Error(data.error||'Vinmonopolet svarte ikke.');
  const matches=(data.matches||[]).filter((m:WineMatch)=>m.external.provider==='vinmonopolet'&&sameWine(target,m));
  const exact=matches.filter((m:WineMatch)=>m.vintage===wine.vintage),general=matches.filter((m:WineMatch)=>!m.vintage);
  const candidates=exact.length?exact:general.length?general:matches;
  const unique=[...new Map<string,WineMatch>(candidates.map((m:WineMatch)=>[m.external.id,m])).values()];
  // A normal search already returns details-normal. Do not fetch that same product twice.
  return unique.length===1?unique[0]:null;
 };
 const job=(async()=>{let value:WineMatch|null;try{value=await api()}catch(error){const fallback=await publicJob;if(fallback)return fallback;throw error}const web=await publicJob;if(!value)return web;if(web?.retailPrice)return {...value,retailPrice:web.retailPrice};if(!productID){const quote=await product(value.external.id).catch(()=>null);if(quote?.retailPrice)return {...value,retailPrice:quote.retailPrice}}return value})();
 inflight.set(key,job);
 try{const value=await job;cached.set(key,{value,until:Date.now()+(value?1800000:300000)});if(cached.size>100)cached.delete(cached.keys().next().value!);return value}
 finally{if(inflight.get(key)===job)inflight.delete(key)}
}
