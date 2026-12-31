"use client";
import ItalyWineGuide from "./italy-wine-guide";
import BottleStyleMap from "./bottle-style-map";
import {useMemo,useState} from "react";
import { BookOpen, Clock, Grape, Search, SlidersHorizontal, Wine as WineIcon, Sparkles, ChevronRight, CircleHelp, Flower2, ChartBar, LayoutGrid, X, Check,Globe } from "lucide-react";
import {grapes,type Wine} from "./data";
import {aging,aromaFamilies,aromaMatch,bodyGroups,canonicalGrape,styles,sweetness,sameAroma,type Style,type AromaFamily} from "./knowledge-data";

export const guideTabs=["Aromahjul","Lagring","Fylde","Sødme","Vinstiler","Stilkart","Italia"] as const;
export const guideIcons={Aromahjul:Flower2,Lagring:Clock,Fylde:ChartBar,Sødme:SlidersHorizontal,Vinstiler:WineIcon,Stilkart:ChartBar,Italia:Globe};
const styleTypes=["Rød","Hvit","Rosé","Musserende","Dessert"];
const filterTypes=["Alle",...styleTypes];
const typeLabels:Record<string,string>={Rød:"Rødvin",Hvit:"Hvitvin",Rosé:"Rosé",Musserende:"Musserende",Dessert:"Dessert / sterkvin",Alle:"Alle"};
const typeColors:Record<string,string>={Rød:"#843c4e",Hvit:"#bb9d47",Rosé:"#c66b83",Musserende:"#a28e5c",Dessert:"#77466f"};
const lower=(s:string)=>s.toLocaleLowerCase("nb-NO");
const familyFor=(term:string)=>aromaFamilies.findIndex(f=>f.terms.some(t=>sameAroma(t,term))||sameAroma(f.name,term));
type Props={tab:string;setTab:(tab:string)=>void;wines:Wine[];onWine:(wine:Wine)=>void;onGrape:(grape:string)=>void;cellarIds:string[];onRegion?:(name:string)=>void};

