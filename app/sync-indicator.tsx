import {Database,RefreshCw,CloudOff} from 'lucide-react';
export default function SyncIndicator({status,loaded}:{status:string;loaded:boolean}){
 const synced=loaded&&status==='Synkronisert',failed=/feil|ikke/i.test(status),label=synced?'Samlingen er synkronisert':failed?'Samlingen er ikke synkronisert':status;
 return <span className={'sync-indicator '+(synced?'is-synced':failed?'is-offline':'is-pending')} role="status" aria-label={label} title={label}>{synced?<Database size={13}/>:failed?<CloudOff size={13}/>:<RefreshCw size={13}/>}<span>Supabase</span></span>
}
