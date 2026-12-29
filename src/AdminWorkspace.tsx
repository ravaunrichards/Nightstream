import { useEffect, useState } from 'react'
import { AlertTriangle, CheckCircle2, ShieldCheck, Users, Video, MessageCircle, Radio, RefreshCw, XCircle } from 'lucide-react'
import { supabase } from './lib/supabase'

type Report = { id:string; category:string; details:string; status:string; reporter_id:string; target_user_id:string|null; room_id:string|null; media_id:string|null; created_at:string }
type Creator = { user_id:string; category:string|null; intro:string; creator_status:string; created_at:string }
type Media = { id:string; owner_id:string; title:string; media_type:string; audience:string; moderation_state:string; object_key:string; created_at:string; url?:string|null }
type Room = { id:string; title:string; host_id:string; status:string; started_at:string|null }
type Participant = { room_id:string; user_id:string; role:string; state:string; can_publish:boolean }
type ChatMessage = { id:string; room_id:string; sender_id:string; body:string; moderation_state:string; created_at:string }

async function action(name:string,body:Record<string,unknown>) {
 if(!supabase)throw new Error('Nightstream backend is unavailable.')
 const {data,error}=await supabase.functions.invoke(name,{body})
 if(error)throw new Error(error.message)
 if(data?.error)throw new Error(String(data.error))
 return data
}

