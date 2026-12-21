import type {WineMatch} from "../app/wine-data";
import {adminClient} from "./supabase-server";
const text=(v:unknown)=>typeof v==="string"?v.trim():typeof v==="number"?String(v):"";
const numeric=(v:unknown)=>{const n=Number(String(v??"").replace(",","."));return v!==null&&v!==undefined&&String(v).trim()!==""&&Number.isFinite(n)?n:undefined};
export const normalizedGTIN=(value:string)=>value.replace(/\D/g,"").padStart(14,"0");
export function vinmonopoletOwner(email?:string){
 const allowed=(process.env.CAVE_ALLOWED_EMAILS||"").split(",").map(x=>x.trim().toLowerCase()).filter(Boolean);
 const owner=(process.env.VINMONOPOLET_OWNER_EMAIL||process.env.CAVE_PIN_EMAIL||(allowed.length===1?allowed[0]:"")).toLowerCase();
 return !!email&&email.toLowerCase()===owner;
}
export function productGTINs(raw:any):string[]{
 const codes=raw?.logistics?.barcodes;
 return Array.isArray(codes)?[...new Set(codes.filter(b=>!b.orderPack||b.orderPack==="STK").map(b=>text(b.gtin)).filter(s=>/^\d{8,14}$/.test(s)).map(normalizedGTIN))]:[];
}
export function normalizeVMP(raw:any):WineMatch|null{
 const b=raw?.basic||{},id=text(b.productId),name=text(b.productShortName)||text(b.productLongName);
 if(!/^\d{1,12}$/.test(id)||!name)return null;
 const origin=raw.origins?.origin||{},c=raw.description?.characteristics||{},i=raw.ingredients||{},kind=text(raw.classification?.productTypeName)||text(raw.classification?.mainProductTypeName);
 const v=numeric(b.vintage),vintage=v&&Number.isInteger(v)&&v>=1900&&v<=new Date().getFullYear()?v:0;
 const grapes=Array.isArray(i.grapes)?i.grapes.map((g:any)=>text(g.grapeDesc)).filter(Boolean):[];
 const typ=/musserende|sparkling/i.test(kind)?"Musserende":/ros[ée]/i.test(kind)?"Rosé":/hvit|white/i.test(kind)?"Hvit":/rød|red/i.test(kind)?"Rød":/sterk|dessert/i.test(kind)?"Dessert":"";
 const axis=(x:unknown)=>{const n=numeric(x);return n!==undefined&&n>=1&&n<=12?Math.max(1,Math.min(5,Math.round(n/12*5))):0};
 const codes=raw.logistics?.barcodes||[],barcode=codes.find((x:any)=>x.orderPack==="STK"&&x.isMainGtin)?.gtin||codes.find((x:any)=>!x.orderPack||x.orderPack==="STK")?.gtin;
 // No producer is inferred from the product title or the wholesaler.
 const producer=text(raw.manufacturer?.name)||text(raw.manufacturer?.manufacturerName)||text(b.manufacturerName);
 return {name,producer,vintage,type:typ,country:text(origin.country),region:text(origin.region),appellation:text(origin.subRegion),grapes,
  notes:[],description:[text(c.odour)&&"Duft: "+text(c.odour),text(c.taste)&&"Smak: "+text(c.taste),text(raw.properties?.productionMethodStorage)].filter(Boolean).join("\n"),
  profile:[axis(c.fullness),axis(c.freshness),axis(c.sweetness),axis(c.tannins)],
  food:Array.isArray(c.recommendedFood)?c.recommendedFood.map((x:any)=>text(x.foodDesc)).filter(Boolean):[],
  price:undefined,barcode:barcode?text(barcode):undefined,
  bottleImage:"https://bilder.vinmonopolet.no/cache/300x300-0/"+id.replace(/^0+/,"")+"-1.jpg",
  external:{provider:"vinmonopolet",id,vintage:vintage||undefined,abv:numeric(b.alcoholContent),at:new Date().toISOString()}};
}
export async function fetchVMP(params:URLSearchParams,userId:string){
 const key=process.env.VINMONOPOLET_API_KEY;
 if(!key)throw Error("Vinmonopolet-nøkkelen er ikke konfigurert.");
 const start=performance.now();
 const r=await fetch("https://apis.vinmonopolet.no/products/v0/details-normal?"+params.toString(),{
  headers:{"Ocp-Apim-Subscription-Key":key,Accept:"application/json"},
  signal:AbortSignal.timeout(20000),redirect:"error",cache:"no-store"
 });
 const admin=adminClient();
 if(admin)await admin.from("cave_api_usage_log").insert({user_id:userId,provider:"other",operation:"search",status_code:r.status,elapsed_ms:Math.round(performance.now()-start)});
 if(!r.ok)throw Error(r.status===401||r.status===403?"Vinmonopolet avviste nøkkelen. Kontroller Open-abonnement og Vercel-variabel.":r.status===429?"Vinmonopolets grense er nådd. Vent før du prøver igjen.":"Vinmonopolet er ikke tilgjengelig ("+r.status+").");
 const rows=await r.json();if(!Array.isArray(rows))throw Error("Uventet svarformat fra Vinmonopolet.");
 const totalHeader=r.headers.get("x-total-count");const total=totalHeader!==null?Number(totalHeader):undefined;
 return {rows,total:total!==undefined&&Number.isFinite(total)?total:undefined};
}
export async function cacheVMP(rows:any[],userId:string){
 const admin=adminClient();if(!admin)throw Error("Supabase-servernøkkel mangler.");
 const records=rows.filter(r=>normalizeVMP(r)).map(raw=>({user_id:userId,product_id:String(raw.basic.productId),gtins:productGTINs(raw),raw_product:raw,updated_at:new Date().toISOString()}));
 if(!records.length)return;
 const {error}=await admin.from("cave_vmp_products").upsert(records,{onConflict:"user_id,product_id"});
 if(error)throw Error("Kjør cave_vinmonopolet.sql i Supabase før du bruker indeksen.");
}
