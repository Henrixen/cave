import {ScanLine,Search} from 'lucide-react';
export default function ScanProgress({photo,title='Finner vinen',detail='Søker i vinkildene dine',compact=false}:{photo?:string;title?:string;detail?:string;compact?:boolean}){
 return <div className={'scan-progress-card '+(compact?'is-compact':'')} role="status" aria-live="polite"><div className={'scan-progress-visual '+(photo?'has-label':'')} aria-hidden="true">{photo?<img src={photo} alt=""/>:compact?<Search size={22}/>:<ScanLine size={30}/>}<i/></div><div className="scan-progress-copy"><strong>{title}<span className="scan-progress-dots" aria-hidden="true"><i/><i/><i/></span></strong><p>{detail}</p><div className="scan-progress-track" aria-hidden="true"><i/></div></div></div>
}
