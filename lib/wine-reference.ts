import type {Wine} from "../app/data";
const text=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
export function enrichWineReference<T extends Partial<Wine>>(wine:T):T{
 const label=text([wine.name,wine.producer].filter(Boolean).join(' '));let facts:Partial<Wine>|undefined;
 if((wine.external?.provider==='vinmonopolet'&&wine.external.id==='5986901')||(/\bselezione\b/.test(label)&&/\bluca roagna\b/.test(label)&&/\bbarbera d asti\b/.test(label))){
  facts={producer:'Selezione di Luca Roagna',country:'Italia',region:'Piemonte',appellation:"Barbera d’Asti",type:'Rød',grapes:['Barbera'],description:'Selezione di Luca Roagna er en serie utvalgte viner fra samarbeidende dyrkere i Piemonte. Denne Barbera d’Asti kommer fra Asti-området og lagres på sementtanker før flaskemodning. Opplysningene beskriver vinen generelt; de er ikke en egen vurdering av din årgang.',reference:{title:'Produsentopplysninger fra Unico',url:'https://unico.no/produkter/unico-barbera-dasti-selezione-l-75-cl'}};
 }else if(/\bpromis\b/.test(label)&&(/\bgaja\b/.test(label)||/\bca marcanda\b/.test(label))&&!/\bmagari|promised|promisqous\b/.test(label)){
  facts={producer:"Ca’ Marcanda (Gaja)",country:'Italia',region:'Toscana',appellation:'Toscana',classification:'IGT',type:'Rød',bottleImage:'https://www.winevery.com/wine-images/1736416',reference:{title:'Generell vinprofil hos WineVery',url:'https://www.winevery.com/wines/gaja-ca-marcanda-promis-toscana-1736416'}};
 }
 if(!facts)return wine;
 const result={...wine};for(const [key,value] of Object.entries(facts)){const old=(result as any)[key];if(old===undefined||old===null||old===''||old==='Ukjent produsent'||Array.isArray(old)&&!old.length)(result as any)[key]=value}
 return result;
}
