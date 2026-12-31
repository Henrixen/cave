import {regions} from '../app/data';
import type {Wine} from '../app/data';
export const geographyKey=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[’`]/g,"'").replace(/[-–—]/g,' ').replace(/\s+/g,' ').trim();
const placeKey=(s:string)=>geographyKey(s).replace(/\b(aoc|aop|docg|doc|igt|ava)\b/g,'').replace(/\b(premier|1er|grand|cru|classe|superieur|superieure)\b/g,'').replace(/\s+/g,' ').trim();
const bordeaux:Record<string,string>={
 'bordeaux':'','medoc':'Médoc','haut medoc':'Haut-Médoc','saint emilion':'Saint-Émilion','st emilion':'Saint-Émilion',
 'pomerol':'Pomerol','lalande de pomerol':'Lalande-de-Pomerol','margaux':'Margaux','pauillac':'Pauillac','saint julien':'Saint-Julien','saint estephe':'Saint-Estèphe',
 'moulis':'Moulis','moulis en medoc':'Moulis','listrac medoc':'Listrac-Médoc','graves':'Graves','pessac leognan':'Pessac-Léognan','sauternes':'Sauternes','barsac':'Barsac',
 'fronsac':'Fronsac','canon fronsac':'Canon-Fronsac','entre deux mers':'Entre-deux-Mers','cotes de bourg':'Côtes de Bourg','blaye cotes de bordeaux':'Blaye Côtes de Bordeaux','cotes de blaye':'Côtes de Blaye',
 'castillon cotes de bordeaux':'Castillon Côtes de Bordeaux','francs cotes de bordeaux':'Francs Côtes de Bordeaux','cadillac cotes de bordeaux':'Cadillac Côtes de Bordeaux'};
const aliases:Record<string,string>={burgund:'Bourgogne',burgundy:'Bourgogne',piedmont:'Piemonte',tuscany:'Toscana','rhone valley':'Rhône',rhone:'Rhône','sonoma county':'Sonoma','sonoma valley':'Sonoma','napa valley':'Napa'};
// Geography is derived from location fields, never from the wine's name or grapes.
export function wineGeography(w:Pick<Partial<Wine>,'region'|'appellation'>){
 const original=(w.region||'').trim(),app=(w.appellation||'').trim(),r=placeKey(original),a=placeKey(app);
 let region=aliases[geographyKey(original)]||regions.find(x=>geographyKey(x.name)===geographyKey(original))?.name||original;
 if(r in bordeaux)region='Bordeaux';
 else if(r==='santenay')region='Bourgogne';
 else if(!aliases[geographyKey(original)]){const parent=regions.find(x=>x.appellations.some(p=>placeKey(p)===r));if(parent)region=parent.name}
 if(!region){if(a in bordeaux)region='Bordeaux';else region=regions.find(x=>x.appellations.some(p=>placeKey(p)===a))?.name||''}
 if(geographyKey(region)==='california'&&/sonoma/i.test(app))region='Sonoma';
 if(geographyKey(region)==='california'&&/napa/i.test(app))region='Napa';
 let subregion='';
 if(region==='Bordeaux')subregion=(a in bordeaux?bordeaux[a]:undefined)||(r in bordeaux?bordeaux[r]:undefined)||app;
 else subregion=app||((region!==original&&!aliases[geographyKey(original)])?original:'');
 if(placeKey(subregion)===placeKey(region))subregion='';
 return {region:region||'Ukjent region',subregion:subregion||'Ikke oppgitt'};
}
export const sameGeography=(a:string,b:string)=>geographyKey(a)===geographyKey(b);
