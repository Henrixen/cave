import type {Wine} from "../app/data";
import type {WineMatch} from "../app/wine-data";
import {normalizeWineLocation} from "./wine-location";
const empty=(v:unknown)=>v===undefined||v===null||v===''||v==='Ukjent produsent'||Array.isArray(v)&&!v.some(Boolean);
const same=(a:unknown,b:unknown)=>JSON.stringify(a)===JSON.stringify(b);
export function mergeVinmonopoletProfile<T extends Partial<Wine>>(wine:T,detail:WineMatch,prefer=false):T{
 if(detail.external.provider!=='vinmonopolet')throw Error('Forventet en Vinmonopolet-profil.');
 const sourceYear=detail.vintage||detail.external.vintage||0,year=wine.vintage||0,different=!!sourceYear&&sourceYear!==year;
 const scope=different?'different':sourceYear?'vintage':'general';
 const result={...wine},fields:Record<string,unknown>={...wine.vinmonopolet?.fields};
 const keys=different?['producer','country','region','appellation','classification','type'] as const:['producer','country','region','appellation','classification','type','grapes','grapeShares','drinkFrom','drinkTo','description','notes','profile','food','barcode','abv','aroma','taste','colour','production'] as const;
 for(const key of keys){
  const value=key==='abv'?detail.abv??detail.external.abv:detail[key];
  if(empty(value)||wine.editedFields?.includes(key))continue;
  const old=wine[key],previous=wine.vinmonopolet?.fields?.[key];
  if(!(empty(old)||((key==='drinkFrom'||key==='drinkTo')&&old===0))&&!(prefer&&!different)&&!(previous!==undefined&&same(old,previous)&&!different))continue;
  const applied=key==='profile'&&Array.isArray(value)?value.map((v,i)=>v||wine.profile?.[i]||0):value;
  (result as any)[key]=applied;fields[key]=applied;
 }
 if(detail.retailPrice&&Number.isFinite(detail.retailPrice.amount)&&detail.retailPrice.amount>0&&detail.retailPrice.currency==='NOK'&&detail.retailPrice.id===detail.external.id)result.retailPrice=detail.retailPrice;
 result.vinmonopolet={id:detail.external.id,at:detail.external.at,vintage:sourceYear||undefined,scope,fields};
 result.sources=[...(wine.sources||[]).filter(s=>s.provider!=='vinmonopolet'||s.id!==detail.external.id),detail.external];
 // A source lookup never changes the saved identity, vintage, price or personal ratings.
 return normalizeWineLocation(result);
}
