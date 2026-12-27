"use client";
import {useState} from "react";
import {Globe,ArrowRight} from "lucide-react";
import world from "./maps/world-countries.json";
import {cellarStatistics,type CellarCount} from "../lib/cellar-statistics";
import type {Wine,Entry} from "./data";
export default function CellarStatistics({wines,inventory,onCountry}:{wines:Wine[];inventory:Entry[];onCountry:(country:string,id:string)=>void}){
 const [country,setCountry]=useState(''),[metric,setMetric]=useState<'bottles'|'wines'>('bottles'),[zoom,setZoom]=useState(false);
 const stats=cellarStatistics(wines,inventory,country||undefined),selected=stats.countries.find(c=>c.id===country),unit=metric==='bottles'?'flasker':'viner',max=Math.max(1,...stats.countries.map(c=>c[metric]));
 const bars=(rows:CellarCount[],click?:(c:CellarCount)=>void)=>{const largest=Math.max(1,...rows.map(c=>c[metric]));return <div className="cellar-bars">{[...rows].sort((a,b)=>b[metric]-a[metric]).map(c=><button key={c.id} className="cellar-bar" disabled={!click} onClick={()=>click?.(c)}><span>{c.name}</span><strong>{c[metric]}</strong><i><b style={{width:100*c[metric]/largest+'%'}}/></i></button>)}</div>};
 return <section className="cellar-statistics"><div className="page-heading"><span className="eyebrow">SAMLINGEN DIN</span><h1>Kjelleren i verden</h1><p>Fordeling av viner som er på lager nå.</p></div>
 <div className="cellar-stat-totals"><div><strong>{stats.bottles}</strong><span>flasker</span></div><div><strong>{stats.profiles}</strong><span>vinprofiler</span></div><div><strong>{stats.countries.filter(c=>!c.id.startsWith('unknown:')).length}</strong><span>kjente land</span></div></div>
 <div className="stats-view-controls"><div role="group" aria-label="Tell flasker eller viner"><button aria-pressed={metric==='bottles'} onClick={()=>setMetric('bottles')}>Flasker</button><button aria-pressed={metric==='wines'} onClick={()=>setMetric('wines')}>Viner</button></div><div role="group" aria-label="Kartutsnitt"><button aria-pressed={!zoom} onClick={()=>setZoom(false)}>Verden</button><button aria-pressed={zoom} onClick={()=>setZoom(true)}>Europa</button></div></div>
 {metric==='wines'&&<small className="map-data-credit">Hver vin og årgang på lager telles én gang.</small>}
 <div className="cellar-world-map" data-swipe-ignore><svg viewBox={zoom?'320 28 145 115':'0 20 720 310'} role="group" aria-label={'Verdenskart over antall '+unit+' per land'}>{world.map(c=>{const row=stats.countries.find(r=>r.id===c.id),n=row?.[metric]||0;return <path key={c.id} d={c.path} style={n?{fill:`rgba(119,49,71,${.28+.72*Math.sqrt(n/max)})`}:undefined} className={country===c.id?'is-selected':''} tabIndex={n?0:undefined} role={n?'button':undefined} aria-label={(row?.name||c.name)+': '+n+' '+unit} aria-pressed={n?country===c.id:undefined} onClick={()=>{if(n)setCountry(country===c.id?'':c.id)}} onKeyDown={e=>{if(n&&(e.key==='Enter'||e.key===' ')){e.preventDefault();setCountry(country===c.id?'':c.id)}}}><title>{(row?.name||c.name)+": "+n+" "+unit}</title></path>})}</svg><div className="map-count-legend"><span>0</span><i/><span>{max} {unit}</span></div></div>
 <small className="map-data-credit">Kart: Natural Earth · Fargen viser antall per land, ikke geografisk tetthet per km².</small>
 {stats.unmapped>0&&<p className="stats-unmapped">{stats.unmapped} flasker mangler et kjent land på kartet og er tatt med i diagrammene.</p>}
 {!stats.bottles&&<div className="empty"><Globe/><h3>Samlingen din starter her</h3><p>Registrer en flaske, så fylles kartet og diagrammene automatisk.</p></div>}
 <div className="cellar-chart-grid"><section><h2>Fordelt på land</h2><p>Trykk på et land for å se regionene.</p>{bars(stats.countries,c=>setCountry(country===c.id?'':c.id))}</section><section><div className="region-chart-heading"><h2>{selected?'Regioner i '+selected.name:'Fordelt på region'}</h2>{country&&<button className="text-link" onClick={()=>setCountry('')}>Alle land</button>}</div>{bars(stats.regions)}{selected&&<button className="button outline full" onClick={()=>onCountry(selected.name,selected.id)}>Se vinene fra {selected.name}<ArrowRight size={16}/></button>}</section></div>
 </section>
}
