"use client";
import {validVintage} from "./wine-data";
export default function VintageChoice({value,onChange,disabled=false,label="Årgang"}:{value:number;onChange:(year:number)=>void;disabled?:boolean;label?:string}){
 const year=new Date().getFullYear();
 return <label className="vintage-choice"><span>{label}</span><select aria-label={label} value={validVintage(value)||0} disabled={disabled} onChange={e=>onChange(Number(e.target.value))}><option value={0}>Ukjent / uten årgang (NV)</option>{Array.from({length:year-1899},(_,i)=>year-i).map(n=><option value={n} key={n}>{n}</option>)}</select></label>
}
