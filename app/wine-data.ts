import type {Wine} from "./data";
export type Provider = "wineapi"|"winevery"|"vinmonopolet";
export type ExternalSource={provider:Provider;id:string;vintage?:number;rating?:number;ratingCount?:number;critics?:{reviewer:string;score:string}[];abv?:number;at:string};
export type WineMatch = Partial<Omit<Wine,"id"|"external">> & {name:string;producer:string;bottleImage?:string;external:ExternalSource};
export type Quota = {provider:Provider;remaining?:number;reset?:string};
export const providerName=(p:Provider)=>p==="vinmonopolet"?"Vinmonopolet":p==="wineapi"?"WineAPI":"WineVery";

const str=(x:unknown):string=>typeof x==="string"?x.trim().slice(0,4000):x&&typeof x==="object"&&"name" in x?str(x.name):"";
const num=(x:unknown):number|undefined=>typeof x==="number"&&Number.isFinite(x)?x:typeof x==="string"&&x.trim()&&Number.isFinite(Number(x))?Number(x):undefined;
const label=(x:unknown)=>str(x);
const names=(x:unknown):string[]=>Array.isArray(x)?x.map(item=>str(item)||str(item?.food)||str(item?.grape)||str(item?.note)).filter(Boolean).slice(0,25):typeof x==="string"?x.split(/[,;]+/).map(t=>t.trim()).filter(Boolean).slice(0,25):[];
const translateCountry=(s:string)=>({"France":"Frankrike","Italy":"Italia","Spain":"Spania","Germany":"Tyskland","Austria":"Østerrike","United States":"USA","United States of America":"USA","South Africa":"Sør-Afrika","New Zealand":"New Zealand","Portugal":"Portugal","Australia":"Australia","Argentina":"Argentina","Chile":"Chile"} as Record<string,string>)[s]||s;
const regionName=(s:string)=>({"Burgundy":"Bourgogne","Piedmont":"Piemonte","Tuscany":"Toscana","Rhone":"Rhône","Rhone Valley":"Rhône","Rhône Valley":"Rhône","Loire Valley":"Loire"} as Record<string,string>)[s]||s;
function imageURL(raw:any):string|undefined{
 const candidates=[raw.imageUrl,raw.image_url,raw.bottleImage,raw.image?.url,raw.image,raw.images?.[0]?.url,raw.images?.[0]];
 for(const value of candidates){if(typeof value!=="string")continue;try{const u=new URL(value);if(u.protocol==="https:"&&!u.username&&!u.password)return u.href}catch{}}
 return undefined;
}
function typeOf(s:string){let t=s.toLowerCase();return /sparkling|champagne|musserende/.test(t)?"Musserende":/ros[ée]|rose/.test(t)?"Rosé":/white|hvit/.test(t)?"Hvit":/dessert|fortified|sweet/.test(t)?"Dessert":/red|rød/.test(t)?"Rød":""}
function axis(x:unknown,percent:boolean){const v=num(x);if(v===undefined)return 0;if(percent)return v>=0&&v<=100?Math.max(1,Math.min(5,Math.round(v/20))):0;return 0}
export function normalizeWine(raw:any,p:Provider):WineMatch|null{
 if(!raw||typeof raw!=="object")return null;
 const id=String(raw.id??"").trim(),name=str(raw.name),producer=str(raw.winery)||str(raw.producer);
 if(!id||!name)return null;
 const year=num(raw.vintage??raw.year),vintage=year&&Number.isInteger(year)&&year>=1900&&year<=new Date().getFullYear()?year:undefined;
 const rating=num(raw.averageRating??raw.rating?.value??raw.rating?.average??raw.rating?.score??raw.rating);
 const ratingCount=num(raw.ratingsCount??raw.ratingCount??raw.rating?.count??raw.reviewCount);
 const abv=num(raw.alcoholContent??raw.abvPercent??raw.abv);
 const critics=Array.isArray(raw.scores)?raw.scores.map((x:any)=>({reviewer:str(x.reviewer),score:str(x.scoreText)||(num(x.score)!==undefined?String(x.score):"")})).filter((c:any)=>c.reviewer&&c.score).slice(0,12):[];
 const tp=raw.tasteProfile??raw.taste??{};
 const profile=p==="winevery"?[axis(tp.body??tp.boldness??tp.bold,true),axis(tp.acidity??tp.acid,true),axis(tp.sweetness??tp.sweet,true),axis(tp.tannin??tp.tannins,true)]:[0,0,0,0];
 const type=typeOf(label(raw.type??raw.wineType));
 return {name,producer,bottleImage:imageURL(raw),vintage:vintage??0,type:type||"",country:translateCountry(str(raw.country)||str(raw.region?.country)),region:regionName(str(raw.region)),appellation:str(raw.appellation),grapes:names(raw.grapes),notes:names(raw.tastingNotes??raw.aromas??raw.notes),description:str(raw.description),profile,food:names(raw.foodPairings??raw.pairings),external:{provider:p,id,vintage,rating:rating!==undefined&&rating>0?rating:undefined,ratingCount:ratingCount!==undefined&&ratingCount>=0?ratingCount:undefined,critics,abv:abv!==undefined&&abv>0&&abv<=100?abv:undefined,at:new Date().toISOString()}};
}
export function matchesFrom(data:any,p:Provider):WineMatch[]{const rows=p==="wineapi"?data?.results:data?.data?.wines;return (Array.isArray(rows)?rows:[]).map(x=>normalizeWine(x,p)).filter((x):x is WineMatch=>!!x)}
