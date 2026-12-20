"use client";
import {useEffect,useState} from "react";
import {ChartBar,ChartColumn,LayoutGrid,Table2,ChevronRight,Wine as WineIcon,Medal} from "lucide-react";
import {vintageCharts,vintageSource,regions,type Wine,type Entry} from "./data";
type Props={chartIndex:number;setChartIndex:(v:number)=>void;chosenYear:number;setChosenYear:(v:number)=>void;entries:{w:Wine;e:Entry}[];onWine:(w:Wine)=>void};
const grades=[
 {className:"excellent",name:"Eksepsjonell",range:"98–100"},
 {className:"great",name:"Utmerket",range:"95–97"},
 {className:"good",name:"Meget god",range:"90–94"},
 {className:"average",name:"God",range:"85–89"},
 {className:"weak",name:"Krevende",range:"Under 85"},
 {className:"unknown",name:"Ukjent",range:"Ingen poeng"},
];
type VintageView="grid"|"rank"|"columns"|"matrix";
const views: {id:VintageView;title:string;icon:typeof ChartBar}[]=[{id:"grid",title:"Rutenett",icon:LayoutGrid},{id:"rank",title:"Rangering",icon:ChartBar},{id:"columns",title:"Diagram",icon:ChartColumn},{id:"matrix",title:"Matrise",icon:Table2}];
const grade=(n:number|null)=>n===null?grades[5]:n>=98?grades[0]:n>=95?grades[1]:n>=90?grades[2]:n>=85?grades[3]:grades[4];
const palette:Record<string,string>={excellent:"#235f51",great:"#4c9c84",good:"#5f84ab",average:"#d7aa55",weak:"#b26f7c",unknown:"#d9d9d7"};
function matchesStyle(w:Wine,chart:typeof vintageCharts[number]){
 if(w.region!==chart.region)return false;
 const a=w.appellation.toLowerCase(),name=(w.name+" "+w.appellation).toLowerCase();
 if(chart.region==="Bordeaux"){
  if(w.type!=="Rød")return false;
  return chart.label.includes("Pomerol")?/pomerol|saint-émilion|saint-emilion/.test(name):/médoc|medoc|moulis|pauillac|margaux|saint-estèphe|saint-estephe|saint-julien|listrac/.test(name);
 }
 if(chart.region==="Bourgogne"){
   const white=chart.label.includes("Hvit");
   return white?w.type==="Hvit"&&/beaune|chassagne|puligny|meursault|saint-aubin|corton|santenay|auxey|saint-romain|monthélie|monthelie/.test(name):w.type==="Rød"&&/nuits|gevrey|chambolle|morey|vosne|v[o]ugeot|fixin|marsannay|flagey|échezeaux/.test(name);
 }
 if(chart.region==="Piemonte")return w.type==="Rød"&&a.includes(chart.label.toLowerCase());
 if(chart.region==="Toscana")return w.type==="Rød"&&/brunello di montalcino/.test(name);
 if(chart.region==="Rhône")return w.type==="Rød"&&/côte-rôtie|cote-rotie|hermitage|cornas|saint-joseph|crozes/.test(name);
 if(chart.region==="Rioja")return w.type==="Rød";
 if(chart.region==="Mosel")return w.type==="Hvit";
 if(chart.region==="Champagne")return w.type==="Musserende";
 return true;
}
type MatrixGroup={country:string;rows:{c:typeof vintageCharts[number];index:number}[]};
function MatrixCountry({group,visibleYears,chartIndex,chosenYear,counts,onChoose}:{group:MatrixGroup;visibleYears:number[];chartIndex:number;chosenYear:number;counts:Record<number,number>[];onChoose:(index:number,year:number)=>void}){
 return <><tr className="matrix-country-row"><th scope="row" className="matrix-label">{regions.find(r=>r.country===group.country)?.flag} {group.country}</th>{visibleYears.map(y=><td key={y} aria-hidden="true"/>)}</tr>{group.rows.map(({c,index})=><tr key={index} className={chartIndex===index?"matrix-active-row":""}><th className="matrix-label matrix-region" scope="row"><strong>{c.region}</strong>{c.label!==c.region&&<span>{c.label}</span>}</th>{visibleYears.map(year=>{const score=c.ratings.find(r=>r.year===year)?.score??null,count=counts[index][year]||0,g=grade(score),active=index===chartIndex&&year===chosenYear;return <td className={year===chosenYear?"matrix-active-column":""} key={year}><button className={"matrix-cell "+g.className+(active?" matrix-cell-active":"")} aria-pressed={active} aria-label={`${c.region}, ${c.label}, ${year}: ${score===null?"ingen vurdering":score+" poeng"}${count?`, ${count} flasker i kjelleren`:""}`} title={`${c.region} · ${c.label} · ${year} · ${score??"Ukjent"}${count?` · ${count} flasker`:""}`} onClick={()=>onChoose(index,year)}>{score??"–"}{count>0&&<i className="cellar-marker" title={`${count} flasker i kjelleren`}/>}</button></td>})}</tr>)}</>;
}
export default function VintageGuide({chartIndex,setChartIndex,chosenYear,setChosenYear,entries,onWine}:Props){
 const [view,setView]=useState<VintageView>("grid");
 const [columnZoom,setColumnZoom]=useState(true);
 const [matrixYears,setMatrixYears]=useState<10|20>(20);
 useEffect(()=>{try{const saved=localStorage.getItem("cave-vintage-view");if(views.some(v=>v.id===saved))setView(saved as VintageView)}catch{}},[]);
 const selectView=(v:VintageView)=>{setView(v);try{localStorage.setItem("cave-vintage-view",v)}catch{}};
 const chart=vintageCharts[chartIndex],ratings=chart.ratings;
 const score=ratings.find(r=>r.year===chosenYear)?.score??null;
 const ranked=[...ratings].filter((r):r is {year:number;score:number}=>r.score!==null).sort((a,b)=>b.score-a.score||b.year-a.year);
 const unknowns=ratings.filter(r=>r.score===null);
 const rankFor=(n:number)=>1+ranked.filter(r=>r.score>n).length;
 const matched=entries.filter(({w})=>matchesStyle(w,chart));
 const bottleCount=(year:number)=>matched.filter(({w})=>w.vintage===year).reduce((n,{e})=>n+e.qty,0);
 const bestScore=ranked[0]?.score;
 const chartMin=Math.min(80,Math.floor(Math.min(...ranked.map(r=>r.score))/5)*5);
 const axis=Array.from({length:(100-chartMin)/5+1},(_,i)=>chartMin+i*5);
 const chronological=[...ratings].sort((a,b)=>a.year-b.year);
 const colMin=columnZoom?chartMin:0;
 const colAxis=columnZoom?axis:[0,25,50,75,100];
 const matrixAllYears=Array.from(new Set(vintageCharts.flatMap(c=>c.ratings.map(r=>r.year)))).sort((a,b)=>b-a);
 const visibleYears=matrixAllYears.slice(0,matrixYears);
 const matrixGroups=Array.from(new Set(vintageCharts.map(c=>regions.find(r=>r.name===c.region)?.country||"Andre"))).map(country=>({country,rows:vintageCharts.map((c,index)=>({c,index})).filter(({c})=>(regions.find(r=>r.name===c.region)?.country||"Andre")===country)}));
 const matrixCounts=vintageCharts.map(c=>{const counts:Record<number,number>={};entries.filter(({w})=>matchesStyle(w,c)).forEach(({w,e})=>{counts[w.vintage]=(counts[w.vintage]||0)+e.qty});return counts});
 const changeChart=(index:number,year?:number)=>{setChartIndex(index);if(year!==undefined)setChosenYear(year);else if(!vintageCharts[index].ratings.some(r=>r.year===chosenYear))setChosenYear(vintageCharts[index].ratings[0].year);};
 return <div className="vintage-enhanced">
  <div className="page-heading"><div className="eyebrow">ÅRGANGSGUIDE</div><h1>Årganger</h1><p>Sammenlign vinår etter region og stil.</p></div>
  <div className="vintage-panel"><div className="vintage-controls"><label>Region og appellasjon / stil<select value={chartIndex} onChange={e=>changeChart(Number(e.target.value))}>{vintageCharts.map((c,i)=><option value={i} key={i}>{c.region} — {c.label}</option>)}</select></label><div className="vintage-switch" role="group" aria-label="Velg årgangsvisning">{views.map(({id,title,icon:Icon})=><button key={id} className={view===id?"active":""} onClick={()=>selectView(id)} aria-pressed={view===id}><Icon size={17}/> {title}</button>)}</div></div>
  <div className="vintage-title"><div><h2>{chart.region}</h2><p>{chart.label}</p></div><span className="gold-label">{chronological[0].year}–{chronological.at(-1)?.year}</span></div>
  <div className="vintage-summary"><div className="vintage-best"><Medal size={23}/><div><span>Høyest vurderte år</span><b>{ranked.filter(r=>r.score===bestScore).map(r=>r.year).join(" · ")||"–"}</b></div><strong>{bestScore??"–"}<small> / 100</small></strong></div><div className="vintage-current"><div><span>Valgt årgang</span><b>{chosenYear}{score!==null&&<span className={"vintage-grade "+grade(score).className}>{grade(score).name}</span>}</b></div><strong>{score??"–"}</strong></div></div>
  <div className="legend enhanced-legend">{grades.map(g=><span key={g.className} title={g.range}><i className={g.className}/>{g.name} <small>{g.range==="Ingen poeng"?"":g.range}</small></span>)}</div>
  {view==="grid"?<div className="vintage-grid">{ratings.map(r=><button key={r.year} aria-label={r.year+", "+(r.score===null?"Ingen vurdering":r.score+" poeng")+(bottleCount(r.year)?", "+bottleCount(r.year)+" flasker i kjelleren":"")} aria-pressed={r.year===chosenYear} className={"year-card "+grade(r.score).className+(r.year===chosenYear?" selected-year":"")} onClick={()=>setChosenYear(r.year)}><span>{r.year}</span><strong>{r.score??"–"}</strong>{bottleCount(r.year)>0&&<i title="Årgang i kjelleren"/>}<small>{grade(r.score).name}</small></button>)}</div>:view==="rank"?<div className="rank-view"><div className="rank-head"><span>Nr.</span><span>År</span><div className="rank-axis">{axis.map(n=><i key={n} style={{left:(n-chartMin)/(100-chartMin)*100+"%"}}>{n}</i>)}</div><span>Poeng</span></div>
   {ranked.map(r=><button key={r.year} className={"rank-row "+(chosenYear===r.year?"rank-selected":"")} aria-pressed={chosenYear===r.year} aria-label={r.year+", rangering "+rankFor(r.score)+", "+r.score+" poeng"} onClick={()=>setChosenYear(r.year)}><span className="rank-number">{rankFor(r.score)}</span><span className="rank-year">{r.year}{bottleCount(r.year)>0&&<span title="I kjelleren" className="rank-cellar-icon"><WineIcon size={14}/></span>}</span><span className="rank-track">{axis.slice(1,-1).map(n=><i key={n} style={{left:(n-chartMin)/(100-chartMin)*100+"%"}}/>)}<span className="rank-bar" style={{background:palette[grade(r.score).className],width:Math.max(1,(r.score-chartMin)/(100-chartMin)*100)+"%"}}/></span><strong>{r.score}</strong></button>)}
   {!!unknowns.length&&<div className="rank-unknown"><small>Ingen vurdering:</small>{unknowns.map(r=><button key={r.year} onClick={()=>setChosenYear(r.year)} className={chosenYear===r.year?"active":""}>{r.year}</button>)}</div>}<small className="rank-scale-note">Skala {chartMin}–100 poeng · Like poeng deler plassering.</small></div>:view==="columns"?<section className="vintage-visual column-view" aria-label="Årgangspoeng som stolpediagram">
   <div className="visual-top"><div><h3>Årgang for årgang</h3><p>Velg en stolpe for å se årgang og flasker.</p></div><div className="visual-toggle" role="group" aria-label="Y-akse"><button aria-pressed={columnZoom} className={columnZoom?"active":""} onClick={()=>setColumnZoom(true)}>{chartMin}–100</button><button aria-pressed={!columnZoom} className={!columnZoom?"active":""} onClick={()=>setColumnZoom(false)}>0–100</button></div></div>
   <div className="column-scroll" tabIndex={0} aria-label="Stolpediagram, rull sidelengs for flere år"><div className="column-inner"><div className="column-axis" aria-hidden="true"><span>Poeng</span>{colAxis.map(n=><span className="column-tick" key={n} style={{bottom:(n-colMin)/(100-colMin)*100+"%"}}>{n}</span>)}</div><div className="column-chart-body"><div className="column-plot"><div className="column-grid-lines" aria-hidden="true">{colAxis.map(n=><i key={n} style={{bottom:(n-colMin)/(100-colMin)*100+"%"}}/>)}</div><div className="column-bars">{chronological.map(r=>{const count=bottleCount(r.year);return <button key={r.year} onClick={()=>setChosenYear(r.year)} aria-pressed={chosenYear===r.year} aria-label={`${r.year}, ${r.score===null?"ingen vurdering":r.score+" poeng"}${count?`, ${count} flasker i kjelleren`:""}`} className={"column-item "+(chosenYear===r.year?"selected":"")} title={`${r.year}: ${r.score??"Ukjent"}`}><div className="column-track"><div className="column-fill" style={{height:r.score===null?"0%":Math.max(.8,(r.score-colMin)/(100-colMin)*100)+"%",background:palette[grade(r.score).className]}}><b className="column-score">{r.score??"–"}</b></div></div><span className="column-year">{r.year}{count>0&&<i className="cellar-marker" title={`${count} flasker i kjelleren`}/>}</span></button>})}</div></div></div></div></div>
   <div className="visual-foot"><span><i className="cellar-marker"/> Årgang i kjelleren</span><span>Y-akse: {colMin}–100 poeng · X-akse: Årgang</span></div>
  </section>:<section className="vintage-visual matrix-view" aria-label="Sammenlign årganger på tvers av regioner">
   <div className="visual-top"><div><h3>Årgangsmatrise</h3><p>Sammenlign {vintageCharts.length} regioner og stiler · Trykk på et felt for detaljer.</p></div><div className="visual-toggle" role="group" aria-label="Antall år"><button aria-pressed={matrixYears===10} className={matrixYears===10?"active":""} onClick={()=>{setMatrixYears(10);if(!matrixAllYears.slice(0,10).includes(chosenYear))setChosenYear(matrixAllYears[0])}}>10 år</button><button aria-pressed={matrixYears===20} className={matrixYears===20?"active":""} onClick={()=>setMatrixYears(20)}>20 år</button></div></div>
   <div className="matrix-scroll" tabIndex={0} aria-label="Årgangsmatrise, rull sidelengs for flere år"><table className={"vintage-matrix "+(matrixYears===10?"matrix-compact":"")}><thead><tr><th scope="col" className="matrix-label">Region / stil</th>{visibleYears.map(year=><th scope="col" key={year} className={year===chosenYear?"matrix-year-active":""}>{year}</th>)}</tr></thead><tbody>{matrixGroups.map(group=><MatrixCountry key={group.country} group={group} visibleYears={visibleYears} chartIndex={chartIndex} chosenYear={chosenYear} counts={matrixCounts} onChoose={changeChart}/>)}</tbody></table></div>
   <div className="visual-foot"><span><i className="cellar-marker"/> Årgang i kjelleren</span><span>Poeng fra eksisterende årgangsguide. – = ikke vurdert.</span></div>
  </section>}
  <div className="selected-vintage"><div><span className="eyebrow">VALGT ÅRGANG</span><h2>{chosenYear} <span className={"vintage-grade "+grade(score).className}>{grade(score).name}</span></h2><p>{score!==null?score+" av 100 poeng · plassering "+rankFor(score)+" av "+ranked.length+".":"Ingen vurdering tilgjengelig."}</p></div><div><h3>Flasker i denne stilen og årgangen</h3>{matched.filter(({w})=>w.vintage===chosenYear).map(({e,w})=><button key={w.id} onClick={()=>onWine(w)} className="inline-wine">{w.name} · {e.qty} stk <ChevronRight size={15}/></button>)}{!bottleCount(chosenYear)&&<p>Ingen registrert i kjelleren.</p>}</div></div><p className="disclaimer">Kilde: <a href={vintageSource} target="_blank" rel="noreferrer">Wine Enthusiast Vintage Chart 2026</a>. Regionale vurderinger er ikke en garanti for kvaliteten til en bestemt flaske. Markering i kjelleren bygger på registrert årgang og appellasjon / stil.</p></div>
 </div>
}