function GuideFilter({value,onChange,all=true}:{value:string;onChange:(value:string)=>void;all?:boolean}){
 return <div className="guide-type-filter" role="group" aria-label="Vintype">{(all?filterTypes:styleTypes).map(t=><button key={t} className={value===t?"active":""} aria-pressed={value===t} onClick={()=>onChange(t)}>{t!=="Alle"&&<i style={{background:typeColors[t]}}/>}{typeLabels[t]}</button>)}</div>
}
const point=(r:number,angle:number)=>{let a=(angle-90)*Math.PI/180;return [220+r*Math.cos(a),220+r*Math.sin(a)]};
function arc(inner:number,outer:number,from:number,to:number){
 let [x1,y1]=point(outer,from),[x2,y2]=point(outer,to),[x3,y3]=point(inner,to),[x4,y4]=point(inner,from);
 return `M ${x1} ${y1} A ${outer} ${outer} 0 ${to-from>180?1:0} 1 ${x2} ${y2} L ${x3} ${y3} A ${inner} ${inner} 0 ${to-from>180?1:0} 0 ${x4} ${y4} Z`;
}
function lightText(color:string){let n=parseInt(color.slice(1),16),r=n>>16,g=(n>>8)&255,b=n&255;return r*.299+g*.587+b*.114>155?"#332a26":"white"}
function AromaWheel({family,term,onSelect}:{family:number;term:string|null;onSelect:(f:number,t?:string|null)=>void}){
 const step=360/aromaFamilies.length;
 const activate=(e:React.KeyboardEvent<SVGPathElement>,i:number,t?:string)=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();onSelect(i,t)}};
 return <svg className="aroma-wheel" viewBox="0 0 440 440" role="group" aria-label="Interaktivt aromahjul. Velg en aromafamilie eller en enkel aroma.">
  {aromaFamilies.map((f,i)=>{let start=i*step,mid=start+step/2;let [x,y]=point(123,mid);return <g key={f.name}>
   {f.terms.map((t,j)=>{let a=start+j*(step/f.terms.length),end=a+step/f.terms.length,active=family===i&&term===t;let middle=(a+end)/2,[tx,ty]=point(186.5,middle),rotation=middle-90+(middle>180?180:0);return <g key={t}><path className={"aroma-segment "+(active?"active-segment":"")} d={arc(157,216,a+.55,end-.55)} fill={f.color} opacity={active?1:family===i?.85:.43} stroke={active?"#33242a":"#fff"} strokeWidth={active?3:1} role="button" aria-label={t} aria-pressed={active} tabIndex={0} onClick={()=>onSelect(i,t)} onKeyDown={e=>activate(e,i,t)}><title>{t}</title></path><text x={tx} y={ty} transform={`rotate(${rotation} ${tx} ${ty})`} textAnchor="middle" dominantBaseline="central" fill={family===i?lightText(f.color):"#534942"} fontSize={Math.min(9,100/t.length)} fontWeight={family===i?700:500} opacity={family===i?1:.85} pointerEvents="none" aria-hidden="true">{t}</text></g>})}
   <path className="aroma-segment" d={arc(82,155,start+.7,start+step-.7)} fill={f.color} stroke={family===i?"#33242a":"#fff"} strokeWidth={family===i?3.2:1} role="button" aria-label={f.name} aria-pressed={family===i} tabIndex={0} onClick={()=>onSelect(i,null)} onKeyDown={e=>activate(e,i)}/>
   <text x={x} y={y-(f.short.length-1)*6} fill={lightText(f.color)} className="wheel-label" textAnchor="middle" pointerEvents="none">{f.short.map((word,j)=><tspan key={word} x={x} dy={j?13:0}>{word}</tspan>)}</text>
  </g>})}
  <circle cx="220" cy="220" r="77" fill="#faf8f3" stroke="#e7dfd2" strokeWidth="1.5"/>
  <circle cx="220" cy="191" r="7" fill="#865265"/><circle cx="211" cy="200" r="7" fill="#9c6173"/><circle cx="229" cy="200" r="7" fill="#9c6173"/><circle cx="216" cy="210" r="7" fill="#865265"/><circle cx="224" cy="210" r="7" fill="#865265"/><circle cx="220" cy="220" r="6.5" fill="#744255"/>
  <text x="220" y="245" textAnchor="middle" className="wheel-center-title">Aroma</text><text x="220" y="261" textAnchor="middle" className="wheel-center-caption">SMAK &amp; DUFT</text>
 </svg>
}
function Chip({children,onClick,color,active=false}:{children:React.ReactNode;onClick?:()=>void;color?:string;active?:boolean}){
 return onClick?<button className={"guide-chip "+(active?"active":"")} style={color?{"--chip-color":color} as React.CSSProperties:undefined} onClick={onClick} aria-pressed={active}>{children}</button>:<span className="guide-chip">{children}</span>
}
function SectionHeader({title,description}:{title:string;description:string}){return <div className="guide-heading"><h2>{title}</h2><p>{description}</p></div>}
function GrapeButtons({names,onGrape}:{names:string[];onGrape:(name:string)=>void}){
 return <div className="guide-chips">{names.map((n,i)=><Chip key={n+i} onClick={()=>onGrape(canonicalGrape(n))}><Grape size={14}/>{n}<ChevronRight size={13}/></Chip>)}</div>
}
function WineResults({items,cellarIds,onWine}:{items:Wine[];cellarIds:string[];onWine:(w:Wine)=>void}){
 if(!items.length)return <p className="guide-muted">Ingen registrerte viner med denne aromaen i biblioteket.</p>;
 return <div className="guide-wine-results">{items.map(w=><button key={w.id} onClick={()=>onWine(w)} className="guide-wine-row"><i style={{background:typeColors[w.type]||"#a49789"}}/><div><strong>{w.name} {w.vintage||"NV"}</strong><small>{w.producer} · {w.region}</small></div>{cellarIds.includes(w.id)&&<span className="cellar-indicator" title="I kjelleren">I kjelleren</span>}<ChevronRight size={17}/></button>)}</div>
}

