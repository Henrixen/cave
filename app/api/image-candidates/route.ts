import {getUser,allowedToUseAPI} from "../../../lib/supabase-server";
import {readPublicImagePage} from "../../../lib/public-image-page";
import {pageImageCandidates,publicImageURL} from "../../../lib/image-choice";
export const runtime='nodejs';export const dynamic='force-dynamic';export const maxDuration=15;
const limits=new Map<string,{count:number;until:number}>();
const reply=(value:unknown,status=200)=>Response.json(value,{status,headers:{'Cache-Control':'private, no-store'}});
export async function POST(req:Request){
 const user=await getUser(req);if(!user)return reply({error:'Logg inn på nytt.'},401);if(!allowedToUseAPI(user.email))return reply({error:'Ingen tilgang.'},403);
 if(!req.headers.get('content-type')?.startsWith('application/json'))return reply({error:'Ugyldig forespørsel.'},415);
 const body=await req.text();if(body.length>6000)return reply({error:'Lenken er for lang.'},413);
 let url:string,download=false;try{const input=JSON.parse(body);url=input.url;download=input.op==="download";if(typeof url!=='string'||!publicImageURL(url))throw Error()}catch{return reply({error:'Bruk en offentlig HTTPS-lenke.'},400)}
 const now=Date.now(),limit=limits.get(user.id);if(limit&&limit.until>now&&limit.count>=12)return reply({error:'Vent litt før du henter flere nettsider.'},429);limits.set(user.id,{count:limit&&limit.until>now?limit.count+1:1,until:limit&&limit.until>now?limit.until:now+60000});if(limits.size>1000)for(const [key,value] of limits)if(value.until<now)limits.delete(key);
 try{const page=await readPublicImagePage(url,download);if(download)return page.image&&page.data?reply({image:"data:"+page.type+";base64,"+page.data,source:page.url}):reply({error:"Bildet kunne ikke lastes ned. Last opp filen i stedet."},422);const candidates=page.image?[{url:page.url,source:page.url,title:'Bilde fra lenke',provider:'Nettside'}]:pageImageCandidates(page.html||'',page.url);return reply({candidates,notice:candidates.length?'':'Ingen bilder funnet i sidens metadata. Lim inn bildelenken eller last opp bildet.'})}catch(e){return reply({error:e instanceof Error?e.message:'Kunne ikke åpne lenken.'},422)}
}
