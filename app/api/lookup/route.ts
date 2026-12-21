import {adminClient} from "../../../lib/supabase-server";
import {normalizedGTIN,normalizeVMP,vinmonopoletOwner} from "../../../lib/vinmonopolet";
import {getUser,allowedToUseAPI,logUsage} from "../../../lib/supabase-server";
export const dynamic="force-dynamic";
export async function GET(request:Request){
 const user=await getUser(request);
 if(!user)return Response.json({error:"Du må være innlogget for eksterne oppslag."},{status:401});
 if(!allowedToUseAPI(user.email))return Response.json({error:"Eksterne oppslag er ikke aktivert for denne kontoen."},{status:403});
 const code=new URL(request.url).searchParams.get("code")||"";
 if(!/^\d{8,14}$/.test(code))return Response.json({error:"Oppgi en gyldig numerisk strekkode."},{status:400});
 if(vinmonopoletOwner(user.email)&&process.env.VINMONOPOLET_API_KEY){
  const admin=adminClient();
  if(admin){
   const r=await admin.from("cave_vmp_products").select("raw_product").eq("user_id",user.id).contains("gtins",[normalizedGTIN(code)]).limit(2);
   if(!r.error&&r.data?.length===1){const match=normalizeVMP(r.data[0].raw_product);if(match)return Response.json({found:true,name:match.name,producer:match.producer,source:"Vinmonopolet",match},{headers:{"Cache-Control":"private, no-store"}})}
   // Ambiguous GTINs are never silently assigned to a product.
   if(!r.error&&r.data&&r.data.length>1)return Response.json({found:false,notice:"Strekkoden tilhører flere produkter. Søk på navn."},{headers:{"Cache-Control":"private, no-store"}});
  }
 }
 const started=performance.now();
 try{
 const r=await fetch("https://world.openfoodfacts.org/api/v2/product/"+code+".json?fields=code,product_name,brands,origins,categories_tags",{
 headers:{"User-Agent":"CaveWineCellar/1.0","Accept":"application/json"},signal:AbortSignal.timeout(6000)
 });
 await logUsage(user.id,"openfoodfacts","barcode",r.status,performance.now()-started);
 if(r.status===404)return Response.json({found:false});
 if(!r.ok)throw new Error("Lookup failed");
 const data=await r.json() as any;
 if(!data.product?.product_name)return Response.json({found:false});
 return Response.json({found:true,name:String(data.product.product_name),producer:String(data.product.brands||""),origin:String(data.product.origins||""),source:"https://world.openfoodfacts.org/product/"+code});
 }catch{await logUsage(user.id,"openfoodfacts","barcode",null,performance.now()-started);return Response.json({error:"Kunne ikke nå Open Food Facts. Bruk vinsøk eller manuell registrering."},{status:503})}
}
