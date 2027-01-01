"use client";
import {useEffect,useState} from "react";
import {Search,ChevronRight} from "lucide-react";
import type {Wine,Entry} from "./data";
import type {WineMatch} from "./wine-data";
import {searchableWine,searchVintage} from "../lib/wine-search";
import WineRefinements,{emptyWineFilters,refineWine} from "./wine-refinements";
import {ExternalSearch} from "./external-wine-search";
export default function WineSearchPage({searchSeed,active,wines,inventory,onOpen,onImport,renderBottle,onWishImport,onOut,canOut,onImages,onCommit}:{searchSeed?:{query:string;id:number};onCommit?:(match:WineMatch,qty:number,destination:"in"|"out"|"wish")=>void;onImages?:(matches:WineMatch[])=>void;active:boolean;wines:Wine[];inventory:Entry[];onOpen:(wine:Wine)=>void;onImport:(match:WineMatch)=>void;renderBottle:(wine:Wine)=>React.ReactNode;onWishImport?:(wine:WineMatch)=>void;onOut?:(wine:WineMatch)=>void;canOut?:(wine:WineMatch)=>boolean}){
 const [tab,setTab]=useState<"cave"|"web">("cave"),[query,setQuery]=useState(""),[submitted,setSubmitted]=useState(""),[request,setRequest]=useState(0),[profile,setProfile]=useState(false);
 const [facets,setFacets]=useState({...emptyWineFilters});
 useEffect(()=>{if(!searchSeed)return;setTab("web");setQuery(searchSeed.query);setSubmitted(searchSeed.query);setProfile(false);setRequest(n=>n+1)},[searchSeed]);
 const year=searchVintage(query);
 const matches=wines.filter(w=>refineWine(w,facets)&&(!year||w.vintage===year)&&searchableWine({...w,external:w.external||{provider:"wineapi",id:w.id,at:""}},query));
 return <section data-page-surface className="wine-search-page refined-search" hidden={!active} inert={!active} aria-label="Søk etter vin">
 <div hidden={profile} inert={profile}><div className="page-heading"><h1>Søk</h1></div>
 <div className="search-scope" role="tablist" aria-label="Hvor vil du søke?"><button id="cave-search-tab" role="tab" aria-selected={tab==="cave"} aria-controls="cave-search-results" onClick={()=>setTab("cave")}>Cave</button><button id="web-search-tab" role="tab" aria-selected={tab==="web"} aria-controls="web-search-results" onClick={()=>setTab("web")}>Web</button></div>
 <form className="unified-search" onSubmit={e=>{e.preventDefault();if(tab==="web"&&query.trim().length>=2){setSubmitted(query.trim());setRequest(n=>n+1)}}}><Search size={20}/><input aria-label={tab==="cave"?"Søk i Cave":"Søk på web"} value={query} placeholder="Vin, produsent og årgang" maxLength={120} onChange={e=>setQuery(e.target.value)}/>{tab==="web"&&<button className="button primary" disabled={query.trim().length<2}>Søk</button>}</form></div>
 <div id="cave-search-results" role="tabpanel" aria-labelledby="cave-search-tab" hidden={tab!=="cave"||profile} inert={tab!=="cave"||profile}>
 <WineRefinements wines={wines} value={facets} onChange={setFacets}/>
 {!matches.length?<p className="search-empty">{wines.length?"Ingen treff i Cave.":"Ingen registrerte viner ennå."}</p>:<div className="cave-search-list">{matches.map(w=><button className="cave-search-hit" key={w.id} onClick={()=>onOpen(w)}><div className="cave-search-photo">{renderBottle(w)}</div><span><b>{w.name}{w.vintage&&!w.name.includes(String(w.vintage))?" "+w.vintage:""}</b><small>{w.producer}</small><small>{[w.region,w.country].filter(Boolean).join(" · ")}</small></span><span className="cave-search-qty">{inventory.find(e=>e.id===w.id)?.qty||0} stk<ChevronRight size={17}/></span></button>)}</div>}
 </div>
 <div id="web-search-results" role="tabpanel" aria-labelledby="web-search-tab" hidden={tab!=="web"} inert={tab!=="web"}>{request>0&&<ExternalSearch onCommit={onCommit} onImages={onImages} hideInput query={submitted} onQuery={setQuery} autoSearch={request} onStageChange={setProfile} onImport={onImport} actions={onWishImport?[{label:"+ Inn",onSelect:onImport},{label:"− Ut",onSelect:m=>onOut?.(m),disabled:m=>!canOut?.(m)},{label:"♡ Ønsker",onSelect:onWishImport}]:undefined}/>}</div>
 </section>
}
