"use client";
import {useState} from "react";
import {Candy,Citrus,Sprout} from "lucide-react";
import type {Wine} from "./data";
export const tasteAxes=["Fylde","Syre","Sødme","Tannin"];
export const tasteLabels=["Ukjent","Lav","Lett","Middels","Høy","Svært høy"];
export const tastingNotes=["Sitrus","Eple","Smør","Nøtter","Røde bær","Mørke bær","Kirsebær","Krydder","Eik","Vanilje","Mineralsk","Blomster"];
export function tasteSectorPath(index:number,value:number){
 const radius=Math.max(0,Math.min(5,value))*24,angle=(index*90-90)*Math.PI/180,end=angle+Math.PI/2;
 return `M 160 160 L ${160+radius*Math.cos(angle)} ${160+radius*Math.sin(angle)} A ${radius} ${radius} 0 0 1 ${160+radius*Math.cos(end)} ${160+radius*Math.sin(end)} Z`;
}
const explanations=[
 'Fylde beskriver hvor lett eller rik vinen føles i munnen. Alkohol, ekstrakt og vinmaking påvirker dette; fylde er ikke et mål på kvalitet.',
 'Syre gir friskhet og får munnen til å produsere spytt. Druesort, modning og temperatur påvirker hvor mye syre druene beholder. Varmere forhold og mer modning reduserer ofte syren.',
 'Sødme kommer hovedsakelig fra restsukker etter gjæring. Fruktig aroma eller vanilje fra fat kan oppleves sødmefullt selv når vinen er tørr.',
 'Tannin gir en tørrende, snerpende følelse på tannkjøttet. Det kommer særlig fra drueskall og steiner, og kan også komme fra fat. Skallkontakt og lagring påvirker uttrykket.'
];
export function grapeTasteContext(wine:Partial<Wine>|undefined,index:number){
 const names=wine?.grapes||[],n=names.join(' ').toLowerCase();
 if(index===1&&/sangiovese|brunello/.test(n))return 'Sangiovese har ofte tydelig, frisk syre. Druens egen syreprofil og bevaring av syre gjennom modningen bidrar. Høyde, temperatur og høstetid påvirker resultatet. Dette er en generell druetendens, ikke en måling av denne flasken.';
 if(index===3&&/sangiovese|brunello|nebbiolo|cabernet/.test(n))return names.join(' / ')+ ' kan gi tydelige tanniner. Uttrekk fra skall under gjæring og lagring bestemmer hvor fast eller myk vinen oppleves. Dette er generell stilinformasjon.';
 if(index===1&&/riesling|barbera|nebbiolo|chenin|sauvignon/.test(n))return names.join(' / ')+' forbindes ofte med tydelig friskhet. Kjølig klima og tidligere høsting kan bevare mer syre. Produsent, årgang og modning gjør at enkeltviner varierer.';
 if(index===2&&names.length)return 'Druesorten alene avgjør ikke sødmen. '+names.join(' / ')+' kan vinifiseres tørt eller med restsukker; aroma er ikke det samme som sukker.';
 return names.length?'For '+names.join(' / ')+' varierer uttrykket med voksested, modning og vinmaking. Diagrammet viser den registrerte profilen, ikke et automatisk gjennomsnitt for druen.':'Legg til druesort for å få mer forklaring om druens vanlige stil. Ingen verdi beregnes fra druen alene.';
}
function TastePropertyIcon({index}:{index:number}){
 const common={className:"taste-property-icon",viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:1.6,strokeLinecap:"round" as const,strokeLinejoin:"round" as const,"aria-hidden":true as const};
 if(index===0)return <svg {...common}><path d="M7 3h10l1 7a6 6 0 0 1-12 0Z"/><path d="M6.5 9h11l.1 2a5.6 5.6 0 0 1-11.2 0Z" fill="#b74c62" stroke="none"/><path d="M7.2 12h9.6a5.3 5.3 0 0 1-9.6 0" fill="#510e27" stroke="none"/><path d="M12 16v5m-4 0h8"/></svg>;
 if(index===1)return <Citrus className="taste-property-icon" strokeWidth={1.7} aria-hidden="true"/>;
 if(index===2)return <Candy className="taste-property-icon" strokeWidth={1.7} aria-hidden="true"/>;
 return <Sprout className="taste-property-icon" strokeWidth={1.7} aria-hidden="true"/>;
}
export function TasteChart({profile,label="Smaksprofil",wine}:{profile:number[];label?:string;wine?:Partial<Wine>}){
 const [selected,setSelected]=useState<number|null>(null),p=tasteAxes.map((_,i)=>Math.round(Math.max(0,Math.min(5,profile[i]||0))));
 return <div className="taste-chart taste-rose taste-explorer taste-modern" aria-label={label}><div className="taste-chart-visual taste-corner-layout">{[3,0,2,1].map(i=><button type="button" key={i} className={'taste-corner-button taste-corner-'+i+' taste-legend-'+i} aria-pressed={selected===i} onClick={()=>setSelected(i)}><TastePropertyIcon index={i}/><span><strong>{tasteAxes[i]}</strong><b>{p[i]?p[i]+' / 5 · '+tasteLabels[p[i]]:'Ikke oppgitt'}</b></span></button>)}<svg key={p.join("-")} viewBox="20 20 280 280" role="group" aria-label={tasteAxes.map((a,i)=>a+": "+tasteLabels[p[i]]).join(", ")}>
 {p.map((v,i)=>v?<g key={i} className={'taste-slice taste-slice-'+i}><path d={tasteSectorPath(i,v)} className={"taste-sector taste-sector-"+i+(selected===i?' is-selected':'')} role="button" tabIndex={0} aria-label={tasteAxes[i]+': '+v+' av 5. Vis forklaring'} aria-pressed={selected===i} onClick={()=>setSelected(i)} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();setSelected(i)}}}><title>{tasteAxes[i]+": "+tasteLabels[v]}</title></path>{[1,2,3,4].filter(level=>level<v).map(level=><path key={level} d={tasteSectorPath(i,level)} className="taste-depth-band" aria-hidden="true"/>)}</g>:null)}
 {[1,2,3,4,5].map(n=><g key={n} className="taste-guide-ring"><circle cx="160" cy="160" r={n*24} className="taste-grid" fill="none"/></g>)}

 <line x1="160" y1="40" x2="160" y2="280" className="taste-grid"/><line x1="40" y1="160" x2="280" y2="160" className="taste-grid"/><circle cx="160" cy="160" r="5" className="taste-center"/>
 </svg></div>
 {selected!==null&&<div className="taste-explanation" aria-live="polite"><div><strong>{tasteAxes[selected]}{p[selected]?' · '+p[selected]+' av 5':''}</strong><button type="button" aria-label="Lukk smaksforklaring" onClick={()=>setSelected(null)}>×</button></div><p>{explanations[selected]}</p><p>{grapeTasteContext(wine,selected)}</p><a href="https://www.vinmonopolet.no/fag/vinland/italia/toscana" target="_blank" rel="noreferrer">Les mer hos Vinmonopolet ↗</a></div>}
 </div>
}
export function TastePicker({profile,onChange,notes,onNotes}:{profile:number[];onChange:(p:number[])=>void;notes:string[];onNotes:(n:string[])=>void}){
 return <div className="taste-picker"><fieldset><legend>Min smaksprofil</legend>{tasteAxes.map((axis,i)=><div className="taste-axis" key={axis}><span>{axis}</span><div role="group" aria-label={axis}>{[1,2,3,4,5].map(n=><button key={n} type="button" aria-label={axis+": "+tasteLabels[n]} aria-pressed={profile[i]===n} onClick={()=>onChange(tasteAxes.map((_,j)=>j===i?(profile[i]===n?0:n):profile[j]||0))}>{n}</button>)}</div></div>)}</fieldset><fieldset className="tasting-note-picker"><legend>Smaker jeg kjenner</legend>{[...new Set([...tastingNotes,...notes])].map(n=><button type="button" key={n} aria-pressed={notes.includes(n)} onClick={()=>onNotes(notes.includes(n)?notes.filter(v=>v!==n):[...notes,n])}>{n}</button>)}</fieldset></div>
}
