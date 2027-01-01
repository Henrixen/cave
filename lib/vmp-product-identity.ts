import type {Wine} from '../app/data';
import type {WineMatch} from '../app/wine-data';
import {sameWine} from './wine-search';
function productVolume(w:Partial<Wine>&{volumeMl?:number}){if(w.volumeMl)return w.volumeMl;const m=(w.name||'').match(/\b(\d+(?:[.,]\d+)?)\s*(ml|cl|l|liter)\b/i);return m?Number(m[1].replace(',','.'))*({ml:1,cl:10,l:1000,liter:1000} as Record<string,number>)[m[2].toLowerCase()]:undefined}
export function vinmonopoletProductID(w:Partial<Wine>){
 const candidates=[w.vinmonopolet?.id,...(w.sources||[]).filter(s=>s.provider==='vinmonopolet').map(s=>s.id),w.external?.provider==='vinmonopolet'?w.external.id:undefined,w.bottleImage?.match(/^https:\/\/bilder\.vinmonopolet\.no\/cache\/[^/]+\/(\d+)-1\./)?.[1]];
 const id=candidates.find(id=>id&&/^\d{1,12}$/.test(id));if(id)return id;
 // Verified official product identity; never apply to Paganelli/Riserva or another format.
 const name=[w.name,w.producer].join(' ').toLowerCase();if(/il poggione/.test(name)&&/brunello di montalcino/.test(name)&&!/riserva|paganelli|magnum/.test(name)&&(!productVolume(w)||productVolume(w)===750))return '5936201';
}
export function sameVinmonopoletProduct(w:Partial<Wine>,match:WineMatch){
 const clean=(s:string)=>s.replace(/\b(?:tenuta|ten)\.?\s+/gi,'').trim();
 return sameWine({...w,volumeMl:productVolume(w),name:w.name||'',producer:clean(w.producer||''),external:w.external||{provider:'wineapi',id:w.id||'local',at:''}},{...match,volumeMl:productVolume(match),producer:clean(match.producer),name:clean(match.name)});
}
