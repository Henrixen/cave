"use client";
import {useState,type ReactNode} from "react";
import {X,Check} from "lucide-react";
import VintageChoice from "./vintage-choice";
import type {Wine} from "./data";
export default function QuickWineForm({wine,qty,setQty,wish,bottle,close,save}:{wine:Wine;qty:number;setQty:(n:number)=>void;wish:boolean;bottle:ReactNode;close:()=>void;save:(w:Wine)=>void}){
 const [name,setName]=useState(wine.name),[year,setYear]=useState(wine.vintage);
 return <div className="overlay center" onClick={close}><section className="dialog quick-wine-form" onClick={e=>e.stopPropagation()}><header className="modal-header"><h2>{wish?"Legg til ønske":"Legg til vin"}</h2><button className="iconbutton" aria-label="Lukk" onClick={close}><X/></button></header><div className="quick-wine-summary">{bottle}<span><small>Produsent / vingård</small><b>{wine.producer||"Ikke oppgitt"}</b></span></div><form onSubmit={e=>{e.preventDefault();save({...wine,name:name.trim(),vintage:year,producer:wine.producer.trim()||"Ukjent produsent"})}}><label>Vin / cuvée<input required aria-label="Vin / cuvée" value={name} onChange={e=>setName(e.target.value)} placeholder="Vinnavn"/></label><div className="quick-wine-fields"><VintageChoice value={year} onChange={setYear}/>{!wish&&<label>Antall flasker<input aria-label="Antall flasker" type="number" min="1" value={qty} onChange={e=>setQty(Number(e.target.value))}/></label>}</div><button className="button primary full" disabled={!name.trim()||!wish&&(!Number.isInteger(qty)||qty<1)}><Check size={18}/>{wish?"Lagre i ønsker":"Legg til i kjelleren"}</button></form></section></div>
}
