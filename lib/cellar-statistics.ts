import {canonicalRegion} from "./cellar-map";
import {wineGeography,geographyKey} from "./wine-geography";
import type {Wine,Entry} from "../app/data";
import countries from "../app/maps/world-countries.json";
const norm=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
export const countryLabels:Record<string,string>={FRA:'Frankrike',ITA:'Italia',ESP:'Spania',DEU:'Tyskland',PRT:'Portugal',AUT:'Østerrike',USA:'USA',AUS:'Australia',NZL:'New Zealand',ZAF:'Sør-Afrika',CHL:'Chile',ARG:'Argentina',GRC:'Hellas',HUN:'Ungarn',GEO:'Georgia',NOR:'Norge',GBR:'Storbritannia',CHE:'Sveits',SVN:'Slovenia',HRV:'Kroatia',ROU:'Romania',BGR:'Bulgaria',CAN:'Canada',BRA:'Brasil',URY:'Uruguay',LBN:'Libanon',ISR:'Israel',TUR:'Tyrkia'};
const aliases:Record<string,string>={fr:'FRA',it:'ITA',es:'ESP',de:'DEU',pt:'PRT',at:'AUT',us:'USA',au:'AUS',nz:'NZL',za:'ZAF',cl:'CHL',ar:'ARG',gr:'GRC',gb:'GBR',lb:'LBN',no:'NOR',ch:'CHE',hu:'HUN',ge:'GEO',si:'SVN',hr:'HRV',ro:'ROU',bg:'BGR',ca:'CAN',br:'BRA',uy:'URY',il:'ISR',tr:'TUR',cz:'CZE',france:'FRA',italy:'ITA',spain:'ESP',germany:'DEU','united states':'USA','united states of america':'USA','south africa':'ZAF',england:'GBR',uk:'GBR',greece:'GRC',austria:'AUT',switzerland:'CHE',czechia:'CZE','czech republic':'CZE'};
export function countryID(name:string){const n=norm(name);return aliases[n]||Object.entries(countryLabels).find(([,label])=>norm(label)===n)?.[0]||countries.find(c=>norm(c.name)===n||norm(c.id)===n)?.id||null}
export function countryBucket(name:string){return countryID(name)||"unknown:"+norm(name||"Ukjent land")}
export type CellarCount={id:string;name:string;bottles:number;wines:number};
export type CellarGeographyFilter={country:string;region:string;subregion:string};
export function wineGeographyIDs(w:Partial<Wine>){const g=wineGeography(w),country=countryBucket(w.country||'');const region=country+'|'+norm(g.region);return {country,region,subregion:region+'|'+geographyKey(g.subregion)}}
export function matchesCellarGeography(w:Partial<Wine>,filter:Partial<CellarGeographyFilter>){const ids=wineGeographyIDs(w);return (!filter.country||filter.country===ids.country)&&(!filter.region||filter.region===ids.region)&&(!filter.subregion||filter.subregion===ids.subregion)}
export function cellarStatistics(wines:Wine[],inventory:Entry[],selectedCountry?:string,selectedRegion?:string,selectedSubregion?:string){
 const catalogue=new Map(wines.map(w=>[w.id,w])),stock=new Map<string,number>();
 for(const e of inventory)if(Number.isInteger(e.qty)&&e.qty>0)stock.set(e.id,(stock.get(e.id)||0)+e.qty);
 const byCountry=new Map<string,CellarCount>(),byRegion=new Map<string,CellarCount>(),bySubregion=new Map<string,CellarCount>();let bottles=0,profiles=0,unmapped=0,filteredBottles=0,filteredProfiles=0;
 for(const [id,qty] of stock){
  const w=catalogue.get(id),code=countryID(w?.country||''),country=code?(countryLabels[code]||countries.find(c=>c.id===code)?.name||w?.country||''):(w?.country||'Ukjent land');
  const key=code||'unknown:'+norm(country);bottles+=qty;profiles++;if(!code)unmapped+=qty;
  const c=byCountry.get(key)||{id:key,name:country,bottles:0,wines:0};c.bottles+=qty;c.wines++;byCountry.set(key,c);
  if(!selectedCountry||selectedCountry===key){
   const region=canonicalRegion(w?.region||'',w?.appellation||''),rkey=key+'|'+norm(region);const r=byRegion.get(rkey)||{id:rkey,name:region+' · '+country,bottles:0,wines:0};r.bottles+=qty;r.wines++;byRegion.set(rkey,r);
   if(!selectedRegion||selectedRegion===rkey){const sub=wineGeography(w||{}).subregion,skey=rkey+'|'+geographyKey(sub);const row=bySubregion.get(skey)||{id:skey,name:sub,bottles:0,wines:0};row.bottles+=qty;row.wines++;bySubregion.set(skey,row);if(!selectedSubregion||selectedSubregion===skey){filteredBottles+=qty;filteredProfiles++}}
  }
 }
 const sort=(a:CellarCount,b:CellarCount)=>b.bottles-a.bottles||a.name.localeCompare(b.name);
 return {bottles,profiles,unmapped,filteredBottles,filteredProfiles,subregions:[...bySubregion.values()].sort(sort),countries:[...byCountry.values()].sort(sort),regions:[...byRegion.values()].sort(sort)};
}
