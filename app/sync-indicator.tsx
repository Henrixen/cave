import {Check,RefreshCw,CloudOff} from 'lucide-react';
export default function SyncIndicator({status,loaded}:{status:string;loaded:boolean}){
 const synced=loaded&&status==='Synkronisert',failed=/feil|ikke/i.test(status),label=synced?'Samlingen er synkronisert':failed?'Samlingen er ikke synkronisert':status;
 return <span className={'sync-indicator '+(synced?'is-synced':failed?'is-offline':'is-pending')} role="status" aria-label={label} title={label}>{synced?<Check size={15}/>:failed?<CloudOff size={15}/>:<RefreshCw size={15}/>}</span>
}
