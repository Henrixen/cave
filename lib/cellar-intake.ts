import type {State,Wine} from "../app/data";
import type {WineMatch} from "../app/wine-data";
import {mergeVinmonopoletProfile} from "./vinmonopolet-profile";
import {recordCellar} from "./cellar-actions";
import {sameWine} from "./wine-search";
import {enrichWineReference} from "./wine-reference";
import {normalizeWineLocation} from "./wine-location";
export function intakeWine(state:State,catalogue:Wine[],input:WineMatch&{id?:string},qty:number,destination:'in'|'out'|'wish',context:{id:string;date:string;photo?:string;barcode?:string}){
 if(!input.name.trim()||!Number.isInteger(qty)||qty<1||!Number.isInteger(input.vintage||0)||(input.vintage||0)<0||(input.vintage||0)>new Date().getFullYear())throw Error('Kontroller vinnavn, årgang og antall.');
 const match=enrichWineReference(normalizeWineLocation(input)),year=match.vintage||0;
 const existing=catalogue.find(w=>w.vintage===year&&(w.id===input.id||sameWine({...w,producer:w.producer==='Ukjent produsent'?'':w.producer,external:w.external||{provider:'wineapi',id:w.id,at:''}},match)));
 if(destination==='out'&&!existing)throw Error('Denne vinen og årgangen finnes ikke i kjelleren.');
 let wine:Wine={id:context.id,vintage:year,type:'',country:'',region:'',appellation:'',grapes:[],notes:[],profile:[0,0,0,0],drinkFrom:0,drinkTo:0,description:'',food:[],...match,name:match.name,producer:match.producer||'Ukjent produsent'};
 if(existing){wine={...existing};for(const [key,value] of Object.entries(match)){const old=(wine as any)[key];if(key!=='id'&&value!==undefined&&(old===undefined||old===''||old==='Ukjent produsent'||Array.isArray(old)&&!old.some(Boolean)))(wine as any)[key]=value}}
 if(match.vinmonopolet?.fields){const source=match.sources?.find(s=>s.provider==="vinmonopolet"&&s.id===match.vinmonopolet?.id);if(source)wine=mergeVinmonopoletProfile(wine,{...match,external:source},!existing)}
 wine.id=existing?.id||context.id;wine.vintage=year;
 if(!match.external.at)wine.external=existing?.external;
 if(context.barcode)wine.barcode=context.barcode;
 if(!wine.photo&&!wine.bottleImage&&context.photo){wine.photo=context.photo;wine.photoRole="label-reference";}
 if(destination==='wish')return {...state,custom:[...state.custom.filter(w=>w.id!==wine.id),wine],wishlist:[...new Set([...state.wishlist,wine.id])]};
 const entry=state.inventory.find(e=>e.id===wine.id);
 return recordCellar(state,wine,{mode:destination,qty,location:entry?.location||'',rating:entry?.rating||0,note:'',barcode:wine.barcode||'',profile:entry?.tastingProfile||[0,0,0,0],notes:entry?.tastingNotes||[],id:context.id,date:context.date});
}
