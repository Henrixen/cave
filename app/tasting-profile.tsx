"use client";
export const tasteAxes=["Fylde","Syre","Sødme","Tannin"];
export const tasteLabels=["Ukjent","Lav","Lett","Middels","Høy","Svært høy"];
export const tastingNotes=["Sitrus","Eple","Smør","Nøtter","Røde bær","Mørke bær","Kirsebær","Krydder","Eik","Vanilje","Mineralsk","Blomster"];
export function TasteChart({profile,label="Smaksprofil"}:{profile:number[];label?:string}){
 const p=tasteAxes.map((_,i)=>Math.round(Math.max(0,Math.min(5,profile[i]||0))));
 return <div className="taste-chart" aria-label={label}><svg viewBox="0 0 360 100" role="img" aria-label={tasteAxes.map((a,i)=>a+": "+tasteLabels[p[i]]).join(", ")}>
 {[1,2,3,4,5].map(n=><line key={n} x1="30" y1={92-n*16} x2="330" y2={92-n*16} className="taste-grid"/>)}
 {p.slice(1).map((value,i)=>value&&p[i]?<line key={i} x1={30+i*100} y1={92-p[i]*16} x2={130+i*100} y2={92-value*16} className="taste-line"/>:null)}
 {p.map((v,i)=>v?<circle key={i} cx={30+i*100} cy={92-v*16} r="5" className="taste-point"/>:null)}</svg><div className="taste-chart-labels">{tasteAxes.map((a,i)=><span key={a}>{a}<b>{tasteLabels[p[i]]}</b></span>)}</div></div>
}
export function TastePicker({profile,onChange,notes,onNotes}:{profile:number[];onChange:(p:number[])=>void;notes:string[];onNotes:(n:string[])=>void}){
 return <div className="taste-picker"><fieldset><legend>Min smaksprofil</legend>{tasteAxes.map((axis,i)=><div className="taste-axis" key={axis}><span>{axis}</span><div role="group" aria-label={axis}>{[1,2,3,4,5].map(n=><button key={n} type="button" aria-label={axis+": "+tasteLabels[n]} aria-pressed={profile[i]===n} onClick={()=>onChange(tasteAxes.map((_,j)=>j===i?(profile[i]===n?0:n):profile[j]||0))}>{n}</button>)}</div></div>)}</fieldset><fieldset className="tasting-note-picker"><legend>Smaker jeg kjenner</legend>{[...new Set([...tastingNotes,...notes])].map(n=><button type="button" key={n} aria-pressed={notes.includes(n)} onClick={()=>onNotes(notes.includes(n)?notes.filter(v=>v!==n):[...notes,n])}>{n}</button>)}</fieldset></div>
}
