import {wineGeography,sameGeography} from "./wine-geography";
import type {Wine} from "../app/data";
const code=/^(DOCG|DOC|IGT|AOC|AOP|DOP|IGP|DO|DOCa|AVA)$/i;
export function normalizeWineLocation<T extends Partial<Wine>>(wine:T):T{
 let region=wine.region||"",appellation=wine.appellation||"",classification=wine.classification||wine.external?.classification||"";
 const suffix=appellation.match(/\s+(DOCG|DOC|IGT|AOC|AOP|DOP|IGP|DOCa|AVA)$/i);
 if(code.test(appellation)){classification=classification||appellation;appellation=""}
 else if(suffix){classification=classification||suffix[1];appellation=appellation.slice(0,suffix.index).trim()}
 const location=wineGeography({region,appellation});
 if(region&&!sameGeography(location.region,region)){if(location.subregion!=="Ikke oppgitt")appellation=appellation||region;region=location.region}
 if(!region&&location.region!=="Ukjent region")region=location.region;
 return {...wine,region,appellation,classification} as T;
}
export function wineDisplayName(wine:Partial<Wine>){
 let name=(wine.name||"").trim();if(/\bpromis\b/i.test(name)&&/gaja|marcanda/i.test(name+" "+(wine.producer||""))&&!/magari|promised|promisqous/i.test(name))return "Promis";const producer=(wine.producer||"").trim();
 if(producer&&name.toLowerCase().startsWith(producer.toLowerCase())){const rest=name.slice(producer.length).replace(/^[\s,·-]+/,"");if(rest)name=rest}
 if(wine.vintage)name=name.replace(new RegExp("\\b"+wine.vintage+"\\b","g"),"").replace(/\s+/g," ").trim();
 return name||wine.name||"Vin";
}
