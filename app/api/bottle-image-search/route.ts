import {getUser,allowedToUseAPI,adminClient} from '../../../lib/supabase-server';
import {imageSearchRequest,webImageCandidates,type ImageSearchWine} from '../../../lib/web-bottle-images';
import {wineImageQuery,type ImageCandidate} from '../../../lib/image-choice';
export const runtime='nodejs';export const dynamic='force-dynamic';export const maxDuration=60;
const reply=(body:unknown,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'private, no-store'}});
const cache=new Map<string,{until:number;candidates:ImageCandidate[]}>(),running=new Map<string,Promise<ImageCandidate[]>>();
export async function POST(req:Request){
 const user=await getUser(req);if(!user)return reply({error:'Logg inn på nytt.'},401);if(!allowedToUseAPI(user.email))return reply({error:'Ingen tilgang.'},403);
 if(!req.headers.get('content-type')?.startsWith('application/json'))return reply({error:'Ugyldig forespørsel.'},415);
 const text=await req.text();if(text.length>1800)return reply({error:'Søket er for langt.'},413);
 let wine:ImageSearchWine;
 try{const input=JSON.parse(text);if(typeof input.name!=='string'||!input.name.trim()||input.name.length>250||typeof input.producer!=='string'||input.producer.length>160)throw Error();wine={name:input.name.trim(),producer:input.producer.trim(),vintage:Number.isInteger(input.vintage)&&input.vintage>=1900&&input.vintage<=new Date().getFullYear()?input.vintage:undefined}}catch{return reply({error:'Vinnavn og produsent mangler.'},400)}
 const key=user.id+':'+wineImageQuery(wine).toLowerCase(),cached=cache.get(key);if(cached&&cached.until>Date.now())return reply({candidates:cached.candidates,cached:true});
 const secret=process.env.OPENAI_API_KEY;if(!secret)return reply({error:'Nettsøk etter bilder krever OPENAI_API_KEY, samme nøkkel som etikettlesingen.',code:'missing_api_key'},503);
 const admin=adminClient();if(!admin)return reply({error:'Servertilkoblingen mangler. Kan ikke kontrollere søkeforbruk.'},503);
 let pending=running.get(key);
 if(!pending){
  // Daily budget is recorded before a paid request, also across server restarts.
  pending=(async()=>{
   const since=new Date().toISOString().slice(0,10)+'T00:00:00.000Z';
   const count=await admin.from('cave_api_usage_log').select('id',{head:true,count:'exact'}).eq('user_id',user.id).eq('provider','other').eq('operation','other').gte('created_at',since);
   if(count.error)throw Error('Kunne ikke kontrollere søkeforbruket.');if((count.count||0)>=10)throw Error('Dagens grense på 10 nettsøk etter bilder er nådd. Lagrede forslag kan fortsatt brukes.');
   const log=await admin.from('cave_api_usage_log').insert({user_id:user.id,provider:'other',operation:'other',credits_used:1}).select('id').single();if(log.error)throw Error('Kunne ikke registrere søket.');
   const response=await fetch('https://api.openai.com/v1/responses',{method:'POST',headers:{Authorization:'Bearer '+secret,'Content-Type':'application/json'},signal:AbortSignal.timeout(50000),body:JSON.stringify(imageSearchRequest(wine,process.env.OPENAI_IMAGE_SEARCH_MODEL||'gpt-6.3-astra'))});
   await admin.from('cave_api_usage_log').update({status_code:response.status}).eq('id',log.data.id);
   const result=await response.json().catch(()=>null);if(!response.ok)throw Error(response.status===429?'Nettsøket nådde API-grensen. Prøv senere.':'Nettsøket er ikke tilgjengelig. Kontroller API-tilgang og at modellen støtter bildesøk.');
   const candidates=webImageCandidates(result);cache.set(key,{candidates,until:Date.now()+(candidates.length?86400000:300000)});if(cache.size>200)cache.delete(cache.keys().next().value!);return candidates;
  })();running.set(key,pending);
 }
 try{const candidates=await pending;return reply({candidates,cached:false,notice:candidates.length?'':'Ingen brukbare nettbilder funnet i dette søket. Prøv uten årgang eller med et kortere vinnavn.'})}catch(e){return reply({error:e instanceof Error?e.message:'Nettsøket mislyktes.'},502)}finally{if(running.get(key)===pending)running.delete(key)}
}
