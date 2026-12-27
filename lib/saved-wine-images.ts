import type {State,Wine} from "../app/data";
import type {WineMatch} from "../app/wine-data";
import {mergeVinmonopoletProfile} from "./vinmonopolet-profile";
import {sameWine} from "./wine-search";
import {enrichWineReference} from "./wine-reference";
const missing=(v:unknown)=>v===undefined||v===null||v===''||v==='Ukjent produsent'||Array.isArray(v)&&!v.some(Boolean);
// Learn only missing facts for an exact wine identity and compatible vintage.
// The existing name, year, personal notes, stock and history remain authoritative.
export function savedWineImages(state:State,matches:WineMatch[]):State{
 let changed=false;
 const custom=state.custom.map(w=>{
  const base=enrichWineReference(w);let next=w;
  for(const match of matches){
   if(match.vintage&&match.vintage!==w.vintage||!sameWine({...base,producer:base.producer==='Ukjent produsent'?'':base.producer,external:base.external||{provider:'wineapi',id:base.id,at:''}},match))continue;
   if(match.external.provider==="vinmonopolet"){const enriched=mergeVinmonopoletProfile(next,match);if(JSON.stringify(enriched)!==JSON.stringify(next)){next=enriched;changed=true}}
   const patch:Partial<Wine>={};
   for(const key of ['producer','country','region','appellation','classification','grapes','type','description','profile','food','reference'] as const){
    const value=match[key];if(!missing(next[key])||missing(value))continue;
    if(key==='description'&&[...String(value).matchAll(/\b(?:19|20)\d{2}\b/g)].some(y=>Number(y[0])!==w.vintage))continue;
    (patch as any)[key]=value;
   }
   if(!w.imageChoice&&!w.editedFields?.includes("bottleImage")&&(!w.photo||w.photoRole==="label-reference")&&match.bottleImage&&(!next.bottleImage||next.bottleImage.startsWith('https://bilder.vinmonopolet.no/'))&&next.bottleImage!==match.bottleImage)patch.bottleImage=match.bottleImage;
   if(Object.keys(patch).length){next={...next,...patch,sources:[...(next.sources||[]).filter(s=>s.provider!==match.external.provider||s.id!==match.external.id),match.external]};changed=true}
  }
  return next;
 });
 return changed?{...state,custom}:state;
}
