"use client";
import {useEffect,useRef,useState} from "react";
import {RefreshCw} from "lucide-react";
import {vinmonopoletProfile} from "../lib/vinmonopolet-enrichment";
import type {Wine} from "./data";
import type {WineMatch} from "./wine-data";
export default function VinmonopoletInfo({wine,owner,onData}:{wine:Wine;owner:string;onData:(match:WineMatch)=>void}){
 const [busy,setBusy]=useState(false),[message,setMessage]=useState(''),token=useRef(0),apply=useRef(onData);apply.current=onData;
 async function refresh(force=false){const id=++token.current;setBusy(true);setMessage('');
  try{const match=await vinmonopoletProfile(wine,owner,force);if(id!==token.current)return;if(match){apply.current(match);setMessage('Vinopplysninger hentet fra Vinmonopolet.')}else setMessage('Fant ikke ett entydig treff for denne vinen og årgangen.')}
  catch(e:any){if(id===token.current)setMessage(e.message||'Kunne ikke hente vinopplysninger.')}
  finally{if(id===token.current)setBusy(false)}
 }
 useEffect(()=>{const age=Date.now()-Date.parse(wine.vinmonopolet?.at||"");if(owner&&(!wine.retailPrice||!(age>=0&&age<300000)))void refresh();return()=>{token.current++}},[wine.id,wine.vintage,owner]);
 return <section className="vinmonopolet-info"><div><b>Vinmonopolet</b>{wine.vinmonopolet?.at&&<small>Oppdatert {new Date(wine.vinmonopolet.at).toLocaleDateString('nb-NO')}</small>}</div>{wine.retailPrice&&<div className="vmp-retail-price"><strong>{wine.retailPrice.amount.toLocaleString('nb-NO',{minimumFractionDigits:2,maximumFractionDigits:2})} kr</strong><span>Vinmonopolet · {wine.retailPrice.vintage||'årgang ikke oppgitt'} · hentet {new Date(wine.retailPrice.at).toLocaleDateString('nb-NO')}</span>{wine.retailPrice.vintage&&wine.retailPrice.vintage!==wine.vintage&&<small>Butikkproduktets årgang avviker fra din {wine.vintage}. Dette er ikke din innkjøpspris.</small>}<a href={wine.retailPrice.url} target="_blank" rel="noreferrer">Se produkt og pris ↗</a></div>}<p role="status">{busy?'Henter vinopplysninger …':message||'Opprinnelse, druer, smaksbeskrivelse og matforslag når de er tilgjengelige.'}</p>
 {wine.vinmonopolet?.scope==='different'&&<p className="vmp-vintage-note">Produktet gjelder {wine.vinmonopolet.vintage}. Årgangen din er beholdt; årgangsspesifikke smaksdata er ikke overført.</p>}
 <button className="text-link" disabled={busy} onClick={()=>void refresh(true)}><RefreshCw size={14}/> Oppdater vininfo</button>{wine.vinmonopolet?.id&&<a href={'https://www.vinmonopolet.no/p/'+wine.vinmonopolet.id} target="_blank" rel="noreferrer">Åpne produktet</a>}
 </section>
}
