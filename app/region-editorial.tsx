import extraPhotos from "./region-photos.json";
import {regions} from "./data";
const editorials:Record<string,{source:string;paragraphs:string[]}>={
 Bordeaux:{source:"https://www.bordeaux.com/en/know-how/blending/",paragraphs:[
 "Bordeaux forstås best gjennom forskjellene mellom venstre bredd, høyre bredd og områdene mellom elvene. En regional oversikt sier derfor mindre om en flaske enn kombinasjonen av appellasjon, produsent og årgang.",
 "Merlot gir ofte rundhet og fyldig frukt, Cabernet Sauvignon struktur og tannin, mens Cabernet Franc kan bidra med friskhet og et floralt, krydret løft. Blandingen tilpasses råmaterialet og stilen produsenten ønsker.",
 "Bruk atlaset til å sammenligne druer og områder. En regional årgangsvurdering er veiledende – den erstatter ikke vurderingen av den enkelte vin."
 ]},
 Bourgogne:{source:"https://www.bourgogne-wines.com",paragraphs:[
 "Bourgogne består av mange små, navngitte områder. Landsby, vinmark og klassifikasjon kan derfor være like nyttige som regionnavnet når du vil forstå en etikett. Et climat er en avgrenset vinmark med egen identitet, ikke en produsent.",
 "Chassagne-Montrachet ligger i Côte de Beaune. Appellasjonen omfatter både hvite og røde viner; de hvite forbindes med Chardonnay og de røde med Pinot Noir. Village og Premier Cru må skilles fra de egne Grand Cru-appellasjonene.",
 "Sammenlign produsent, vinmark og årgang. Aromaer som smør og ristet preg påvirkes også av vinmaking og modning, og er ikke garantert av appellasjonsnavnet."
 ]},
 Piemonte:{source:"https://www.langhevini.it/en/denominazioni/",paragraphs:[
 "Langhe har et tett nett av appellasjoner og vinmarker. Her finner du blant annet Barolo, Barbaresco, Nebbiolo d’Alba, Barbera d’Alba og Dolcetto d’Alba – navnene beskriver ulike regelverk og vinstiler.",
 "Barolo lages av 100 % Nebbiolo. Dette er et nyttig motstykke til Bordeaux: balanse skapes her innenfor én druesort, gjennom blant annet vinmark, årgang, uttrekk og modning.",
 "Nebbiolo, Barbera og Dolcetto har forskjellige uttrykk. Ikke anta at alle Piemonte-viner har samme kraft, tannin eller lagringsbehov. Les den konkrete appellasjonen og produsentens beskrivelse."
 ]}
};
Object.assign(editorials,{
 Toscana:{source:"https://www.chianticlassico.com/en/wine/characteristics/",paragraphs:[
 "Toscana er en region, mens Chianti Classico er en av regionens appellasjoner. DOCG er en beskyttet klassifikasjon knyttet til produksjonsreglene, ikke navnet på en vinmark eller et geografisk område. Produsent, appellasjon, cuvée og årgang må derfor stå i separate felt.",
 "Sangiovese står sentralt i Chianti Classico. Druen kan gi kirsebærpreget frukt, frisk syre og tydelig tannin. Annata, Riserva og Gran Selezione beskriver forskjellige regelsett og modningskrav innen appellasjonen; de er ikke ulike produsenter.",
 "En regional stilbeskrivelse er en inngang til vinen. Vinmark, årgang og produsentens valg påvirker den konkrete flasken. Les kildeprofilen og dine egne smaksinntrykk før du sammenligner to årganger."
 ]},
 Champagne:{source:"https://www.champagne.fr/en/enjoying-champagne/prepare-to-enjoy-champagne/understanding-a-label",paragraphs:[
 "Champagne er både et avgrenset vinområde og en appellasjon med egne produksjonsregler. Navnet på etiketten kan tilhøre et stort hus eller en dyrker. Det sier ikke alene hvilke vinmarker, druer eller reserveviner som inngår i blandingen.",
 "Chardonnay, Pinot Noir og Meunier er de viktigste druene, men ikke de eneste tillatte. Blanc de Blancs viser til hvite druer, mens Blanc de Noirs lages av mørke druer. Rosé kan blant annet lages ved å blande inn rød basevin.",
 "En årgangs-Champagne har høstår på etiketten. Mange andre cuvéer kombinerer vin fra flere år og registreres uten årgang. Smaken påvirkes av blant annet blanding, modning på bunnfall og dosage. En generell cuvée-rating er ikke automatisk en rating for en bestemt årgang."
 ]},
 Rhône:{source:"https://www.vins-rhone.com/en/rhone-valley-vineyards/grape-varieties",paragraphs:[
 "Rhône forstås best som flere vinområder med ulike appellasjoner, ikke som én ensartet vinstil. Les derfor det konkrete områdenavnet og druesammensetningen på flasken fremfor å legge hele regionen til grunn for smak eller lagringsbehov.",
 "Syrah preger de røde vinene i nord. I sør er Grenache ofte en del av blandinger med blant annet Syrah og Mourvèdre. Hvite Rhône-viner kan bygge på blant annet Viognier, Marsanne, Roussanne, Grenache Blanc og Clairette.",
 "Appellasjonens regler avgjør hvilke druer som kan brukes. En éndruevin er ikke i seg selv bedre enn en blanding: sammenlign balanse, produsentens uttrykk og den aktuelle årgangen."
 ]},
 Rioja:{source:"https://riojawine.com/en-gb/the-designation/grape-varieties/tempranillo/",paragraphs:[
 "Rioja er navnet på vinens opprinnelsesområde. DOCa er en klassifikasjon; Crianza, Reserva og Gran Reserva beskriver andre sider ved vinens regelverk og modning. De bør ikke erstatte produsent, årgang eller konkret vin i registeret.",
 "Tempranillo er sentral i Riojas rødviner. Unge uttrykk kan være fruktdrevne, mens modning og fatvalg påvirker struktur og aroma. Høyde og mikroklima bidrar til at vinene fra forskjellige deler av området ikke smaker likt.",
 "Sammenlign både årgang og produsent før du bruker en rating som kjøps- eller drikkegrunnlag. Egen vurdering av frukt, syre og tannin gjør det lettere å finne tilbake til stilen du liker."
 ]},
 Mosel:{source:"https://www.ch.deutscheweine.de/regionen/anbaugebiet/72/mosel",paragraphs:[
 "Mosel følger elven og omfatter et variert landskap, fra bratte vinmarker til flatere partier. Skifer og Riesling er viktige kjennetegn, men jordarter og druer varierer innen regionen. Vinmarkens navn er derfor nyttig informasjon ved siden av produsenten.",
 "Elvens svinger og de bratte skråningene gir forskjellige eksponeringer. Vinene kan variere i modenhet, konsentrasjon og restsødme. Ikke sett en sødmeverdi bare ut fra at vinen er en Riesling eller kommer fra Mosel.",
 "Skill mellom produsent, vinmark, årgang og stilbetegnelse når du registrerer flasken. Ta vare på sødmeangivelse og annen dokumentert etikettinformasjon i beskrivelsen, og bekreft årgangen før du sammenligner profiler."
 ]}
});
export const regionPhotos:Record<string,{src:string;credit:string;url:string;license:string;alt?:string;note?:string}>={
 Bordeaux:{src:"/regions/bordeaux.jpg",credit:"michael clarke stuff",url:"https://commons.wikimedia.org/wiki/File:Vineyards_in_St_Emilion.jpg",license:"https://creativecommons.org/licenses/by-sa/2.0/"},
 Piemonte:{src:"/regions/piemonte.jpg",credit:"Gi-I",url:"https://commons.wikimedia.org/wiki/File:Langhe_View_of_vineyards.jpg",license:"https://creativecommons.org/licenses/by/2.0/"},
 Toscana:{src:"/regions/toscana.jpg",credit:"Ali Sabbagh",url:"https://commons.wikimedia.org/wiki/File:Tipico_paesaggio_toscano.jpg",license:"https://creativecommons.org/publicdomain/zero/1.0/",alt:"Åser og vinmarker i Toscana"},
 Champagne:{src:"/regions/champagne.jpg",credit:"Rob & Lisa Meehan",url:"https://commons.wikimedia.org/wiki/File:Champagne_Vineyards.jpg",license:"https://creativecommons.org/licenses/by/2.0/",alt:"Vinmarker ved Hautvillers og Cumières i Champagne"},
 Bourgogne:{src:"/regions/bourgogne.jpg",credit:"Philip Larson",url:"https://commons.wikimedia.org/wiki/File:Burgundy_vineyards.jpg",license:"https://creativecommons.org/licenses/by-sa/2.0/",alt:"Vinmarker i Bourgogne"},
 Rhône:{src:"/regions/rhone.jpg",credit:"Guilhem Vellut",url:"https://commons.wikimedia.org/wiki/File:A_wineyard_in_Vienne.jpg",license:"https://creativecommons.org/licenses/by-sa/2.0/",alt:"Vinmark nær Vienne i nordlige Rhône"},
 Rioja:{src:"/regions/rioja.jpg",credit:"Martpan",url:"https://commons.wikimedia.org/wiki/File:Rioja_vignobles.jpg",license:"https://creativecommons.org/licenses/by-sa/3.0/",alt:"Vinmarker i Rioja"},
 Mosel:{src:"/regions/mosel.jpg",credit:"Stan Shebs",url:"https://commons.wikimedia.org/wiki/File:Mosel_white_grapes.jpg",license:"https://creativecommons.org/licenses/by-sa/3.0/",alt:"Hvite druer i en vinmark ved Mosel"}

};
Object.assign(regionPhotos,extraPhotos);
export function RegionPhoto({name}:{name:string}){
 const photo=regionPhotos[name];if(!photo)return null;
 return <figure className="region-photo"><img src={photo.src} alt={photo.alt||("Landskap fra "+name)} loading="lazy"/><figcaption>{photo.note&&<span>{photo.note} · </span>}<a href={photo.url} target="_blank" rel="noreferrer">Foto: {photo.credit}</a> · <a href={photo.license} target="_blank" rel="noreferrer">Lisens</a> · skalert / utsnitt i visningen</figcaption></figure>
}
export function RegionEditorial({name,appellation=false,collection}:{name:string;appellation?:boolean;collection?:{wines:number;bottles:number;vintages:number}}){
 const region=editorials[name]||editorials[regions.find(r=>r.appellations.includes(name))?.name||""];
 const catalogue=regions.find(r=>r.name===name)||regions.find(r=>r.appellations.includes(name));
 return <section className="region-editorial"><h2>{appellation?"Forstå appellasjonen":"Forstå regionen"}</h2>
 {catalogue&&<dl className="region-stat-grid"><div><dt>Druer i Cave-atlaset</dt><dd>{catalogue.grapes.length}</dd></div><div><dt>Områder i hurtigguiden</dt><dd>{catalogue.appellations.length}</dd></div>{collection&&<><div><dt>Dine vinprofiler</dt><dd>{collection.wines}</dd></div><div><dt>Dine flasker</dt><dd>{collection.bottles}</dd></div><div><dt>Dine årganger</dt><dd>{collection.vintages}</dd></div></>}</dl>}
 {region?.paragraphs.map(p=><p key={p}>{p}</p>)}
 <a className="button outline full" href={region?.source||"https://en.wikipedia.org/w/index.php?search="+encodeURIComponent(name+" wine")} target="_blank" rel="noreferrer">{region?"Les mer hos regionens fagorganisasjon":"Les mer om "+name}</a>
 {appellation&&<a className="text-link" href={"https://en.wikipedia.org/w/index.php?search="+encodeURIComponent(name+" wine")} target="_blank" rel="noreferrer">Finn mer om {name}</a>}
 </section>
}
