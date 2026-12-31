import {vintageCharts,matchesVintageStyle,vintageGrade} from '../app/vintage-data';
import {countryID,countryLabels} from './cellar-statistics';
import {canonicalRegion} from './cellar-map';
import type {Wine} from '../app/data';
export function regionalVintageAssessment(wine:Partial<Wine>){
 const year=wine.vintage;if(!year||!Number.isInteger(year))return null;
 const id=countryID(wine.country||'');const full={name:'',producer:'',region:'',appellation:'',country:'',type:'',...wine} as Wine;
 full.country=(id?countryLabels[id]:undefined)||full.country;full.region=canonicalRegion(full.region,full.appellation);
 if(full.country==='Storbritannia')full.country='England';
 const candidates=vintageCharts.filter(c=>matchesVintageStyle(full,c));
 // Never silently choose the left bank, red wine, or a neighbouring region.
 if(candidates.length!==1)return null;
 const chart=candidates[0],rating=chart.ratings.find(r=>r.year===year);
 if(!rating||rating.score===null||rating.low===null||rating.high===null)return null;
 return {year,region:chart.region,label:chart.label,source:chart.source,display:rating.display,score:rating.score,low:rating.low,high:rating.high,grade:vintageGrade(rating.score)};
}
