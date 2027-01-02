import {grapeShares,explicitDrinkWindow} from "../lib/wine-composition";
import {enrichWineReference} from "../lib/wine-reference";
import {wineveryImageURL} from "../lib/provider-images";
import {normalizeWineLocation} from "../lib/wine-location";
import type {Wine} from "./data";
export type Provider = "wineapi"|"winevery"|"vinmonopolet"|"xwines"|"winetasting";
export type ExternalSource={archiveYear?:number;provider:Provider;id:string;vintage?:number;rating?:number;ratingCount?:number;critics?:{reviewer:string;score:string}[];abv?:number;url?:string;body?:string;acidity?:string;style?:string;classification?:string;at:string};
export type WineMatch = Partial<Omit<Wine,"id"|"external">> & {name:string;producer:string;bottleImage?:string;imageChecked?:boolean;volumeMl?:number;imageSource?:{provider:Provider;id:string};sources?:ExternalSource[];availableVintages?:number[];vintageBasis?:"requested"|"source"|"unknown";external:ExternalSource};
export type Quota = {provider:Provider;remaining?:number;reset?:string};
export const providerName=(p:Provider)=>p==="vinmonopolet"?"Vinmonopolet":p==="wineapi"?"WineAPI":p==="xwines"?"X-Wines":p==="winetasting"?"Wine Tasting (Kaggle)":"WineVery";

