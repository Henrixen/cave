import type {Wine,State} from "../app/data";
export function recordCellar(state:State,wine:Wine,record:{mode:"in"|"out"|"adjust";qty:number;location:string;rating:number;note:string;barcode:string;profile:number[];notes:string[];id:string;date:string}):State{
 if(record.profile.length!==4||record.profile.some(n=>!Number.isInteger(n)||n<0||n>5)||!Number.isFinite(record.rating)||record.rating<0||record.rating>5)throw Error("Kontroller smaksprofil og vurdering");
 const current=state.inventory.find(e=>e.id===wine.id),old=current?.qty||0;
 const qty=record.mode==="adjust"?record.qty:record.mode==="out"?old-record.qty:old+record.qty;
 if(!Number.isInteger(record.qty)||record.qty<(record.mode==="adjust"?0:1)||qty<0)throw Error("Kontroller antall flasker");
 const personal=record.mode==="out"?{tastingProfile:record.profile.slice(0,4),tastingNotes:[...record.notes]}:{};
 const updatedWine={...wine,barcode:record.barcode.trim()||wine.barcode};
 // Retain the profile even after the last bottle has been taken out.
 return {...state,custom:[...state.custom.filter(w=>w.id!==wine.id),updatedWine],inventory:[...state.inventory.filter(e=>e.id!==wine.id),{...current,id:wine.id,qty,location:record.location,rating:record.rating,note:record.note||current?.note||"",added:current?.added||record.date.slice(0,10),...personal}],history:[{id:record.id,wineId:wine.id,name:wine.name,vintage:wine.vintage,delta:qty-old,date:record.date,reason:record.mode==="out"?"Drukket / tatt ut":record.mode==="in"?"Lagt til":"Justert",rating:record.rating,note:record.note,...personal},...state.history]};
}
export function patchWine(state:State,wine:Wine,patch:Partial<Wine>):State{
 const current=state.custom.find(w=>w.id===wine.id)||wine;
 const next={...current,...patch,id:wine.id,editedFields:[...new Set([...(current.editedFields||[]),...Object.keys(patch).filter(key=>key!=="id")])]};
 const year=new Date().getFullYear();
 if(!next.name.trim()||!next.producer.trim())throw Error("Fyll inn vin og produsent");
 if(!Number.isInteger(next.vintage)||next.vintage<0||next.vintage>year||!Number.isFinite(next.price||0)||(next.price||0)<0)throw Error("Kontroller årgang og pris");
 for(const value of [next.drinkFrom,next.drinkTo])if(!Number.isInteger(value)||value<0||value>2200)throw Error("Kontroller drikkevindu");
 if(next.drinkFrom&&next.drinkTo&&next.drinkTo<next.drinkFrom)throw Error("Til-år må være etter fra-år");
 if(state.custom.some(w=>w.id!==wine.id&&w.name.trim().toLowerCase()===next.name.trim().toLowerCase()&&w.producer.trim().toLowerCase()===next.producer.trim().toLowerCase()&&w.vintage===next.vintage))throw Error("Denne vinen og årgangen finnes allerede");
 return {...state,custom:[...state.custom.filter(w=>w.id!==wine.id),next]};
}
