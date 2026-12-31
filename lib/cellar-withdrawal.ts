import {recordCellar} from './cellar-actions';
import type {Wine,State} from '../app/data';
export type WithdrawalSelection={id:string;qty:number};
export function withdrawWines(state:State,wines:Wine[],selections:WithdrawalSelection[],context:{date:string;id:()=>string}):State{
 if(!selections.length)throw Error('Velg minst én vin.');
 const ids=new Set<string>();
 // Validate the complete batch against current stock before creating any change.
 for(const row of selections){if(ids.has(row.id))throw Error('En vin er valgt flere ganger.');ids.add(row.id);const entry=state.inventory.find(e=>e.id===row.id);if(!wines.some(w=>w.id===row.id)||!entry||!Number.isInteger(row.qty)||row.qty<1||row.qty>entry.qty)throw Error('Beholdningen er endret. Kontroller antallet for hver vin.')}
 return selections.reduce((next,row)=>{const wine=wines.find(w=>w.id===row.id)!,entry=next.inventory.find(e=>e.id===row.id)!;return recordCellar(next,wine,{mode:'out',qty:row.qty,location:entry.location||'',rating:entry.rating||0,note:'',barcode:wine.barcode||'',profile:entry.tastingProfile||[0,0,0,0],notes:entry.tastingNotes||[],date:context.date,id:context.id()})},state);
}
