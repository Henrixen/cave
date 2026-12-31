import {regionalVintageAssessment} from '../lib/regional-vintage';
import type {Wine} from './data';
export default function RegionalVintageBadge({wine}:{wine:Partial<Wine>}){
 if(!wine.vintage)return null;const rating=regionalVintageAssessment(wine);
 if(!rating)return <span className="regional-vintage-unavailable">{wine.vintage} · regional årgangsvurdering mangler</span>;
 const left=(rating.score-1)/9*100;
 return <span className={'regional-vintage vintage-grade-'+rating.grade} title={'Vinmonopolet: '+rating.region+' · '+rating.label+' · '+rating.year+'. Regional årgangsvurdering, ikke rating av denne vinen.'}>
 <span className="regional-vintage-caption">{rating.year} · {rating.region} · {rating.label}</span><span className="regional-vintage-row"><span className="regional-vintage-scale" role="meter" aria-label="Regional årgangsvurdering fra Vinmonopolet" aria-valuemin={1} aria-valuemax={10} aria-valuenow={rating.score} aria-valuetext={rating.display+' av 10, '+rating.region+', '+rating.year}><i style={{left:left+'%'}}/></span><strong>{rating.display}<small>poeng</small></strong></span><span className="regional-vintage-note">Regional årgang · Vinmonopolet</span></span>
}
