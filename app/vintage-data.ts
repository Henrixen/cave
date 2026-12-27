import raw from './vintage-ratings.json';
import type {Wine} from './data';
export const vintageSource='https://www.vinmonopolet.no/fag/argangstabell';
export function vintageValue(value:string|null){
 if(!value||! /^(?:10|[1-9])(?:-(?:10|[1-9]))?$/.test(value))return {display:value||'–',score:null,low:null,high:null};
 const [low,upper]=value.split('-').map(Number),high=upper??low;
 return {display:value.replace('-','–'),score:(low+high)/2,low,high};
}
export const vintageCharts=raw.map(c=>({...c,ratings:c.values.map(([year,value])=>({year:Number(year),...vintageValue(value as string|null)}))}));
export type VintageChart=typeof vintageCharts[number];
export const vintageGrade=(score:number|null)=>score===null?'unknown':score>=8?'good':score>=6?'average':'weak';
const norm=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
export function matchesVintageStyle(w:Wine,c:VintageChart){
 const name=norm(w.name+' '+w.appellation),region=norm(w.region);
 if(c.country!==w.country)return false;
 if(c.region==='Østerrike'){if(w.type!=='Hvit')return false;return true}
 if(region!==norm(c.region))return false;
 const expected=c.label.includes('Hvit')||c.label.includes('hvit')?'Hvit':c.label.includes('Musserende')?'Musserende':c.label.includes('Forsterket')?'Dessert':'Rød';
 if(w.type!==expected)return false;
 if(c.region==='Bordeaux'){
  if(c.label.startsWith('Vest'))return /medoc|moulis|pauillac|margaux|saint-estephe|saint-julien|listrac|pessac|graves/.test(name);
  if(c.label.startsWith('Øst'))return /pomerol|saint-emilion|fronsac/.test(name);
  return c.label.includes('Sauternes')?/sauternes|barsac/.test(name):!/sauternes|barsac/.test(name);
 }
 if(c.region==='Bourgogne')return /beaune|nuits|chassagne|puligny|meursault|saint-aubin|corton|santenay|auxey|saint-romain|monthelie|gevrey|chambolle|morey|vosne|vougeot|fixin|marsannay|echezeaux|pommard|volnay/.test(name);
 if(c.region==='Rhône')return c.label.startsWith('Nord')?/cote-rotie|hermitage|cornas|saint-joseph|crozes|saint-peray/.test(name):/chateauneuf|gigondas|vacqueyras|rasteau|cairanne|tavel|luberon|ventoux/.test(name);
 return true;
}
export function vintageChartFor(w:Partial<Wine>,region=w.region||''){
 const full={name:'',appellation:'',country:'',type:'',...w} as Wine;
 const exact=vintageCharts.findIndex(c=>matchesVintageStyle(full,c));if(exact>=0)return exact;
 const list=vintageCharts.map((c,index)=>({c,index})).filter(({c})=>c.region===region);
 return list.find(({c})=>w.type==='Hvit'?/hvit/i.test(c.label):w.type==='Musserende'?/Musserende/.test(c.label):/Rød/.test(c.label))?.index??list[0]?.index??-1;
}
