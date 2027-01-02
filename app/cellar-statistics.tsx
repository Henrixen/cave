"use client";
import {useEffect,useMemo,useState} from 'react';
import {Globe,ArrowRight,RotateCcw} from 'lucide-react';
import CellarWorldMap from './cellar-world-map';
import CountryFlag from './country-flag';
import {cellarStatistics,countryLabels,type CellarCount,type CellarGeographyFilter} from '../lib/cellar-statistics';
import {areaColour} from '../lib/wine-map-layers';
import type {Wine,Entry} from './data';
export type StatisticsSelection={country:string;region:string;subregion:string;metric:"bottles"|"wines"};
export default function CellarStatistics({wines,inventory,onCountry,initialSelection,onSelection}:{wines:Wine[];inventory:Entry[];initialSelection?:StatisticsSelection;onSelection?:(selection:StatisticsSelection)=>void;onCountry:(country:string,id:string,filter?:CellarGeographyFilter)=>void}){
 const [country,setCountry]=useState(initialSelection?.country||''),[region,setRegion]=useState(initialSelection?.region||''),[subregion,setSubregion]=useState(initialSelection?.subregion||''),[metric,setMetric]=useState<'bottles'|'wines'>(initialSelection?.metric||'bottles'),[resetToken,setResetToken]=useState(0);
 useEffect(()=>{onSelection?.({country,region,subregion,metric})},[country,region,subregion,metric,onSelection]);
 const value=inventory.reduce((sum,e)=>{const w=wines.find(w=>w.id===e.id),price=w?.price||((!w?.retailPrice?.vintage||w.retailPrice.vintage===w.vintage)?w?.retailPrice?.amount:0)||0;return sum+Math.max(0,e.qty)*price},0);
 const stats=useMemo(()=>cellarStatistics(wines,inventory,country||undefined,region||undefined,subregion||undefined),[wines,inventory,country,region,subregion]);
 const selected=stats.countries.find(c=>c.id===country)||(country?{id:country,name:countryLabels[country]||country,bottles:0,wines:0}:undefined);
 const selectCountry=(id:string)=>{setCountry(id);setRegion('');setSubregion('')};
 const selectRegion=(id:string)=>{if(id)setCountry(id.split('|')[0]);setRegion(id);setSubregion('')};
 const selectSubregion=(id:string)=>{if(id){const parts=id.split('|');setCountry(parts[0]);setRegion(parts.slice(0,2).join('|'))}setSubregion(id)};
 const reset=()=>{setCountry('');setRegion('');setSubregion('');setMetric('bottles');setResetToken(n=>n+1)};
 const bars=(rows:CellarCount[],click:(c:CellarCount)=>void,kind:'country'|'region'|'subregion')=>{const largest=Math.max(1,...rows.map(c=>c[metric]));return <div className="cellar-bars">{[...rows].sort((a,b)=>b[metric]-a[metric]).map(c=>{const name=kind==='region'?c.name.split(' · ')[0]:c.name,active=(kind==='country'?country:kind==='region'?region:subregion)===c.id;return <button key={c.id} className={'cellar-bar '+(active?'active-region':'')} aria-pressed={active} onClick={()=>click(c)}>{kind==='country'&&<CountryFlag country={c.id}/>}<span>{name}</span><strong className="bottle-count-circle">{c[metric]}</strong><i><b style={{width:100*c[metric]/largest+'%',background:areaColour(name)}}/></i></button>})}</div>};
 return <section className="cellar-statistics"><div className="page-heading"><h1>Samlingen din</h1></div>
 <div className="cellar-stat-totals"><div><strong>{stats.bottles}</strong><span>flasker</span></div><div><strong>{stats.profiles}</strong><span>vinprofiler</span></div><div><strong>{stats.countries.filter(c=>!c.id.startsWith('unknown:')).length}</strong><span>land</span></div><div title="Innkjøpspris, eller Vinmonopolet-pris for samme årgang når innkjøpspris mangler. Flasker uten pris er ikke medregnet."><strong>{value.toLocaleString("nb-NO",{maximumFractionDigits:0})} kr</strong><span>kjellerverdi</span></div></div>
 <div className="stats-filter-bar"><div className="stats-view-controls"><div role="group" aria-label="Tell flasker eller viner"><button aria-pressed={metric==='bottles'} onClick={()=>setMetric('bottles')}>Flasker</button><button aria-pressed={metric==='wines'} onClick={()=>setMetric('wines')}>Viner</button></div></div><button className="stats-reset" onClick={reset}><RotateCcw size={17}/>Nullstill</button></div>

 <div className="geography-overview"><section className="country-statistics statistics-panel"><h2>Land</h2>{bars(stats.countries,c=>selectCountry(c.id),'country')}</section><section className="map-region-inspector statistics-panel" aria-live="polite"><h2>Regioner</h2>{bars(stats.regions,c=>selectRegion(c.id),'region')}{!stats.regions.length&&<p>Ingen flasker i dette utvalget.</p>}</section><section className="subregion-overview statistics-panel" aria-live="polite"><h2>Appellasjoner</h2>{bars(stats.subregions,c=>selectSubregion(c.id),'subregion')}</section></div>
 <div className="geography-selection" aria-live="polite"><span><strong>{stats.filteredBottles}</strong> flasker · {stats.filteredProfiles} vinprofiler i utvalget</span><button className="button outline" onClick={()=>onCountry(selected?.name||'Hele verden',country,{country,region,subregion})}>Se vinene i kjelleren<ArrowRight size={16}/></button></div>
 <div className="cellar-map-layout"><CellarWorldMap countries={stats.countries} regions={stats.regions} country={country} region={region} subregion={subregion} resetToken={resetToken} metric={metric} wines={wines} inventory={inventory} onCountry={selectCountry} onRegion={selectRegion} onSubregion={selectSubregion}/></div>
 {stats.unmapped>0&&<p className="stats-unmapped">{stats.unmapped} flasker mangler et kjent land på kartet og er tatt med i diagrammene.</p>}{!stats.bottles&&<div className="empty"><Globe/><h3>Samlingen din starter her</h3><p>Registrer en flaske, så fylles kartet og diagrammene automatisk.</p></div>}
 </section>
}
