"use client";
export const tasteAxes=["Fylde","Syre","Sødme","Tannin"];
export const tasteLabels=["Ukjent","Lav","Lett","Middels","Høy","Svært høy"];
export const tastingNotes=["Sitrus","Eple","Smør","Nøtter","Røde bær","Mørke bær","Kirsebær","Krydder","Eik","Vanilje","Mineralsk","Blomster"];
export function tasteSectorPath(index:number,value:number){
 const radius=16+Math.max(0,Math.min(5,value))*14,angle=(index*90-90)*Math.PI/180,end=angle+Math.PI/2;
 return `M 110 110 L ${110+radius*Math.cos(angle)} ${110+radius*Math.sin(angle)} A ${radius} ${radius} 0 0 1 ${110+radius*Math.cos(end)} ${110+radius*Math.sin(end)} Z`;
}
export function TasteChart({profile,label="Smaksprofil"}:{profile:number[];label?:string}){
 const p=tasteAxes.map((_,i)=>Math.round(Math.max(0,Math.min(5,profile[i]||0))));
 return <div className="taste-chart taste-rose" aria-label={label}><svg viewBox="0 0 220 220" role="img" aria-label={tasteAxes.map((a,i)=>a+": "+tasteLabels[p[i]]).join(", ")}>
 {[1,2,3,4,5].map(n=><circle key={n} cx="110" cy="110" r={16+n*14} className="taste-grid" fill="none"/>)}
 {p.map((v,i)=>v?<path key={i} d={tasteSectorPath(i,v)} className={"taste-sector taste-sector-"+i}><title>{tasteAxes[i]+": "+tasteLabels[v]}</title></path>:null)}
 <line x1="110" y1="20" x2="110" y2="200" className="taste-grid"/><line x1="20" y1="110" x2="200" y2="110" className="taste-grid"/><circle cx="110" cy="110" r="6" className="taste-center"/>
 </svg><div className="taste-chart-labels">{tasteAxes.map((a,i)=><span key={a} className={"taste-legend-"+i}>{a}<b>{tasteLabels[p[i]]}</b></span>)}</div></div>
}
export function TastePicker({profile,onChange,notes,onNotes}:{profile:number[];onChange:(p:number[])=>void;notes:string[];onNotes:(n:string[])=>void}){
 return <div className="taste-picker"><fieldset><legend>Min smaksprofil</legend>{tasteAxes.map((axis,i)=><div className="taste-axis" key={axis}><span>{axis}</span><div role="group" aria-label={axis}>{[1,2,3,4,5].map(n=><button key={n} type="button" aria-label={axis+": "+tasteLabels[n]} aria-pressed={profile[i]===n} onClick={()=>onChange(tasteAxes.map((_,j)=>j===i?(profile[i]===n?0:n):profile[j]||0))}>{n}</button>)}</div></div>)}</fieldset><fieldset className="tasting-note-picker"><legend>Smaker jeg kjenner</legend>{[...new Set([...tastingNotes,...notes])].map(n=><button type="button" key={n} aria-pressed={notes.includes(n)} onClick={()=>onNotes(notes.includes(n)?notes.filter(v=>v!==n):[...notes,n])}>{n}</button>)}</fieldset></div>
}