const str=(x:unknown):string=>typeof x==="string"?x.trim().slice(0,4000):x&&typeof x==="object"&&"name" in x?str(x.name):"";
const num=(x:unknown):number|undefined=>typeof x==="number"&&Number.isFinite(x)?x:typeof x==="string"&&x.trim()&&Number.isFinite(Number(x))?Number(x):undefined;
const label=(x:unknown)=>str(x);
const names=(x:unknown):string[]=>Array.isArray(x)?x.map(item=>str(item)||str(item?.food)||str(item?.grape)||str(item?.note)).filter(Boolean).slice(0,25):typeof x==="string"?x.split(/[,;]+/).map(t=>t.trim()).filter(Boolean).slice(0,25):[];
const translateCountry=(s:string)=>({"France":"Frankrike","Italy":"Italia","Spain":"Spania","Germany":"Tyskland","Austria":"Østerrike","United States":"USA","United States of America":"USA","South Africa":"Sør-Afrika","New Zealand":"New Zealand","Portugal":"Portugal","Australia":"Australia","Argentina":"Argentina","Chile":"Chile"} as Record<string,string>)[s]||s;
const regionName=(s:string)=>({"Burgundy":"Bourgogne","Piedmont":"Piemonte","Tuscany":"Toscana","Rhone":"Rhône","Rhone Valley":"Rhône","Rhône Valley":"Rhône","Loire Valley":"Loire"} as Record<string,string>)[s]||s;
function imageURL(raw:any):string|undefined{
 const candidates=[raw.imageUrl,raw.image_url,raw.bottleImage,raw.bottle_image,raw.bottleImageUrl,raw.bottle_image_url,raw.thumbnailUrl,raw.image?.url,raw.image,raw.images?.[0]?.url,raw.images?.[0]];
 for(const value of candidates){if(typeof value!=="string")continue;try{const u=new URL(value);if(u.protocol==="https:"&&!u.username&&!u.password)return u.href}catch{}}
 return undefined;
}
function typeOf(s:string){let t=s.toLowerCase();return /sparkling|champagne|musserende/.test(t)?"Musserende":/ros[ée]|rose/.test(t)?"Rosé":/white|hvit/.test(t)?"Hvit":/dessert|fortified|sweet/.test(t)?"Dessert":/red|rød/.test(t)?"Rød":""}
function axis(x:unknown,percent:boolean){const v=num(x);if(v===undefined)return 0;if(percent)return v>=0&&v<=100?Math.max(1,Math.min(5,Math.round(v/20))):0;return 0}
export function normalizeWine(raw:any,p:Provider):WineMatch|null{
 if(!raw||typeof raw!=="object")return null;
 const id=String(raw.id??"").trim(),name=str(raw.name),producer=str(raw.winery)||str(raw.producer);
 if(!id||!name)return null;
 const explicitYears=[...new Set(name.match(/\b(?:19|20)\d{2}\b/g)||[])];
 const vintage=validVintage(raw.vintage??raw.year)||(explicitYears.length===1?validVintage(explicitYears[0]):undefined);
 const rating=num(raw.averageRating??raw.rating?.value??raw.rating?.average??raw.rating?.score??raw.rating);
 const ratingCount=num(raw.ratingsCount??raw.ratingCount??raw.rating?.count??raw.reviewCount);
 const abv=num(raw.alcoholContent??raw.abvPercent??raw.abv);
 const critics=Array.isArray(raw.scores)?raw.scores.map((x:any)=>({reviewer:str(x.reviewer),score:str(x.scoreText)||(num(x.score)!==undefined?String(x.score):"")})).filter((c:any)=>c.reviewer&&c.score).slice(0,12):[];
 const tp=raw.tasteProfile??raw.taste??{};
 const profile=p==="winevery"?[axis(tp.body??tp.boldness??tp.bold,true),axis(tp.acidity??tp.acid,true),axis(tp.sweetness??tp.sweet,true),axis(tp.tannin??tp.tannins,true)]:[0,0,0,0];
 const type=typeOf(label(raw.type??raw.wineType));
 const url=imageURL({imageUrl:raw.url});
 return enrichWineReference(normalizeWineLocation({name,producer,bottleImage:imageURL(raw)||(p==="winevery"?wineveryImageURL(id):undefined),vintage:vintage??0,type:type||"",country:translateCountry(str(raw.country)||str(raw.region?.country)),region:regionName(str(raw.region)),appellation:str(raw.appellation),grapes:names(raw.grapes||raw.primaryGrape),grapeShares:grapeShares(raw.grapes),...explicitDrinkWindow(raw.drinkFrom??raw.drinkingWindow?.from,raw.drinkTo??raw.drinkingWindow?.to),notes:names(raw.tastingNotes??raw.aromas??raw.notes),description:str(raw.description),profile,food:names(raw.foodPairings??raw.pairings),external:{provider:p,id,vintage,url,body:str(raw.body)||undefined,acidity:str(raw.acidity)||undefined,style:str(raw.style??raw.elaborate)||undefined,classification:str(raw.classification)||undefined,rating:rating!==undefined&&rating>0?rating:undefined,ratingCount:ratingCount!==undefined&&ratingCount>=0?ratingCount:undefined,critics,abv:abv!==undefined&&abv>0&&abv<=100?abv:undefined,at:new Date().toISOString()}}));
}
export function matchesFrom(data:any,p:Provider):WineMatch[]{const rows=p==="wineapi"?data?.results:data?.data?.wines;return (Array.isArray(rows)?rows:[]).map(x=>normalizeWine(x,p)).filter((x):x is WineMatch=>!!x)}

// Only merge a detail response into the same source record; never blend ratings across wines.
export function mergeWineProfile(base:WineMatch,detail:WineMatch):WineMatch{
 if(base.external.provider!==detail.external.provider||base.external.id!==detail.external.id)throw Error("Vinprofilen har en annen kilde eller ID.");
 const merged={...base} as WineMatch;
 for(const [key,value] of Object.entries(detail)){
  if(key==="external"||value===undefined||value===null||value===""||Array.isArray(value)&&!value.length)continue;
  if(key==="profile"&&Array.isArray(value)){
   merged.profile=value.map((v,i)=>typeof v==="number"&&v>0?v:base.profile?.[i]||0);continue;
  }
  if(key==="vintage"&&value===0)continue;
  (merged as any)[key]=value;
 }
 merged.external={...base.external,...Object.fromEntries(Object.entries(detail.external).filter(([,v])=>v!==undefined&&v!==null&&v!==""))} as ExternalSource;
 return merged;
}
export function validVintage(value:unknown):number|undefined{
 const n=typeof value==="number"?value:typeof value==="string"&&/^\d{4}$/.test(value)?Number(value):NaN;
 return Number.isInteger(n)&&n>=1900&&n<=new Date().getFullYear()?n:undefined;
}
export function ratingApplies(source:ExternalSource,vintage?:number){return source.vintage===undefined||source.vintage===vintage}

