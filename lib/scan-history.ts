export type ScanRecord={id:string;date:string;query:string;mode:"in"|"out"|"wish";kind:"label"|"barcode"|"menu"|"receipt";vintage:number;photo?:string;name?:string;producer?:string;type?:string;region?:string;country?:string;confirmed?:boolean};
export function upsertScan(records:ScanRecord[],record:ScanRecord):ScanRecord[]{return [record,...records.filter(x=>x.id!==record.id)].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,150)}
export async function scanThumbnail(image:string):Promise<string>{
 if(!image.startsWith("data:image/"))return "";
 const img=new Image();await new Promise<void>((resolve,reject)=>{img.onload=()=>resolve();img.onerror=()=>reject(Error("Bilde kunne ikke åpnes"));img.src=image});
 const c=document.createElement("canvas"),scale=Math.min(1,280/img.width,360/img.height);c.width=Math.max(1,Math.round(img.width*scale));c.height=Math.max(1,Math.round(img.height*scale));c.getContext("2d")!.drawImage(img,0,0,c.width,c.height);return c.toDataURL("image/jpeg",.65);
}
