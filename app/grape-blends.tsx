"use client";
import {useState} from "react";
import {grapes,regions} from "./data";
const recipes=[
 {name:"Hvit Bordeaux",grapes:["Sauvignon Blanc","Sémillon"],where:"Graves, Pessac-Léognan og øvrig Bordeaux",why:"Sauvignon Blanc bidrar med friskhet og aromatisk intensitet, mens Sémillon kan tilføre rundhet og rikere tekstur.",taste:"Sitrus og frukt med varierende grad av fylde. Søte utgaver har et annet uttrykk enn tørre.",url:"https://www.bordeaux.com/en/grape-varieties/semillon/"},
 {name:"Sørlige Rhône",grapes:["Grenache","Syrah","Mourvèdre"],where:"Sørlige Rhône, blant annet Côtes du Rhône",why:"Grenache gir frukt og varme, Syrah kan bidra med farge og krydder, og Mourvèdre med struktur. Reglene og andelene varierer mellom appellasjoner.",taste:"Modne røde og mørke bær, krydder og varierende tannin.",url:"https://www.vins-rhone.com/en/rhone-valley-vineyards/appellations/aoc-cotes-du-rhone"},
 {name:"Bordeaux, struktur og rundhet",grapes:["Cabernet Sauvignon","Merlot"],where:"Médoc, Graves og mange Bordeaux-inspirerte viner",why:"Cabernet Sauvignon bidrar med tannin og struktur, mens Merlot gir rundhet og saftig frukt. Andelene og modningen bestemmer balansen.",taste:"Solbær, plomme og mørke bær. Fatlagring kan gi sedertre og krydder.",url:"https://www.bordeaux.com/en/know-how/blending/"},
 {name:"Bordeaux, høyre bredd",grapes:["Merlot","Cabernet Franc"],where:"Saint-Émilion og Pomerol",why:"Merlot gir fylde og myk frukt. Cabernet Franc tilfører friskhet, florale nyanser og krydret frukt.",taste:"Plomme, kirsebær, fiol og urteaktige toner.",url:"https://www.bordeaux.com/en/know-how/blending/"},
 {name:"Champagne",grapes:["Chardonnay","Pinot Noir","Pinot Meunier"],where:"Champagne",why:"Chardonnay bidrar med friskhet og sitrus, Pinot Noir med kropp og kraft, og Meunier med rundhet og frukt. Også årganger og vinmarker blandes.",taste:"Sitrus, eple og bær. Lagring på bunnfall kan gi brød- og nøttepreg.",url:"https://www.champagne.fr/en/champagne-tasting/type-of-champagne/non-vintage-brut"}
];
export default function GrapeBlends(){
 const [selected,setSelected]=useState<string[]>(["Cabernet Sauvignon","Merlot"]);
 const names=[...new Set([...grapes.map(g=>g.name),...recipes.flatMap(r=>r.grapes)])].sort();
 const matches=recipes.filter(r=>selected.length>=2&&selected.every(g=>r.grapes.includes(g)));
 const common=regions.filter(r=>selected.length>0&&selected.every(g=>r.grapes.includes(g)));
 return <section className="blend-studio"><div className="eyebrow">BLANDINGENS BALANSE</div><h2>Utforsk druekombinasjoner</h2><p>Velg druer og se hva de kan tilføre hverandre.</p>
 <div className="blend-options">{names.map(name=><button className={selected.includes(name)?"active":""} aria-pressed={selected.includes(name)} key={name} onClick={()=>setSelected(s=>s.includes(name)?s.filter(g=>g!==name):[...s,name])}>{name}</button>)}</div>
 <button className="text-link" onClick={()=>setSelected([])}>Nullstill</button>
 {selected.map(name=>{const g=grapes.find(x=>x.name===name);return g&&<article key={name}><h3>{name}</h3><p>{g.desc}</p><div className="notechips">{g.notes.map(n=><span key={n}>{n}</span>)}</div></article>})}
 {matches.map(r=><article className="blend-recipe" key={r.name}><h3>{r.name}</h3><p>{r.why}</p><p><b>Typisk smak:</b> {r.taste}</p><p><b>Vanlige områder:</b> {r.where}</p><a href={r.url} target="_blank" rel="noreferrer">Les hos vinregionens fagorganisasjon</a></article>)}
 {selected.length>=2&&!matches.length&&<p>Ingen dokumentert standardblanding i denne første oversikten. Drueprofilene over er individuelle – de beregner ikke smaken på en ferdig blanding.</p>}
 {!!common.length&&<p><b>Druene finnes sammen i atlasets regioner:</b> {common.map(r=>r.name).join(", ")}. Det betyr ikke at de alltid blandes.</p>}
 <p className="disclaimer">Typisk stil varierer med andeler, klima, modning og vinmaking. Barolo og Barbaresco er for eksempel Nebbiolo-viner, ikke standardblandinger.</p></section>
}