export type LabelIdentity={producer?:string;wine?:string};
const identityText=(s:string)=>s.normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
export function labelMatchesWine(match:WineMatch,identity?:LabelIdentity):boolean{
 if(!identity?.producer||!identity.wine||identityText(match.producer)!==identityText(identity.producer))return false;
 const producer=identityText(identity.producer);
 const clean=(s:string)=>identityText(s).replace(producer,"").split(" ").filter(x=>x&&!['rouge','red','blanc','white','rose','wine'].includes(x)&&!(/^(19|20)\d{2}$/.test(x))).join(" ");
 return !!clean(identity.wine)&&clean(match.name)===clean(identity.wine);
}
export function compareWineHits(a:WineMatch,b:WineMatch,relevance:(m:WineMatch)=>number,identity?:LabelIdentity):number{
 return relevance(b)-relevance(a)||Number(labelMatchesWine(b,identity))-Number(labelMatchesWine(a,identity))||Number(b.external.rating!==undefined)-Number(a.external.rating!==undefined)||a.name.length-b.name.length;
}

// A group is a presentation of source records, never a merged rating/profile.
export type WineHitGroup={key:string;match:WineMatch;variants:WineMatch[]};
export function wineIdentity(match:WineMatch):string{
 const producer=identityText(match.producer);
 let title=match.name.replace(/\b\d+(?:[.,]\d+)?\s*(?:ml|cl|litre|liter)\b/gi," ");
 if(match.vintage)title=title.replace(new RegExp("\\b"+match.vintage+"\\b","g")," ");
 const nameText=identityText(title);
 let name=nameText;
 if(producer&&name!==producer&&!name.startsWith(producer+" "))name=producer+" "+name;
 // Keep colour, vineyard, cru and reserve qualifiers: a token overlap is insufficient.
 return name;
}
export function matchingBottleImages(matches:WineMatch[]):WineMatch[]{
 const bottles=matches.filter(m=>m.external.provider==="vinmonopolet"&&m.bottleImage);
 return matches.map(m=>{
  if(m.bottleImage)return m;
  const candidates=bottles.filter(b=>wineIdentity(b)===wineIdentity(m)&&(!b.vintage||!m.vintage||b.vintage===m.vintage)&&(!b.volumeMl||!m.volumeMl||b.volumeMl===m.volumeMl)&&(!b.type||!m.type||b.type===m.type)&&(!b.country||!m.country||b.country===m.country));
  const unique=[...new Map(candidates.map(b=>[b.external.id,b])).values()];
  return unique.length===1?{...m,bottleImage:unique[0].bottleImage,imageSource:{provider:"vinmonopolet",id:unique[0].external.id}}:m;
 });
}
export function groupWineHits(matches:WineMatch[]):WineHitGroup[]{
 const groups=new Map<string,WineMatch[]>();
 for(const m of matchingBottleImages(matches)){
  // Explicit opposing colours/types remain different wines even with identical names.
  const key=wineIdentity(m)+"|"+(m.type||"")+"|"+(m.country||"");
  const list=groups.get(key)||[];
  if(!list.some(x=>x.external.provider===m.external.provider&&x.external.id===m.external.id))list.push(m);
  groups.set(key,list);
 }
 return [...groups].map(([key,variants])=>({key,match:variants[0],variants}));
}
export function wineTitle(match:WineMatch):string{
 const name=match.name.trim().replace(/[,]+/g," ").replace(/\s+/g," ");
 return match.producer&&!identityText(name).includes(identityText(match.producer))?match.producer+" "+name:name;
}
export function wineOrigin(match:WineMatch):string{
 const values=[match.country,match.region,match.appellation].filter((v):v is string=>!!v);
 return values.filter((v,i)=>values.findIndex(x=>identityText(x)===identityText(v))===i).join(", ");
}
