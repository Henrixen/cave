import type {WineMatch} from '../app/wine-data';
export function parseVinmonopoletProduct(html:string,id:string):WineMatch|null{
 if(!/^\d{1,12}$/.test(id))return null;
 for(const script of html.matchAll(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)){
  let data;try{data=JSON.parse(script[1])}catch{continue}
  const nodes=Array.isArray(data)?data:Array.isArray(data?.['@graph'])?data['@graph']:[data];
  for(const p of nodes){if(p?.['@type']!=='Product'||typeof p.name!=='string')continue;
   const url=new URL(p.url||'', 'https://www.vinmonopolet.no');if(url.origin!=='https://www.vinmonopolet.no'||!url.pathname.endsWith('/p/'+id))continue;
   const offer=Array.isArray(p.offers)?p.offers[0]:p.offers,amount=Number(offer?.price),at=new Date().toISOString();
   const vintage=Number(p.productionDate)||Number(p.name.match(/\b(19\d{2}|20\d{2})\b/)?.[1])||0;
   const volume=typeof p.size==='string'?p.size.match(/^(\d+(?:[.,]\d+)?)\s*(cl|ml|l)$/i):null;
   return {name:p.name,producer:typeof p.brand?.name==='string'?p.brand.name:'',vintage,volumeMl:volume?Number(volume[1].replace(',','.'))*(({cl:10,ml:1,l:1000} as Record<string,number>)[volume[2].toLowerCase()]||1):undefined,country:typeof p.countryOfOrigin==='string'?p.countryOfOrigin:'',description:'',profile:[0,0,0,0],grapes:[],notes:[],external:{provider:'vinmonopolet',id,at,vintage:vintage||undefined,url:url.href},retailPrice:Number.isFinite(amount)&&amount>0&&offer?.priceCurrency==='NOK'?{provider:'vinmonopolet',id,amount,currency:'NOK',vintage:vintage||undefined,title:p.name,url:url.href,at}:undefined};
  }
 }
 return null;
}
const cache=new Map<string,{until:number;match:WineMatch}>();
export async function publicVinmonopoletProduct(id:string,force=false){
 if(!/^\d{1,12}$/.test(id))throw Error('Ugyldig varenummer.');const cached=cache.get(id);if(!force&&cached&&cached.until>Date.now())return cached.match;
 let url='https://www.vinmonopolet.no/p/'+id;
 for(let redirects=0;redirects<4;redirects++){
  const response=await fetch(url,{redirect:'manual',cache:'no-store',signal:AbortSignal.timeout(10000)});
  if(response.status>=300&&response.status<400){const next=new URL(response.headers.get('location')||'',url);if(next.origin!=='https://www.vinmonopolet.no'||!next.pathname.endsWith('/p/'+id))throw Error('Produktlenken ble avvist.');url=next.href;continue}
  if(!response.ok)throw Error('Vinmonopolets produktside svarte med feil '+response.status+'.');
  const reader=response.body?.getReader();if(!reader)throw Error('Tomt produktsvar.');let bytes=0;const chunks:Uint8Array[]=[];while(true){const {done,value}=await reader.read();if(done)break;bytes+=value.byteLength;if(bytes>1000000){await reader.cancel();throw Error('Produktsvaret var for stort.')}chunks.push(value)}const buffer=Buffer.concat(chunks);const match=parseVinmonopoletProduct(buffer.toString('utf8'),id);if(!match)throw Error('Fant ikke produktopplysninger med bekreftet varenummer.');cache.set(id,{until:Date.now()+3600000,match});if(cache.size>200)cache.delete(cache.keys().next().value!);return match;
 }
 throw Error('Produktlenken kunne ikke åpnes.');
}
