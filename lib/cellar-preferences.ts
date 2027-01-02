import type {Wine,Entry,Activity} from '../app/data';
import {wineGeography,geographyKey} from './wine-geography';
export const preferenceDimensions=['country','region','producer','grape','vintage','flavour'] as const;
export type PreferenceDimension='all'|typeof preferenceDimensions[number];
export const preferenceDimensionLabels={country:'Land',region:'Region',producer:'Produsent',grape:'Drue',vintage:'Årgang',flavour:'Smaksnote'} as const;
export type PreferenceMetric='bottles'|'wines'|'rated'|'notes'|'score';
export type PreferenceWine={wine:Wine;bottles:number;rating?:number;comments:string[]};
export type PreferenceGroup={id:string;name:string;dimension:Exclude<PreferenceDimension,'all'>;bottles:number;wines:number;rated:number;notes:number;score:number;average?:number;members:PreferenceWine[]};
export function cellarPreferences(wines:Wine[],inventory:Entry[],history:Activity[],dimension:PreferenceDimension):PreferenceGroup[]{
 if(dimension==='all')return preferenceDimensions.flatMap(d=>cellarPreferences(wines,inventory,history,d).map(g=>({...g,id:d+'|'+g.id})));
 const catalogue=new Map(wines.map(w=>[w.id,w])),entries=new Map(inventory.map(e=>[e.id,e]));
 const ids=new Set([...inventory.map(e=>e.id),...history.map(h=>h.wineId)]),groups=new Map<string,PreferenceGroup>();
 for(const id of ids){
  const wine=catalogue.get(id);if(!wine)continue;const entry=entries.get(id),events=history.filter(h=>h.wineId===id).sort((a,b)=>b.date.localeCompare(a.date));
  const valid=(v:unknown):v is number=>typeof v==='number'&&Number.isFinite(v)&&v>0&&v<=5;
  const rating=valid(entry?.rating)?entry.rating:events.find(h=>valid(h.rating))?.rating;
  const comments=[...new Set([entry?.note,...events.map(h=>h.note)].filter((v):v is string=>typeof v==='string'&&!!v.trim()).map(v=>v.trim()))];
  const bottles=Math.max(0,entry?.qty||0);
  if(!bottles&&!rating&&!comments.length)continue;
  // These are notes associated with wines rated 4–5 stars, not sentiment inferred from prose.
  const flavours=rating&&rating>=4?[...new Set([...(entry?.tastingNotes||[]),...events.flatMap(h=>h.tastingNotes||[]),...wine.notes].map(s=>s.trim()).filter(Boolean))]:[];
  const names=dimension==='region'?[wineGeography(wine).region||'Ukjent region']:dimension==='country'?[wine.country||'Ukjent land']:dimension==='producer'?[wine.producer||'Ukjent produsent']:dimension==='vintage'?[wine.vintage?String(wine.vintage):'Ukjent årgang']:dimension==='flavour'?flavours:[...new Set(wine.grapes.length?wine.grapes:['Ukjent drue'])];
  for(const name of names){const key=dimension==='region'?geographyKey(wine.country)+'|'+geographyKey(name):geographyKey(name);const g=groups.get(key)||{id:key,name,dimension,bottles:0,wines:0,rated:0,notes:0,score:0,members:[]};g.bottles+=bottles;g.wines+=bottles>0?1:0;g.rated+=rating?1:0;g.score+=rating||0;g.notes+=comments.length;g.members.push({wine,bottles,rating,comments});groups.set(key,g)}
 }
 return [...groups.values()].map(g=>{const rated=g.members.filter(m=>m.rating!==undefined);return {...g,average:rated.length?rated.reduce((sum,m)=>sum+m.rating!,0)/rated.length:undefined}}).sort((a,b)=>b.rated-a.rated||b.wines-a.wines||a.name.localeCompare(b.name));
}
export type PackedBubble={id:string;x:number;y:number;r:number};
// Uniform scaling preserves area ratios. No minimum radius inflates small groups.
export function packPreferenceBubbles(groups:{id:string;value:number}[],width=720,height=430):PackedBubble[]{
 const positive=groups.filter(g=>g.value>0).sort((a,b)=>b.value-a.value||a.id.localeCompare(b.id));if(!positive.length)return [];
 const biggest=Math.sqrt(positive[0].value),placed:PackedBubble[]=[];
 for(const g of positive){const r=Math.sqrt(g.value),step=biggest/10;let x=0,y=0,found=false;
  for(let n=0;n<16000;n++){const distance=step*Math.sqrt(n),angle=n*2.3999632297;x=Math.cos(angle)*distance;y=Math.sin(angle)*distance;if(placed.every(p=>Math.hypot(p.x-x,p.y-y)>=p.r+r+biggest*.06)){found=true;break}}
  if(!found){x=Math.max(0,...placed.map(p=>p.x+p.r))+r+biggest*.1;y=0}
  placed.push({id:g.id,x,y,r});
 }
 const left=Math.min(...placed.map(p=>p.x-p.r)),right=Math.max(...placed.map(p=>p.x+p.r)),top=Math.min(...placed.map(p=>p.y-p.r)),bottom=Math.max(...placed.map(p=>p.y+p.r));
 const scale=Math.min((width-24)/(right-left),(height-24)/(bottom-top));
 return placed.map(p=>({...p,x:width/2+(p.x-(left+right)/2)*scale,y:height/2+(p.y-(top+bottom)/2)*scale,r:p.r*scale}));
}
