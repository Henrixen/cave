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
export const regionPhotos:Record<string,{src:string;credit:string;url:string;license:string}>={
 Bordeaux:{src:"/regions/bordeaux.jpg",credit:"michael clarke stuff",url:"https://commons.wikimedia.org/wiki/File:Vineyards_in_St_Emilion.jpg",license:"https://creativecommons.org/licenses/by-sa/2.0/"},
 Piemonte:{src:"/regions/piemonte.jpg",credit:"Gi-I",url:"https://commons.wikimedia.org/wiki/File:Langhe_View_of_vineyards.jpg",license:"https://creativecommons.org/licenses/by/2.0/"}
};
export function RegionPhoto({name}:{name:string}){
 const photo=regionPhotos[name];if(!photo)return null;
 return <figure className="region-photo"><img src={photo.src} alt={name==="Bordeaux"?"Vinmarker i Saint-Émilion, Bordeaux":"Åser og vinmarker i Langhe, Piemonte"} loading="lazy"/><figcaption><a href={photo.url} target="_blank" rel="noreferrer">Foto: {photo.credit}</a> · <a href={photo.license} target="_blank" rel="noreferrer">CC-lisens</a> · beskåret i visningen</figcaption></figure>
}
export function RegionEditorial({name,appellation=false}:{name:string;appellation?:boolean}){
 const region=editorials[name]||editorials[regions.find(r=>r.appellations.includes(name))?.name||""];
 return <section className="region-editorial"><h2>{appellation?"Forstå appellasjonen":"Forstå regionen"}</h2>
 {region?.paragraphs.map(p=><p key={p}>{p}</p>)}
 <a className="button outline full" href={region?.source||"https://en.wikipedia.org/w/index.php?search="+encodeURIComponent(name+" wine")} target="_blank" rel="noreferrer">{region?"Les mer hos regionens fagorganisasjon":"Les mer om "+name}</a>
 {appellation&&<a className="text-link" href={"https://en.wikipedia.org/w/index.php?search="+encodeURIComponent(name+" wine")} target="_blank" rel="noreferrer">Finn mer om {name}</a>}
 </section>
}
