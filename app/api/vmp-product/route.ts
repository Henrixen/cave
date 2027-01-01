import {getUser,allowedToUseAPI} from '../../../lib/supabase-server';
import {vinmonopoletOwner} from '../../../lib/vinmonopolet';
import {publicVinmonopoletProduct} from '../../../lib/vmp-retail';
export const runtime='nodejs';
const reply=(data:unknown,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store'}});
export async function GET(request:Request){
 const user=await getUser(request);if(!user)return reply({error:'Logg inn på nytt.'},401);
 if(!allowedToUseAPI(user.email)||!vinmonopoletOwner(user.email))return reply({error:'Ingen tilgang til Vinmonopolet.'},403);
 const url=new URL(request.url),id=url.searchParams.get('id')||'';if(!/^\d{1,12}$/.test(id))return reply({error:'Ugyldig varenummer.'},400);
 try{return reply({match:await publicVinmonopoletProduct(id,url.searchParams.get('force')==='1')})}catch{return reply({error:'Kunne ikke hente produkt og pris fra Vinmonopolets produktside. Prøv igjen senere.'},502)}
}
