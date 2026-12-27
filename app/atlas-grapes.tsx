"use client";
import {ChevronRight,Grape} from "lucide-react";
import {grapes} from "./data";
import {canonicalGrape} from "./knowledge-data";
export default function AtlasGrapes({names,onGrape}:{names:string[];onGrape:(name:string)=>void}){
 return <div className="atlas-grape-profiles">{names.map(name=>{const grape=grapes.find(g=>g.name===canonicalGrape(name));return <button className="atlas-grape-profile" key={name} onClick={()=>onGrape(canonicalGrape(name))}><Grape size={20}/><span><b>{name}</b>{grape&&<><small>{grape.notes.slice(0,3).join(' · ')}</small><p>{grape.desc}</p></>}<small className="text-link">Se drueprofil</small></span><ChevronRight size={18}/></button>})}</div>
}
