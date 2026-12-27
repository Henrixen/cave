// Server-only: compressed catalogs are not included in the browser bundle.
import {readFile} from 'node:fs/promises';
import {gunzip} from 'node:zlib';
import {promisify} from 'node:util';
import {join} from 'node:path';
import {grapes as grapeAtlas} from '../app/data';
import {canonicalGrape} from '../app/knowledge-data';
import type {WineMatch} from '../app/wine-data';
export type ArchiveProvider='xwines'|'winetasting';
const unzip=promisify(gunzip);
const catalog=new Map<ArchiveProvider,Promise<{raw:ArchiveRow;text:string}[]>>();
type ArchiveRow={id:string;name:string;producer:string;country:string;region:string;appellation?:string;type?:string;grapes?:string[];food?:string[];vintages?:number[];body?:string;acidity?:string;abv?:number;style?:string;variety?:string;points?:number};
const normal=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const country=(s:string)=>({'France':'Frankrike','Italy':'Italia','Spain':'Spania','Germany':'Tyskland','Austria':'Østerrike','United States':'USA','US':'USA','Greece':'Hellas','Lebanon':'Libanon','England':'England','South Africa':'Sør-Afrika'} as Record<string,string>)[s]||s;
const region=(s:string)=>({'Burgundy':'Bourgogne','Piedmont':'Piemonte','Tuscany':'Toscana','Rhone Valley':'Rhône','Rhône Valley':'Rhône','Loire Valley':'Loire'} as Record<string,string>)[s]||s;
async function rows(provider:ArchiveProvider){let pending=catalog.get(provider);if(!pending){pending=readFile(join(process.cwd(),'data/wine-archives',provider+'.json.gz')).then(unzip).then(bytes=>(JSON.parse(bytes.toString('utf8')) as ArchiveRow[]).map(raw=>({raw,text:normal([raw.name,raw.producer,raw.country,country(raw.country),raw.region,region(raw.region),raw.appellation,...(raw.grapes||[]),raw.variety].filter(Boolean).join(' '))})));catalog.set(provider,pending);pending.catch(()=>catalog.delete(provider))}return pending}
export function archiveMatch(r:ArchiveRow,provider:ArchiveProvider):WineMatch{
 const year=r.name.match(/\b(?:19|20)\d{2}\b/g),vintage=provider==='winetasting'&&year?.length===1?Number(year[0]):0;
 const grapes=r.grapes||(!r.variety||/blend|ros[eé]|champagne|sparkling|portuguese|rh[oô]ne|bordeaux/i.test(r.variety)?[]:[r.variety]);
 const type=provider==='xwines'?({'Red':'Rød','White':'Hvit','Sparkling':'Musserende','Rosé':'Rosé','Dessert':'Dessert','Dessert/Port':'Dessert'} as Record<string,string>)[r.type||'']||'':/sparkling|champagne/i.test(r.variety||'')?'Musserende':r.variety==='Rosé'?'Rosé':/red|rouge/i.test(r.variety||'')?'Rød':/white|blanc/i.test(r.variety||'')?'Hvit':grapeAtlas.find(g=>g.name===canonicalGrape(r.variety||''))?.type||'';
 return {name:r.name,producer:r.producer,country:country(r.country),region:region(r.region),appellation:r.appellation||'',vintage,grapes,type,food:r.food||[],availableVintages:r.vintages,profile:[0,0,0,0],notes:[],imageChecked:true,
 external:{provider,id:r.id,at:provider==='xwines'?'2022-12-31T00:00:00Z':'2021-09-11T00:00:00Z',archiveYear:provider==='xwines'?2022:2021,vintage:vintage||undefined,abv:r.abv||undefined,body:r.body,acidity:r.acidity,style:r.style,url:provider==='xwines'?'https://github.com/rogerioxavier/X-Wines':'https://www.kaggle.com/datasets/mysarahmadbhat/wine-tasting',critics:r.points?[{reviewer:'Wine Enthusiast · Kaggle-arkiv',score:r.points+'/100'}]:[]}};
}
export async function searchArchive(provider:ArchiveProvider,query:string,page=1,limit=24){
 const tokens=normal(query.replace(/\b(?:19|20)\d{2}\b/g,' ')).split(' ').filter(Boolean);if(!tokens.length)return {matches:[],hasNext:false};
 const all=await rows(provider),matches=all.filter(r=>tokens.every(t=>r.text.includes(t))).sort((a,b)=>{
 const q=normal(query);return Number(normal(b.raw.name+' '+b.raw.producer).includes(q))-Number(normal(a.raw.name+' '+a.raw.producer).includes(q))||a.raw.name.localeCompare(b.raw.name);
 });
 const start=(page-1)*limit;return {matches:matches.slice(start,start+limit).map(r=>archiveMatch(r.raw,provider)),hasNext:start+limit<matches.length,total:matches.length};
}
export async function archiveDetail(provider:ArchiveProvider,id:string){const record=(await rows(provider)).find(r=>r.raw.id===id);return record?archiveMatch(record.raw,provider):null}
