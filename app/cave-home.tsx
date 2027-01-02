"use client";
import {wineDisplayName} from "../lib/wine-location";
import {Search,ScanLine,Plus,Minus,Bookmark,Wine as WineIcon,ChevronRight,Globe,CalendarDays,ChartBar} from "lucide-react";
import type {Wine,Entry} from "./data";
export default function CaveHome({total,ready,wishes,entries,loaded,onScan,onPage,onOpen,renderBottle,onImage}:{total:number;ready:number;wishes:number;entries:{w:Wine;e:Entry}[];loaded:boolean;onScan:(mode:"in"|"out")=>void;onPage:(page:string)=>void;onOpen:(wine:Wine)=>void;renderBottle:(wine:Wine)=>React.ReactNode;onImage?:(wine:Wine)=>void}){
 const recent=[...entries].sort((a,b)=>(b.e.added||"").localeCompare(a.e.added||"")).slice(0,4);
 return <div className="cave-home">
 <section className="home-inspiration"><img src="/regions/cave-cellar-home.png" alt="Illustrasjon: lun vinkjeller med vinreoler og smaksbord" fetchPriority="high"/><div><span className="eyebrow">DIN PRIVATE SAMLING</span><h1>En god flaske.<br/><em>Et godt øyeblikk.</em></h1><p>{!loaded?"Åpner samlingen din …":total?total+(total===1?" flaske":" flasker")+" i kjelleren din.":"Samle, oppdag og nyt."}</p></div></section>
 <section className="home-shortcuts" aria-label="Snarveier"><div className="home-action-row" aria-label="Søk og registrering">
 <button className="home-action home-action-search" disabled={!loaded} onClick={()=>onPage("Årganger")}><span className="home-action-icon"><CalendarDays size={27}/></span><span><b>Årganger</b><small>Regioner og vurderinger</small></span><ChevronRight size={18}/></button>
 <button className="home-action home-action-add" disabled={!loaded} onClick={()=>onScan("in")}><span className="home-action-icon"><Plus size={28}/></span><span><b>Legg til vin</b><small>Inn i samlingen</small></span><ChevronRight size={18}/></button>
 <button className="home-action home-action-out" disabled={!loaded} onClick={()=>onScan("out")}><span className="home-action-icon"><Minus size={28}/></span><span><b>Trekk ut vin</b><small>Registrer uttak</small></span><ChevronRight size={18}/></button>
 </div><div className="home-action-row" aria-label="Samlingen din">
 <button className="home-action" disabled={!loaded} onClick={()=>onPage("Statistikk")}><span className="home-action-icon"><ChartBar size={27}/></span><span><b>Statistikk</b><small>{total} {total===1?"flaske":"flasker"} i oversikten</small></span><ChevronRight size={18}/></button>
 <button className="home-action home-action-map" disabled={!loaded} onClick={()=>onPage("Statistikk")}><span className="home-action-icon"><Globe size={27}/></span><span><b>Kjelleren i verden</b><small>Kart, land og regioner</small></span><ChevronRight size={18}/></button>
 <button className="home-action" disabled={!loaded} onClick={()=>onPage("Ønskeliste")}><span className="home-action-icon"><Bookmark size={27}/></span><span><b>Ønskeliste</b><small>{wishes} viner</small></span><ChevronRight size={18}/></button>
 </div></section>
 {!!recent.length&&<section className="home-recent"><div className="home-section-title"><h2>I samlingen</h2><button onClick={()=>onPage("Kjelleren")}>Se alle <ChevronRight size={15}/></button></div><div className="home-wine-grid">{recent.map(({w,e})=><button key={w.id} className="home-wine-card" onClick={()=>onOpen(w)}><div className="home-wine-cover" onClick={e=>{if(onImage){e.stopPropagation();onImage(w)}}}>{renderBottle(w)}<span>{w.vintage||"NV"}</span></div><small>{w.producer}</small><h3>{wineDisplayName(w)}</h3><p>{w.region||w.country}</p><div><span>{e.qty} flasker</span>{e.rating>0&&<b aria-label={"Min vurdering "+e.rating+" av 5"}>★ {e.rating}</b>}</div></button>)}</div></section>}
 {ready>0&&<button className="home-readiness" onClick={()=>onPage("Kjelleren")}><CalendarDays size={22}/><span><b>{ready} flasker i estimert drikkevindu</b><small>Se samlingen</small></span><ChevronRight size={20}/></button>}

 <section className="home-discover"><span className="eyebrow">LITT MER Å OPPDAGE</span><h2>Verden i glasset</h2><div><button onClick={()=>onPage("Vinunivers")}><Globe size={25}/><span><b>Utforsk vin</b><small>Områder, druer og smak</small></span><ChevronRight size={18}/></button><button onClick={()=>onPage("Årganger")}><CalendarDays size={25}/><span><b>Finn en god årgang</b><small>Sammenlign områder og år</small></span><ChevronRight size={18}/></button></div></section>
 </div>
}
