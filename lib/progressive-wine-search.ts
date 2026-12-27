import type {Provider,WineMatch} from "../app/wine-data";
export async function progressiveWineSearch(providers:Provider[],query:string,page:number,fetcher:(url:string)=>Promise<Response>,onChunk:(matches:WineMatch[],hasNext:boolean)=>void){
 let success=0;const failures:string[]=[];
 await Promise.all(providers.map(async provider=>{
  try{const response=await fetcher('/api/wine-data?op=search&page='+page+'&provider='+provider+'&q='+encodeURIComponent(query));const data=await response.json();if(!response.ok)throw Error(data.error||'Søket mislyktes.');success++;onChunk(data.matches||[],!!data.hasNext)}catch(e){failures.push(e instanceof Error?e.message:'Søket mislyktes.')}
 }));
 if(!success)throw Error(failures[0]||'Ingen database svarte. Prøv igjen.');
}
