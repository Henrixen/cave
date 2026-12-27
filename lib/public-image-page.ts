import {lookup} from "node:dns/promises";
import https from "node:https";
import {publicImageURL} from "./image-choice";
export function publicIPv4(address:string){const p=address.split('.').map(Number);if(p.length!==4||p.some(n=>!Number.isInteger(n)||n<0||n>255))return false;const [a,b,c]=p;return !(a===0||a===10||a===127||a>=224||a===169&&b===254||a===172&&b>=16&&b<=31||a===192&&(b===168||b===0)||a===100&&b>=64&&b<=127||a===198&&(b===18||b===19||b===51&&c===100)||a===203&&b===0&&c===113);}
export async function readPublicImagePage(input:string,download=false){
 let current=publicImageURL(input);if(!current)throw Error('Bruk en offentlig HTTPS-lenke.');const deadline=Date.now()+10000;
 for(let redirects=0;redirects<4;redirects++){
  const url=new URL(current);let timer:ReturnType<typeof setTimeout>|undefined;
  const addresses=await Promise.race([lookup(url.hostname,{all:true,family:4}),new Promise<never>((_,reject)=>{timer=setTimeout(()=>reject(Error('Nettadressen svarte ikke.')),Math.max(1,Math.min(3000,deadline-Date.now())))})]).finally(()=>clearTimeout(timer));
  if(!addresses.length||addresses.some(a=>!publicIPv4(a.address)))throw Error('Lenken må vise til en offentlig nettside.');
  const response=await new Promise<{redirect?:string;html?:string;image?:boolean;data?:string;type?:string}>((resolve,reject)=>{
   let done=false;const finish=(value:any,error?:Error)=>{if(done)return;done=true;clearTimeout(timeout);error?reject(error):resolve(value)};
   const request=https.get(url,{family:4,lookup:(_host,_options,callback)=>callback(null,addresses[0].address,4),headers:{Accept:'text/html,image/jpeg,image/png,image/webp,image/gif','Accept-Encoding':'identity','User-Agent':'CaveWineCellar/1.0'}},res=>{
    const status=res.statusCode||0,type=(res.headers['content-type']||'').toLowerCase();
    if([301,302,303,307,308].includes(status)&&res.headers.location){finish({redirect:new URL(res.headers.location!,url).href});res.destroy();return}
    if(status<200||status>=300){finish(null,Error('Nettsiden kunne ikke åpnes. Bruk en direkte bildelenke eller last opp bildet.'));res.destroy();return}
    const imageType=/^image\/(?:jpeg|png|webp)(?:;|$)/.test(type);
    if(imageType&&!download){finish({image:true});res.destroy();return}
    if(download&&!imageType){finish(null,Error('Velg en direkte JPEG-, PNG- eller WebP-bildelenke, eller last opp bildet.'));res.destroy();return}
    if(!imageType&&!type.includes('text/html')&&!type.includes('application/xhtml')){finish(null,Error('Fant ikke en nettside eller et støttet bilde.'));res.destroy();return}
    const chunks:Buffer[]=[];let size=0;res.on('data',(chunk:Buffer)=>{size+=chunk.length;if(size>(imageType?3000000:1500000)){finish(null,Error('Bildet eller nettsiden er for stor. Last opp et mindre bilde.'));res.destroy()}else chunks.push(chunk)});res.on('end',()=>finish(imageType?{image:true,data:Buffer.concat(chunks).toString('base64'),type:type.split(';')[0]}:{html:Buffer.concat(chunks).toString('utf8')}));res.on('error',e=>finish(null,e));
   });
   const timeout=setTimeout(()=>{finish(null,Error('Nettsiden svarte ikke i tide.'));request.destroy()},Math.max(1,deadline-Date.now()));request.on('error',e=>finish(null,e));
  });
  if(response.redirect){current=publicImageURL(response.redirect);if(!current)throw Error('Omdirigeringen er ikke en offentlig HTTPS-lenke.');continue}
  return {url:current,...response};
 }
 throw Error('For mange omdirigeringer. Bruk en direkte bildelenke.');
}
