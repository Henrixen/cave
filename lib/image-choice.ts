import type {Wine} from "../app/data";
export type ImageCandidate={url:string;source?:string;title:string;provider:string;vintage?:number;photo?:string;thumbnail?:string;width?:number;height?:number};
export function publicImageURL(value:string){
 try{const url=new URL(value.trim()),host=url.hostname.toLowerCase().replace(/\.$/,'');if(url.protocol!=='https:'||url.username||url.password||url.port&&url.port!=='443'||value.length>4000||!host.includes('.')||/^\d+(?:\.\d+){3}$/.test(host)||host.includes(':')||/(^|\.)(localhost|local|internal|lan|home|test|invalid)$/.test(host))return;return url.href}catch{}
}
export function wineImageQuery(wine:Partial<Wine>){const producer=wine.producer==='Ukjent produsent'?'':wine.producer||'',name=wine.name||'';return [...(producer&&!name.toLowerCase().includes(producer.toLowerCase())?[producer]:[]),name,...(wine.vintage&&!name.includes(String(wine.vintage))?[String(wine.vintage)]:[]),'wine bottle'].join(' ').replace(/\s+/g,' ').trim().slice(0,220)}
export function imageChoicePatch(candidate:ImageCandidate,at=new Date().toISOString()):Partial<Wine>{
 if(candidate.photo){if(!/^cavephoto:|^data:image\/(?:jpeg|png|webp);base64,/.test(candidate.photo))throw Error('Ugyldig bilde.');return {photo:candidate.photo,photoRole:undefined,imageChoice:{kind:'upload',at,source:publicImageURL(candidate.source||''),title:candidate.title.slice(0,180),vintage:candidate.vintage}}}
 const url=publicImageURL(candidate.url);if(!url)throw Error('Bruk en offentlig HTTPS-bildelenke.');
 return {bottleImage:url,imageChoice:{kind:'url',at,source:publicImageURL(candidate.source||''),title:candidate.title.slice(0,180),vintage:candidate.vintage}};
}
const decode=(s:string)=>s.replace(/&quot;|&#34;/g,'"').replace(/&apos;|&#39;/g,"'").replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>');
export function pageImageCandidates(html:string,page:string):ImageCandidate[]{
 const list:ImageCandidate[]=[],title=decode(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]||'Bilde fra nettside').replace(/<[^>]*>/g,'').trim().slice(0,180);
 const add=(value:unknown)=>{if(typeof value!=='string')return;try{const url=publicImageURL(new URL(decode(value),page).href);if(url&&!list.some(i=>i.url===url))list.push({url,source:page,title,provider:'Nettside'})}catch{}};
 const product=(node:any,depth=0)=>{if(!node||depth>8)return;if(Array.isArray(node)){node.forEach(n=>product(n,depth+1));return}if(typeof node!=='object')return;if([node['@type']].flat().includes('Product')){for(const img of [node.image].flat())add(typeof img==='object'?img?.url||img?.contentUrl:img)}if(node['@graph'])product(node['@graph'],depth+1)};
 for(const m of html.matchAll(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)){try{product(JSON.parse(m[1]))}catch{}}
 for(const m of html.matchAll(/<meta\b[^>]*>/gi)){const attrs=Object.fromEntries([...m[0].matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)].map(a=>[a[1].toLowerCase(),a[2]??a[3]]));if(/^(?:og:image(?::url|:secure_url)?|twitter:image(?::src)?)$/i.test(attrs.property||attrs.name||''))add(attrs.content)}
 return list.slice(0,6);
}