export default function AdminWorkspace() {
 const [reports,setReports]=useState<Report[]>([])
 const [creators,setCreators]=useState<Creator[]>([])
 const [media,setMedia]=useState<Media[]>([])
 const [rooms,setRooms]=useState<Room[]>([])
 const [participants,setParticipants]=useState<Participant[]>([])
 const [messages,setMessages]=useState<ChatMessage[]>([])
 const [busy,setBusy]=useState(false)
 const [error,setError]=useState('')
 const [notice,setNotice]=useState('')
 async function load() {
  if(!supabase)return
  setError('')
  const [r,c,m,ro,p,ch]=await Promise.all([
   supabase.from('nightstream_reports').select('id,category,details,status,reporter_id,target_user_id,room_id,media_id,created_at').order('created_at',{ascending:false}).limit(100),
   supabase.from('nightstream_creator_profiles').select('user_id,category,intro,creator_status,created_at').in('creator_status',['pending','approved','suspended']).order('created_at',{ascending:true}).limit(100),
   supabase.from('nightstream_media').select('id,owner_id,title,media_type,audience,moderation_state,object_key,created_at').in('moderation_state',['pending','rejected']).order('created_at',{ascending:true}).limit(100),
   supabase.from('nightstream_live_rooms').select('id,title,host_id,status,started_at').in('status',['initializing','live']).order('started_at',{ascending:false}).limit(100),
   supabase.from('nightstream_live_participants').select('room_id,user_id,role,state,can_publish').in('state',['connected','approved']).limit(300),
   supabase.from('nightstream_chat_messages').select('id,room_id,sender_id,body,moderation_state,created_at').in('moderation_state',['visible','hidden']).order('created_at',{ascending:false}).limit(100),
  ])
  const errors=[r.error,c.error,m.error,ro.error,p.error,ch.error].filter(Boolean)
  if(errors.length)setError(errors.map(item=>item?.message).join(' · '))
  setReports((r.data??[]) as Report[])
  setCreators((c.data??[]) as Creator[])
  const mediaRows=await Promise.all((m.data??[]).map(async(item:any)=>{
   const {data}=await supabase!.storage.from('nightstream-media').createSignedUrl(item.object_key,600)
   return {...item,url:data?.signedUrl??null}
  }))
  setMedia(mediaRows as Media[])
  setRooms((ro.data??[]) as Room[])
  setParticipants((p.data??[]) as Participant[])
  setMessages((ch.data??[]) as ChatMessage[])
 }
 useEffect(()=>{void load()},[])
 async function run(body:Record<string,unknown>,functionName='nightstream-admin-control') {
  setBusy(true);setError('');setNotice('')
  try{await action(functionName,body);setNotice('Nightstream administration action completed.');await load()}
  catch(e){setError(e instanceof Error?e.message:'Administration action failed.')}
  finally{setBusy(false)}
 }
 const roomTitle=(id:string)=>rooms.find(room=>room.id===id)?.title||id.slice(0,8)
 return <section className="section-page member-workspace admin-workspace">
  <div className="section-title"><div><p className="eyebrow">OWNER-ONLY CONTROL CENTRE</p><h1>Administrator</h1><p className="muted">Owner super-admin access is unrestricted. Member access remains 18+ gated. Every moderation operation is recorded in the Nightstream audit log.</p></div><button className="secondary" onClick={()=>void load()} disabled={busy}><RefreshCw size={15}/> Refresh queues</button></div>
  {error&&<p className="error">{error}</p>}{notice&&<p className="notice">{notice}</p>}
  <div className="admin-stats"><div><b>{rooms.length}</b><span>Active rooms</span></div><div><b>{reports.filter(item=>item.status==='open'||item.status==='reviewing').length}</b><span>Open reports</span></div><div><b>{creators.length}</b><span>Creator applications</span></div><div><b>{media.length}</b><span>Media awaiting review</span></div></div>
  <div className="panel"><div className="panel-heading"><h2><AlertTriangle size={19}/> Safety reports</h2><span className="live-count">{reports.length}</span></div>{reports.length===0?<p className="muted">No reports have been submitted.</p>:reports.map(item=><article className="admin-review-card" key={item.id}><div><b>{item.category}</b><span className="status-chip">{item.status}</span></div><p>{item.details}</p><small>Reporter {item.reporter_id.slice(0,8)} · {new Date(item.created_at).toLocaleString()}</small><div className="admin-actions"><button className="secondary compact" disabled={busy||item.status==='resolved'} onClick={()=>void run({action:'review-report',reportId:item.id,status:'reviewing'})}>Mark reviewing</button><button className="primary compact" disabled={busy||item.status==='resolved'} onClick={()=>void run({action:'review-report',reportId:item.id,status:'resolved'})}><CheckCircle2 size={14}/> Resolve</button><button className="danger compact" disabled={busy||item.status==='dismissed'} onClick={()=>void run({action:'review-report',reportId:item.id,status:'dismissed'})}><XCircle size={14}/> Dismiss</button></div></article>)}</div>
  <div className="panel"><div className="panel-heading"><h2><Users size={19}/> Creator applications</h2><span className="live-count">{creators.length}</span></div>{creators.length===0?<p className="muted">No pending creator applications.</p>:creators.map(item=><article className="admin-review-card" key={item.user_id}><div><b>Member {item.user_id.slice(0,8)}</b><span className="status-chip">{item.creator_status} · {item.category||'creator'}</span></div><p>{item.intro||'No introduction provided.'}</p><small>{new Date(item.created_at).toLocaleString()}</small><div className="admin-actions">{item.creator_status==='approved'?<button className="danger compact" disabled={busy} onClick={()=>void run({action:'review-creator',userId:item.user_id,status:'suspended'})}>Suspend</button>:<button className="primary compact" disabled={busy} onClick={()=>void run({action:'review-creator',userId:item.user_id,status:'approved'})}><CheckCircle2 size={14}/> {item.creator_status==='suspended'?'Reinstate':'Approve'}</button>}</div></article>)}</div>
  <div className="panel"><div className="panel-heading"><h2><Video size={19}/> Media moderation</h2><span className="live-count">{media.length}</span></div>{media.length===0?<p className="muted">No media is waiting for review.</p>:<div className="member-grid">{media.map(item=><article className="member-card media-item" key={item.id}>{item.url&&(item.media_type==='video'?<video src={item.url} controls preload="metadata"/>:<img src={item.url} alt={item.title}/>)}<h3>{item.title}</h3><small>Owner {item.owner_id.slice(0,8)} · {item.audience}</small><div className="admin-actions"><button className="primary compact" disabled={busy} onClick={()=>void run({action:'review-media',mediaId:item.id,status:'approved'})}>Approve</button><button className="danger compact" disabled={busy} onClick={()=>void run({action:'review-media',mediaId:item.id,status:'rejected'})}>Reject</button></div></article>)}</div>}</div>
  <div className="panel"><div className="panel-heading"><h2><Radio size={19}/> Live room operations</h2><span className="live-count">{rooms.length}</span></div>{rooms.length===0?<p className="muted">No active rooms.</p>:rooms.map(room=><article className="admin-review-card" key={room.id}><div><b>{room.title}</b><span className="status-chip">{room.status}</span></div><small>Host {room.host_id.slice(0,8)} · {participants.filter(p=>p.room_id===room.id&&p.state==='connected').length} connected</small><div className="admin-actions"><button className="danger compact" disabled={busy} onClick={()=>void run({action:'end',roomId:room.id},'nightstream-room-control')}>End room</button></div>{participants.filter(p=>p.room_id===room.id&&p.state==='connected'&&p.role!=='host').map(p=><div className="participant-row" key={p.user_id}><span>{p.role} · {p.user_id.slice(0,8)}</span><button className="secondary compact" disabled={busy} onClick={()=>void run({action:'remove-participant',roomId:room.id,userId:p.user_id})}>Remove participant</button></div>)}</article>)}</div>
  <div className="panel"><div className="panel-heading"><h2><MessageCircle size={19}/> Chat moderation</h2><span className="live-count">{messages.length}</span></div>{messages.length===0?<p className="muted">No visible chat messages are available for review.</p>:messages.map(item=><article className="admin-review-card" key={item.id}><p>{item.body}</p><small>{roomTitle(item.room_id)} · sender {item.sender_id.slice(0,8)} · {new Date(item.created_at).toLocaleString()}</small><div className="admin-actions">{item.moderation_state==='hidden'?<button className="primary compact" disabled={busy} onClick={()=>void run({action:'moderate-chat',messageId:item.id,status:'visible'})}>Restore</button>:<><button className="secondary compact" disabled={busy} onClick={()=>void run({action:'moderate-chat',messageId:item.id,status:'hidden'})}>Hide</button><button className="danger compact" disabled={busy} onClick={()=>void run({action:'moderate-chat',messageId:item.id,status:'removed'})}>Remove</button></>}</div></article>)}</div>
  <p className="muted admin-footnote"><ShieldCheck size={15}/> Administrator actions are server-authorized and audited. The browser cannot grant itself administrator status.</p>
 </section>
}
