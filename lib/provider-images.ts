import type {Wine} from "../app/data";
// WineVery's public product pages use /wine-images/<stable numeric WineVery ID>.
// Never infer this ID from a name or reuse an ID from another provider.
export function wineveryImageURL(id:string){return /^\d{1,16}$/.test(id)?"https://www.winevery.com/wine-images/"+id:undefined}
export function preferredWineImage(wine:Partial<Wine>){
 if(wine.imageChoice?.kind==="url"&&wine.bottleImage)return wine.bottleImage;
 const source=[...(wine.sources||[]),...(wine.external?[wine.external]:[])].find(s=>s.provider==="winevery"&&wineveryImageURL(s.id));
 const image=source&&wineveryImageURL(source.id),existing=wine.bottleImage;
 return image&&(!existing||existing.startsWith("https://bilder.vinmonopolet.no/"))?image:existing||image;
}
