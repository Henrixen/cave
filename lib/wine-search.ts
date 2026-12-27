import {mergeVinmonopoletProfile} from "./vinmonopolet-profile";
import {validVintage,wineTitle,type WineMatch,type ExternalSource,type WineHitGroup} from "../app/wine-data";
export function searchVintage(query:string):number|undefined{
 const years=[...new Set(query.match(/\b(?:19|20)\d{2}\b/g)||[])].map(validVintage).filter((n):n is number=>!!n);
 return years.length===1?years[0]:undefined;
}
export function searchName(query:string):string{
 if(/\bpromis\b/i.test(query)&&/gaja|marcanda/i.test(query))return "Promis";
 const year=searchVintage(query);return year&&query.trim()!==String(year)?query.replace(new RegExp("\\b"+year+"\\b","g")," ").replace(/\s+/g," ").trim():query.trim();
}
const norm=(value:string)=>value.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/\b(chateau|ch|domaine|dom)\s+|\b(ch|dom)\.\s*/g,"").replace(/[^a-z0-9]+/g," ").trim().replace(/\s+/g," ");
const contains=(text:string,part:string)=>!!part&&(" "+text+" ").includes(" "+part+" ");
function colour(m:WineMatch){return m.type||(/\b(blanc|white|hvit)\b/i.test(m.name)?"Hvit":/\b(rouge|red|rød)\b/i.test(m.name)?"Rød":"")}
function identity(m:WineMatch,producer:string,origins:string[],estate:boolean){
 let name=m.name.replace(/\b\d+(?:[.,]\d+)?\s*(?:ml|cl|litre|liter)\b/gi," ");
 const year=validVintage(m.vintage)||searchVintage(name);if(year)name=name.replace(new RegExp("\\b"+year+"\\b","g")," ");
 name=norm(name);
 if(producer){name=(" "+name+" ").split(" "+producer+" ").join(" ").trim()}
 if(estate)for(const origin of origins.sort((a,b)=>b.length-a.length)){if(origin)name=(" "+name+" ").split(" "+origin+" ").join(" ").trim()}
 name=name.replace(/\b(red|rouge|rød)\b/g,"").replace(/\b(white|hvit)\b/g,"blanc").replace(/\b(de|du|des|d)\s*$/g,"").replace(/\s+/g," ").trim();
 return [producer,name].filter(Boolean).join(" ");
}
// Conservative alias handling: accents, estate prefixes, explicit origin suffixes.
// No fuzzy substring matching: vineyards, second wines and reserve qualifiers survive.
export function sameWine(a:WineMatch,b:WineMatch):boolean{
 const alias=(m:WineMatch)=>{const s=norm(m.name+" "+m.producer);if(!/\b(gaja|marcanda)\b/.test(s)||!/\b(promis|magari|camarcanda|marcanda)\b/.test(s))return m;return {...m,producer:"Gaja Ca Marcanda",name:m.name.replace(/ca[’'`]?\s*marcanda|gaja|toscana|\b(?:igt|igp)\b/gi," ").replace(/\s+/g," ").trim()}};
 a=alias(a);b=alias(b);
 if(a.volumeMl&&b.volumeMl&&a.volumeMl!==b.volumeMl)return false;
 if(colour(a)&&colour(b)&&colour(a)!==colour(b))return false;
 if(a.country&&b.country&&norm(a.country)!==norm(b.country))return false;
 const ap=norm(a.producer),bp=norm(b.producer);if(ap&&bp&&ap!==bp)return false;
 const producer=ap||bp;
 if(producer&&(!ap&&!contains(norm(a.name),producer)||!bp&&!contains(norm(b.name),producer)))return false;
 const estate=/\b(chateau|ch)\b/i.test([a.name,a.producer,b.name,b.producer].join(" "));
 const origins=[a.region,a.appellation,b.region,b.appellation].filter((v):v is string=>!!v).map(norm);
 const x=identity(a,producer,origins,estate),y=identity(b,producer,origins,estate);
 return !!x&&x===y;
}
function completeness(m:WineMatch){return [m.producer,m.country,m.region,m.appellation,m.type,m.bottleImage,m.description,m.grapes?.length,m.food?.length].filter(Boolean).length}
export function combineWine(records:WineMatch[],year?:number):WineMatch{
 if(!records.length)throw Error("Ingen vinprofil");
 const requested=validVintage(year),known=records.map(m=>validVintage(m.vintage)||searchVintage(m.name)).filter((n):n is number=>!!n);
 const vintage=year===0?0:requested||known.sort((a,b)=>b-a)[0]||0;
 const compatible=records.filter(m=>!m.vintage||m.vintage===vintage);
 const usable=(compatible.length?compatible:[records[0]]).slice().sort((a,b)=>Number(!!a.external.archiveYear)-Number(!!b.external.archiveYear)||Number(b.vintage===vintage)-Number(a.vintage===vintage)||completeness(b)-completeness(a));
 // Incompatible vintages may establish identity only, never vintage-specific facts.
 const facts=compatible.length?usable:[];
 const base=usable[0],merged:WineMatch={name:base.name,producer:base.producer,vintage,external:{provider:base.external.provider,id:base.external.id,vintage:base.external.vintage,at:base.external.at,url:base.external.url,archiveYear:base.external.archiveYear},vintageBasis:requested&&!records.some(m=>m.vintage===requested)?"requested":vintage?"source":"unknown"};
 const generic=["producer","country","region","appellation","type","classification"] as const;
 for(const key of generic){const found=usable.find(m=>Array.isArray(m[key])?!!m[key]?.length:!!m[key])||records.find(m=>!!m[key]);if(found)(merged as any)[key]=found[key]}
 for(const key of ["description","grapes","notes","food","profile","volumeMl","barcode"] as const){const found=facts.find(m=>Array.isArray(m[key])?(m[key] as unknown[]).some(Boolean):!!m[key]);if(found)(merged as any)[key]=found[key]}
 const image=facts.filter(m=>m.bottleImage).sort((a,b)=>Number(!!b.imageChecked)-Number(!!a.imageChecked)||Number(b.external.provider==="winevery")-Number(a.external.provider==="winevery"))[0];if(image){merged.bottleImage=image.bottleImage;merged.imageChecked=image.imageChecked;merged.imageSource=image.imageSource||{provider:image.external.provider,id:image.external.id}}
 const ratings=records.filter(m=>m.external.rating!==undefined&&(!m.external.vintage||m.external.vintage===vintage)).sort((a,b)=>Number(b.external.vintage===vintage)-Number(a.external.vintage===vintage)||(b.external.ratingCount||0)-(a.external.ratingCount||0));
 const rating=ratings[0]?.external;
 // The rating's provider/id and scope travel together, never an average across sources.
 if(rating)merged.external={...rating};
 else merged.external={...merged.external,vintage:base.external.vintage};
 const abv=facts.find(m=>m.external.abv!==undefined)?.external.abv;
 if(abv!==undefined)merged.external={...merged.external,abv};
 for(const key of ["classification","body","acidity","style"] as const){const value=facts.find(m=>m.external[key])?.external[key];if(value)merged.external={...merged.external,[key]:value}}
 const critics=records.filter(m=>!m.external.vintage||m.external.vintage===vintage).flatMap(m=>m.external.critics||[]);
 if(critics.length)merged.external.critics=critics.filter((c,i,a)=>a.findIndex(x=>x.reviewer===c.reviewer&&x.score===c.score)===i);
 merged.availableVintages=[...new Set(records.flatMap(m=>m.availableVintages||[]))].sort((a,b)=>b-a);
 merged.sources=records.map(m=>m.external);
 const vmp=facts.find(m=>m.external.provider==="vinmonopolet");
 return vmp?mergeVinmonopoletProfile(merged,vmp,true):merged;
}
export function combinedWineHits(matches:WineMatch[],year?:number):WineHitGroup[]{
 const groups:WineHitGroup[]=[];
 for(const m of matches){
  if(groups.some(g=>g.variants.some(v=>v.external.provider===m.external.provider&&v.external.id===m.external.id)))continue;
  // Complete linkage prevents an incomplete name from bridging two different wines.
  const compatible=groups.filter(g=>g.variants.every(v=>sameWine(v,m)));
  if(compatible.length===1)compatible[0].variants.push(m);
  else groups.push({key:m.external.provider+":"+m.external.id,match:m,variants:[m]});
 }
 return groups.map(g=>({...g,match:combineWine(g.variants,year)})).sort((a,b)=>Number(b.match.vintageBasis==="source")-Number(a.match.vintageBasis==="source")||completeness(b.match)-completeness(a.match));
}
export function searchableWine(m:WineMatch,query:string){if(/\bpromis\b/i.test(query)&&/gaja|marcanda/i.test(query)){const title=norm(wineTitle(m));return /\bpromis\b/.test(title)&&/\b(gaja|marcanda)\b/.test(title)}const words=norm(searchName(query)).split(" ").filter(Boolean);const text=norm([wineTitle(m),m.country,m.region,m.appellation].filter(Boolean).join(" "));return words.every(word=>text.includes(word))}
export function displayWineTitle(m:WineMatch,year?:number){let title=wineTitle(m);const old=searchVintage(title);if(old)title=title.replace(new RegExp("\\b"+old+"\\b","g"),"").trim();return [title,year||m.vintage||""].filter(Boolean).join(" ")}
