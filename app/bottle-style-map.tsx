"use client";
import {useState} from "react";
import {grapes} from "./data";
const points=[
 {name:'Cabernet Sauvignon',x:71,y:9,type:'Rød',grapes:['Cabernet Sauvignon']},
 {name:'Syrah',x:89,y:24,type:'Rød',grapes:['Syrah']},
 {name:'Zinfandel',x:12,y:9,type:'Rød',grapes:['Zinfandel']},
 {name:'Petite Sirah',x:46,y:19,type:'Rød',grapes:['Petite Sirah']},
 {name:'Cabernet Franc',x:66,y:31,type:'Rød',grapes:['Cabernet Franc']},
 {name:'Grenache',x:13,y:36,type:'Rød',grapes:['Grenache']},
 {name:'Malbec',x:31,y:28,type:'Rød',grapes:['Malbec']},
 {name:'Merlot',x:34,y:45,type:'Rød',grapes:['Merlot']},
 {name:'Sangiovese',x:84,y:44,type:'Rød',grapes:['Sangiovese']},
 {name:'Pinot Noir',x:67,y:57,type:'Rød',grapes:['Pinot Noir']},
 {name:'Viognier',x:13,y:53,type:'Hvit',grapes:['Viognier']},
 {name:'Chardonnay',x:37,y:64,type:'Hvit',grapes:['Chardonnay']},
 {name:'Riesling',x:13,y:74,type:'Hvit',grapes:['Riesling']},
 {name:'Sauvignon Blanc',x:86,y:76,type:'Hvit',grapes:['Sauvignon Blanc']},
 {name:'Pinot Gris',x:63,y:88,type:'Hvit',grapes:['Pinot Gris']},
 {name:'Champagne',x:86,y:63,type:'Musserende',grapes:['Chardonnay','Pinot Noir','Pinot Meunier']},
 {name:'Cava',x:39,y:85,type:'Musserende',grapes:['Macabeo','Xarel·lo','Parellada']},
 {name:'Prosecco',x:14,y:93,type:'Musserende',grapes:['Glera']},
];
function BottleGlyph({type}:{type:string}){return <svg viewBox="0 0 150 45" aria-hidden="true"><path d="M4 16H35Q42 16 50 8Q56 3 68 3H136Q146 3 146 13V32Q146 42 136 42H68Q56 42 50 36Q42 28 35 28H4Z" fill={type==='Rød'?'#30242c':type==='Hvit'?'#888349':'#3b6652'} stroke="currentColor" strokeWidth="1"/><path d="M53 10Q60 7 72 7H130" stroke="#fff" strokeOpacity=".23" fill="none" strokeWidth="3"/><rect x="2" y="14" width="13" height="16" rx="2" fill={type==='Rød'?'#98566b':'#c6ad6b'}/><rect x="70" y="7" width="59" height="31" rx="2" fill={type==='Rød'?'#f3e8dd':'#f4eed0'}/></svg>}
export default function BottleStyleMap({onGrape}:{onGrape:(name:string)=>void}){
 const [type,setType]=useState('Alle'),[selected,setSelected]=useState(points[0]);
 const shown=points.filter(p=>type==='Alle'||p.type===type);
 return <section className="bottle-style-map"><div className="guide-heading"><h2>Finn din vinstil</h2><p>Velg en flaske for å utforske druer og typisk karakter.</p></div><div className="guide-type-filter" role="group" aria-label="Vintype i stilkart">{['Alle','Rød','Hvit','Musserende'].map(t=><button key={t} aria-pressed={type===t} className={type===t?'active':''} onClick={()=>setType(t)}>{t}</button>)}</div><div className="bottle-map-layout"><div className="bottle-map" role="group" aria-label="Veiledende stilkart: fruktig til jordlig, lett til kraftig"><span className="map-axis top">Kraftig</span><span className="map-axis bottom">Lett</span><span className="map-axis left">Fruktig</span><span className="map-axis right">Jordlig / urtepreget</span><div className="bottle-map-plot">{shown.map(p=><button key={p.name} className={'style-bottle '+(selected.name===p.name?'selected':'')} style={{left:p.x+'%',top:p.y+'%'}} aria-label={p.name+', '+p.type+'. Vis stil og druer'} aria-pressed={selected.name===p.name} onClick={()=>setSelected(p)}><BottleGlyph type={p.type}/><span>{p.name}</span></button>)}</div></div><div className="guide-card bottle-map-inspector" aria-live="polite"><small>{selected.type==='Musserende'?'Vinstil / opprinnelse':'Drue'} · {selected.type}</small><h3>{selected.name}</h3>{selected.grapes.map(n=>{const g=grapes.find(g=>g.name===n);return <div key={n}><button className="text-link" onClick={()=>onGrape(n)}>{n} →</button>{g&&<><p>{g.desc}</p><div className="notechips">{g.notes.map(note=><span key={note}>{note}</span>)}</div></>}</div>})}</div></div><p className="disclaimer">Forenklet læringskart med omtrentlige plasseringer for vanlige stiler. Druer, appellasjoner og musserende stiler er merket hver for seg. Klima, produsent, sødme og lagring kan flytte uttrykket betydelig; plasseringene er ikke målte verdier eller kvalitetsrangering.</p></section>
}