export default function WineGuide({tab,setTab,wines,onWine,onGrape,cellarIds,onRegion}:Props){
 const [family,setFamily]=useState(0),[term,setTerm]=useState<string|null>(null),[aromaType,setAromaType]=useState("Alle"),[styleType,setStyleType]=useState("Hvit"),[selectedStyle,setSelectedStyle]=useState("white-rich"),[bodyQuery,setBodyQuery]=useState(""),[ageSort,setAgeSort]=useState("referanse"),[sweetType,setSweetType]=useState("Rød"),[sweetIndex,setSweetIndex]=useState(1);
 const selectAroma=(f:number,t:string|null=null)=>{setFamily(f);setTerm(t)};
 const openStyle=(id:string)=>{let s=styles.find(s=>s.id===id);if(!s)return;setStyleType(s.type);setSelectedStyle(id);setTab("Vinstiler")};
 const openAroma=(note:string,type?:string)=>{let i=familyFor(note);if(i<0)return;selectAroma(i,aromaFamilies[i].terms.find(t=>sameAroma(t,note))||null);if(type)setAromaType(type);setTab("Aromahjul")};
 const selectedFamily=aromaFamilies[family];
 const matchStyles=styles.filter(s=>(aromaType==="Alle"||s.type===aromaType)&&aromaMatch(s.notes,selectedFamily,term));
 const typeGrapes=aromaType==="Alle"?null:aromaType==="Rød"||aromaType==="Hvit"?null:new Set(styles.filter(s=>s.type===aromaType).flatMap(s=>s.grapes));
 const matchGrapes=grapes.filter(g=>(aromaType==="Alle"||((aromaType==="Rød"||aromaType==="Hvit")?g.type===aromaType:typeGrapes?.has(g.name)))&&aromaMatch(g.notes,selectedFamily,term));
 const matchWines=wines.filter(w=>(aromaType==="Alle"||w.type===aromaType)&&aromaMatch(w.notes,selectedFamily,term)).sort((a,b)=>Number(cellarIds.includes(b.id))-Number(cellarIds.includes(a.id)));
 const ageRows=useMemo(()=>ageSort==="lengst"?[...aging].sort((a,b)=>b.to-a.to||b.max-a.max):ageSort==="navn"?[...aging].sort((a,b)=>a.grape.localeCompare(b.grape,"nb")):aging,[ageSort]);
 const actualStyle=styles.find(s=>s.id===selectedStyle&&s.type===styleType)||styles.find(s=>s.type===styleType)!;
 const sweetKey=sweetType==="Rød"?"red":sweetType==="Hvit"?"white":sweetType==="Rosé"?"rose":sweetType==="Musserende"?"spark":"dessert";
 const sweet=sweetness[sweetIndex];
 function openBody(name:string){if(name==="Valpolicella"){openStyle("red-light");return}if(name==="Rhône / GSM"){openStyle("red-fruit");return}if(name==="Bordeaux-blanding"){openStyle("red-structure");return}onGrape(name==="Grenache / Garnacha"?"Grenache":canonicalGrape(name))}
 if(tab==="Italia")return <ItalyWineGuide onRegion={onRegion}/>;
 return <div className="wine-guide">
 {tab==="Stilkart"&&<BottleStyleMap onGrape={onGrape}/>}
 {tab==="Aromahjul"&&<>
 <SectionHeader title="Aromahjulet" description="Velg en farget sektor eller en duftnote for å finne druer, vinstiler og viner med lignende karakter."/>
 <GuideFilter value={aromaType} onChange={setAromaType}/>
 <div className="aroma-layout">
  <div className="guide-card wheel-card"><AromaWheel family={family} term={term} onSelect={selectAroma}/><div className="wheel-family-select"><label htmlFor="aroma-family">Aromafamilie</label><select id="aroma-family" value={family} onChange={e=>selectAroma(Number(e.target.value))}>{aromaFamilies.map((f,i)=><option key={f.name} value={i}>{f.name}</option>)}</select></div><div className="wheel-key"><span><i/> Indre ring · familier</span><span><i/> Ytre ring · aromaer</span></div></div>
  <div className="guide-card aroma-info" style={{"--family-color":selectedFamily.color} as React.CSSProperties}>
   <div className="aroma-title"><span className="aroma-dot"/><div><small>{selectedFamily.kind}</small><h3>{selectedFamily.name}</h3></div></div>
   <p>{selectedFamily.desc}</p><div className="guide-chips aroma-terms"><Chip active={!term} onClick={()=>setTerm(null)} color={selectedFamily.color}>Alle aromaer</Chip>{selectedFamily.terms.map(t=><Chip key={t} active={term===t} onClick={()=>setTerm(t)} color={selectedFamily.color}>{t}</Chip>)}</div>
   <div className="aroma-result-title"><h4>{term?term:"Hele familien"}</h4><span>{matchGrapes.length} druer · {matchStyles.length} stiler</span></div>
   <div className="aroma-result"><h4><Grape size={16}/> Beslektede druer</h4>{matchGrapes.length?<GrapeButtons names={matchGrapes.map(g=>g.name)} onGrape={onGrape}/>:<p className="guide-muted">Ingen direkte drueprofil med denne noten i atlaset. Prøv hele aromafamilien.</p>}</div>
   <div className="aroma-result"><h4><WineIcon size={16}/> Vinstiler</h4>{matchStyles.length?<div className="guide-style-links">{matchStyles.map(s=><button key={s.id} onClick={()=>openStyle(s.id)}><i style={{background:typeColors[s.type]}}/><span><b>{s.name}</b><small>{typeLabels[s.type]} · {s.examples.slice(0,2).join(" / ")}</small></span><ChevronRight size={16}/></button>)}</div>:<p className="guide-muted">Ingen direkte stiltreff for dette filteret.</p>}</div>
  </div>
 </div>
 <div className="guide-card aroma-library"><h3>Viner i biblioteket med {term||selectedFamily.name.toLowerCase()}</h3><p className="guide-muted">Basert på registrerte smaksnoter. Treff er ikke en garanti for at du vil kjenne akkurat denne aromaen.</p><WineResults items={matchWines} cellarIds={cellarIds} onWine={onWine}/></div>
 <p className="disclaimer">Aromakategoriene er en egen, forenklet læringsmodell. Smak påvirkes av drue, vinmaking, lagring og den enkelte flasken; lignende aroma er ikke det samme som sikker drueidentifikasjon.</p>
 </>}
 {tab==="Lagring"&&<>
 <SectionHeader title="Lagringspotensial for rødvin" description="Sammenlign veiledende modningsintervaller etter drue, målt i år etter årgangen."/>
 <div className="guide-card aging-card"><div className="guide-chart-top"><div className="chart-key"><span><i className="age-window-key"/> Hovedintervall</span><span><i className="age-extension-key"/> Mulig lengre lagring</span></div><label className="guide-sort">Sortering<select value={ageSort} onChange={e=>setAgeSort(e.target.value)}><option value="referanse">Som i referansen</option><option value="lengst">Lengst hovedintervall</option><option value="navn">Drue A–Å</option></select></label></div>
 <div className="age-axis"><span>Drue</span><div>{[0,5,10,15,20,25,30].map(n=><span key={n} style={{left:n/32*100+"%"}}>{n===30?"30+":n}</span>)}</div><strong>År</strong></div>
 <div className="aging-rows">{ageRows.map(row=><button className="age-row" key={row.grape} onClick={()=>onGrape(canonicalGrape(row.grape))} aria-label={row.grape+": "+row.from+" til "+row.to+" år, mulig lagring til "+(row.max===32?"30 pluss":row.max)+" år. Se drueprofil."}><span className="age-name">{row.grape}<ChevronRight size={13}/></span><div className="age-track">{[0,5,10,15,20,25,30].map(n=><i key={n} className="age-rule" style={{left:n/32*100+"%"}}/>)}<span className="age-extension" style={{width:row.max/32*100+"%"}}/><span className="age-window" style={{left:row.from/32*100+"%",width:(row.to-row.from)/32*100+"%"}}/></div><strong className="age-value">{row.from}–{row.to}</strong></button>)}</div></div>
 <div className="guide-info"><CircleHelp size={21}/><div><b>Et estimat, ikke et drikkevindu for hver flaske</b><p>Intervallene er avrundede avlesninger fra referansefiguren. Kvalitet, produsent, årgang, vinifikasjon og lagringsforhold er avgjørende; mange enkle viner bør lagres kortere. «30+» er ikke en garanti.</p></div></div>
 <p className="disclaimer">Les mer om kriterier for lagring hos <a href="https://winefolly.com/tips/deciding-how-long-age-wine/" target="_blank" rel="noreferrer">Wine Folly</a>.</p>
 </>}
 {tab==="Fylde"&&<>
 <SectionHeader title="Fra lett til fyldig" description="Et visuelt spektrum av typiske rødvinsstiler, fra delikate og lette til konsentrerte og tanninrike."/>
 <div className="guide-card body-card"><div className="guide-search"><Search size={18}/><input value={bodyQuery} placeholder="Finn drue eller stil…" onChange={e=>setBodyQuery(e.target.value)}/>{bodyQuery&&<button onClick={()=>setBodyQuery("")} aria-label="Tøm søk"><X size={16}/></button>}</div><div className="bold-scale"><span>Lett</span><span>Middels</span><span>Fyldig</span></div><div className="body-groups">{bodyGroups.map((group,i)=>{let names=group.names.filter(n=>lower(n).includes(lower(bodyQuery)));return <section key={group.name} className="body-group" style={{"--body-color":group.color} as React.CSSProperties}><div className="body-group-header"><span className="body-glyph"><WineIcon size={28} fill={group.color} color={group.color}/></span><div><h3>{group.name}</h3><p>{group.desc}</p></div><span className="body-count">{names.length}</span></div><div className="body-group-list">{names.map(n=><button key={n} onClick={()=>openBody(n)}>{n}<ChevronRight size={15}/></button>)}{!names.length&&<p className="guide-muted">Ingen treff</p>}</div></section>})}</div></div>
 <div className="guide-info"><CircleHelp size={21}/><div><b>Fylde er ikke det samme som kvalitet, farge eller tannin</b><p>Alkohol, ekstrakt, syre og struktur påvirker inntrykket. Kjølig klima kan gi lettere uttrykk, mens modning, ekstraksjon og varmere klima ofte gir kraftigere stil.</p></div></div><p className="disclaimer">Veiledende spektrum med utgangspunkt i referansen og <a href="https://winefolly.com/tips/the-spectrum-of-boldness-in-red-wines-chart/" target="_blank" rel="noreferrer">Wine Folly</a>. Velg en drue eller blanding for mer informasjon.</p>
 </>}
 {tab==="Sødme"&&<>
 <SectionHeader title="Fra knusktørr til søt" description="Velg vintype og sødmekategori for å utforske vanlige vinstiler."/>
 <GuideFilter value={sweetType} onChange={setSweetType} all={false}/>
 <div className="guide-card sweetness-card"><div className="sweet-axis"><span>Minst sødme</span><span>Mest sødme</span></div><div className="sweet-scale" role="group" aria-label="Sødmeskala">{sweetness.map((s,i)=><button key={s.label} aria-pressed={i===sweetIndex} onClick={()=>setSweetIndex(i)} className={i===sweetIndex?"chosen":""}><span style={{background:s.color}}>{i===sweetIndex?<Check size={21}/>:null}</span><b>{s.label}</b></button>)}</div><div className="sweet-selected" style={{"--sweet-color":sweet.color} as React.CSSProperties}><div className="sweet-selected-header"><span/><div><h3>{sweet.label}</h3><p>{sweet.description}</p></div></div><h4>Eksempler · {typeLabels[sweetType]}</h4><div className="sweet-examples">{sweet[sweetKey].length?sweet[sweetKey].map(name=><div key={name}>{name}</div>):<p className="guide-muted">Ingen typiske eksempler i dette utvalget.</p>}</div></div></div>
 <div className="guide-info"><CircleHelp size={21}/><div><b>Fruktig vin er ikke nødvendigvis søt</b><p>Restsukker angir faktisk sukkerinnhold etter gjæring. Syre, tanniner og alkohol kan endre hvordan sødmen oppleves. Druen alene bestemmer ikke sødmen; sjekk produsentens tekniske datablad.</p></div></div><p className="disclaimer">Eksempler er veiledende, ikke lovbestemte kategorier eller målte sukkerverdier. <a href="https://plus.winefolly.com/tips/wines-from-dry-to-sweet-chart/" target="_blank" rel="noreferrer">Les mer om sødme hos Wine Folly.</a></p>
 </>}
 {tab==="Vinstiler"&&<>
 <SectionHeader title="Oppdag vinstiler" description="Utforsk vintypene og deres karakter, druer, aromaprofiler og typiske eksempler."/>
 <div className="style-type-grid">{styleTypes.map(t=><button key={t} className={"style-type "+(styleType===t?"chosen":"")} style={{"--type-color":typeColors[t]} as React.CSSProperties} aria-pressed={styleType===t} onClick={()=>{setStyleType(t);setSelectedStyle(styles.find(s=>s.type===t)!.id)}}>{t==="Musserende"?<Sparkles size={24}/>:<WineIcon size={24}/>}<b>{typeLabels[t]}</b><small>{styles.filter(s=>s.type===t).length} stiler</small></button>)}</div>
 <div className="style-layout"><div className="guide-card style-tree" style={{"--type-color":typeColors[styleType]} as React.CSSProperties}><div className="style-tree-root"><WineIcon size={19}/>{typeLabels[styleType]}</div><div className="style-branches">{styles.filter(s=>s.type===styleType).map(s=><button key={s.id} className={actualStyle.id===s.id?"selected":""} onClick={()=>setSelectedStyle(s.id)} aria-pressed={actualStyle.id===s.id}><b>{s.name}</b><small>{s.body} · {s.sweet}</small><ChevronRight size={16}/></button>)}</div></div>
 <div className="guide-card style-inspector"><div className="style-detail-title"><span style={{background:typeColors[styleType]}}/><div><small>{typeLabels[styleType]}</small><h3>{actualStyle.name}</h3></div></div><p>{actualStyle.desc}</p><div className="style-facts"><div><small>Fylde</small><strong>{actualStyle.body}</strong></div><div><small>Sødme</small><strong>{actualStyle.sweet}</strong></div></div><h4>Typiske aromaer</h4><div className="guide-chips">{actualStyle.notes.map(n=><Chip key={n} onClick={familyFor(n)>=0?()=>openAroma(n,styleType):undefined}>{n}{familyFor(n)>=0&&<Flower2 size={13}/>}</Chip>)}</div><h4>Druer</h4><GrapeButtons names={actualStyle.grapes} onGrape={onGrape}/><h4>Viner og appellasjoner</h4><div className="style-examples">{actualStyle.examples.map(n=><span key={n}>{n}</span>)}</div>
 <h4>Beslektede viner i biblioteket</h4><WineResults items={wines.filter(w=>w.type===actualStyle.type&&(w.grapes.some(g=>actualStyle.grapes.includes(canonicalGrape(g)))||actualStyle.examples.some(n=>lower(w.appellation).includes(lower(n))||lower(w.name).includes(lower(n))))).slice(0,12)} cellarIds={cellarIds} onWine={onWine}/></div></div>
 <p className="disclaimer">Vinstilene er veiledende, og en vin kan høre hjemme i flere kategorier. Aromakoblinger bygger på typiske assosiasjoner, ikke individuelle flaskeanalyser.</p>
 </>}
 </div>
}
