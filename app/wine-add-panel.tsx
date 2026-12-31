"use client";
import RegionalVintageBadge from "./regional-vintage-badge";
import {useState} from "react";
import VintageChoice from "./vintage-choice";
import WineHitPhoto from "./wine-hit-photo";
import {wineDisplayName} from "../lib/wine-location";
import type {WineMatch} from "./wine-data";
export default function WineAddPanel({match,year,onYear,onSave,onBack,enriching=false,canOut=false,reference}:{match:WineMatch;year:number;onYear:(year:number)=>void;onSave:(qty:number,destination:'in'|'out'|'wish')=>void;onBack:()=>void;enriching?:boolean;canOut?:boolean;reference?:string}){
 const [qty,setQty]=useState(1),[destination,setDestination]=useState<'in'|'out'|'wish'>('in');
 return <section className="wine-add-panel"><button className="text-link product-back" onClick={onBack}>‹ Tilbake til treff</button><div className="intake-summary"><WineHitPhoto match={match} reference={reference} onVisible={async()=>{}} requestKey={match.external.id}/><div><small>{match.producer||'Produsent ikke oppgitt'}</small><h2>{wineDisplayName(match)}</h2><p>{[match.region,match.country].filter(Boolean).join(' · ')}</p>{match.external.rating!==undefined&&<b className="intake-rating">★ {match.external.rating.toLocaleString('nb-NO',{maximumFractionDigits:2})}<small>{match.external.vintage?' · '+match.external.vintage:' · Generell rating'}</small></b>}</div></div>
 <RegionalVintageBadge wine={{...match,vintage:year}}/>
 <div className="intake-fields"><VintageChoice value={year} onChange={onYear}/>{destination!=='wish'&&<label>Antall flasker<div className="intake-counter"><button aria-label="Færre flasker" disabled={qty<=1} onClick={()=>setQty(n=>Math.max(1,n-1))}>−</button><output aria-live="polite">{qty}</output><button aria-label="Flere flasker" onClick={()=>setQty(n=>n+1)}>+</button></div></label>}</div>
 <div className="intake-destinations" role="group" aria-label="Plassering"><button aria-pressed={destination==='in'} onClick={()=>setDestination('in')}>Kjelleren</button><button aria-pressed={destination==='wish'} onClick={()=>setDestination('wish')}>Ønskeliste</button>{canOut&&<button aria-pressed={destination==='out'} onClick={()=>setDestination('out')}>Registrer ut</button>}</div>
 <small className="intake-enrichment" role="status">{enriching?'Henter vinopplysninger …':match.grapes?.length?match.grapes.join(', '):'Flere detaljer kan fylles inn senere.'}</small>
 <button className="button primary full intake-save" disabled={enriching} onClick={()=>onSave(qty,destination)}>{destination==='wish'?'Lagre ønske':destination==='out'?'Fortsett til smaksnotat':'Legg '+qty+(qty===1?' flaske':' flasker')+' i kjelleren'}</button>
 </section>
}
