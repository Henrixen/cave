import world from '../app/maps/world-countries.json';
import type {Wine} from '../app/data';
import {regions} from '../app/data';
const normal=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
export type MapGeometry={type:'Polygon'|'MultiPolygon';coordinates:number[][][]|number[][][][]};
export function countryGeometry(path:string,id:string):MapGeometry{
 let rings=(path.match(/M[^Z]+Z/g)||[]).map(part=>{const pairs=[...part.matchAll(/(-?[\d.]+),(-?[\d.]+)/g)].map(p=>[Number((Number(p[1])/2-180).toFixed(4)),Number((90-Number(p[2])/2).toFixed(4))]);if(pairs.length&&pairs[0].join()!==pairs.at(-1)!.join())pairs.push(pairs[0]);return pairs}).filter(r=>r.length>=4);
 // Wine-country view: France's overseas departments remain real geography,
 // but do not belong to the metropolitan French wine-density shape/focus.
 if(id==='FRA')rings=rings.filter(r=>r.some(([lon,lat])=>lon>-6&&lon<11&&lat>41&&lat<52));
 const area=(r:number[][])=>Math.abs(r.reduce((n,p,i)=>{const q=r[(i+1)%r.length];return n+p[0]*q[1]-q[0]*p[1]},0));
 const inside=(p:number[],ring:number[][])=>{let yes=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){const a=ring[i],b=ring[j];if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])yes=!yes}return yes};
 const polygons:number[][][][]=[];
 for(const ring of rings.sort((a,b)=>area(b)-area(a))){const parent=polygons.find(poly=>inside(ring[0],poly[0])&&!poly.slice(1).some(hole=>inside(ring[0],hole)));if(parent)parent.push(ring);else polygons.push([ring])}
 return {type:'MultiPolygon',coordinates:polygons};
}
export const countryFeatures=world.map(c=>({type:'Feature' as const,properties:{id:c.id,name:c.name},geometry:countryGeometry(c.path,c.id)}));
export const countryFocus:Record<string,[[number,number],[number,number]]>={FRA:[[41,-5.5],[51.5,10]],USA:[[24,-125],[50,-66]],GBR:[[49,-8.5],[59.5,2]],NZL:[[-47.5,165],[-34,179.8]]};
export function canonicalRegion(name:string,appellation=''){
 const n=normal(name);if(n==='california'&&/sonoma/i.test(appellation))return 'Sonoma';if(n==='california'&&/napa/i.test(appellation))return 'Napa';const alias:Record<string,string>={burgund:'Bourgogne',burgundy:'Bourgogne',piedmont:'Piemonte',tuscany:'Toscana','sonoma county':'Sonoma','sonoma valley':'Sonoma','napa valley':'Napa','rhone valley':'Rhône',rhone:'Rhône','moulis':'Bordeaux','moulis-en-medoc':'Bordeaux',santenay:'Bourgogne'};
 return alias[n]||regions.find(r=>normal(r.name)===n)?.name||regions.find(r=>r.appellations.some(a=>normal(a)===n))?.name||(!n?regions.find(r=>r.appellations.some(a=>normal(a)===normal(appellation)))?.name:undefined)||name.trim()||'Ukjent region';
}
export function mapRegionPoint(name:string,country:string,wines:Wine[]){
 const r=regions.find(r=>normal(r.name)===normal(name)&&(r.country===country||country==='Storbritannia'&&r.country==='England'));if(r)return r.coords as [number,number];
 const local:Record<string,[number,number]>={Sonoma:[38.51,-122.9],Napa:[38.5,-122.3]};return local[name];
}
