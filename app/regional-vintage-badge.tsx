import {vintagePoints} from '../lib/vintage-display';
import {regionalVintageAssessment} from '../lib/regional-vintage';
import type {Wine} from './data';
export default function RegionalVintageBadge({wine}:{wine:Partial<Wine>}){
 if(!wine.vintage)return null;const rating=regionalVintageAssessment(wine);
 if(!rating)return <span className="regional-vintage-unavailable">{wine.vintage} · regional årgangsvurdering mangler</span>;
 const left=rating.score*10;
 return <span className={'regional-vintage vintage-grade-'+rating.grade} title={'Vinmonopolet: '+rating.region+' · '+rating.label+' · '+rating.year+'. Regional årgangsvurdering, ikke rating av denne vinen.'}>
 <span className="regional-vintage-caption">{rating.year} · {rating.region} · {rating.label}</span><span className="regional-vintage-row"><span className="regional-vintage-scale" role="meter" aria-label="Regional årgangsvurdering fra Vinmonopolet" aria-valuemin={0} aria-valuemax={100} aria-valuenow={rating.score*10} aria-valuetext={vintagePoints(rating.display)+' poeng, omregnet fra '+rating.display+' av 10, '+rating.region+', '+rating.year}><i style={{'--vintage-progress':left+'%'} as React.CSSProperties}/><span className="regional-scale-labels" aria-hidden="true"><span>0</span><span>25</span><span>50</span><span>75</span><span>100</span></span></span><strong>{vintagePoints(rating.display)}<small>poeng</small></strong></span><span className="regional-vintage-note">Regional årgang · ×10 fra Vinmonopolets 1–10</span></span>
}
