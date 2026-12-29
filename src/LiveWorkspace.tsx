import { useCallback, useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Mic, MicOff, Radio, RefreshCw, Send, ShieldCheck, Video, X, Users, Flag } from 'lucide-react'
import { Room, RoomEvent, Track } from 'livekit-client'
import { supabase } from './lib/supabase'

type LiveRoom = { id:string; title:string; host_id:string; audience:string; started_at:string|null; room_key?:string; status?:string }
type ChatMessage = { id:string; room_id:string; sender_id:string; body:string; created_at:string }
type GuestRequest = { user_id:string; role:string; state:string; can_publish:boolean }

export default function LiveWorkspace({userId,isAdmin}:{userId:string;isAdmin:boolean}) {
 const [rooms,setRooms]=useState<LiveRoom[]>([])
 const [ownRoom,setOwnRoom]=useState<LiveRoom|null>(null)
 const [activeRoom,setActiveRoom]=useState<LiveRoom|null>(null)
 const [mediaRoom,setMediaRoom]=useState<Room|null>(null)
 const [isHost,setIsHost]=useState(false)
 const [canPublish,setCanPublish]=useState(false)
 const [title,setTitle]=useState('')
 const [hostConsent,setHostConsent]=useState(false)
 const [messages,setMessages]=useState<ChatMessage[]>([])
 const [message,setMessage]=useState('')
 const [busy,setBusy]=useState(false)
 const [cameraOn,setCameraOn]=useState(true)
 const [micOn,setMicOn]=useState(true)
 const [error,setError]=useState('')
 const [notice,setNotice]=useState('')
 const [joinRequests,setJoinRequests]=useState<GuestRequest[]>([])
 const [guestInvites,setGuestInvites]=useState<LiveRoom[]>([])
 const [guestConsentRoomId,setGuestConsentRoomId]=useState<string|null>(null)
 const [showReport,setShowReport]=useState(false)
 const [reportCategory,setReportCategory]=useState('safety')
 const [reportDetails,setReportDetails]=useState('')
 const localVideo=useRef<HTMLVideoElement>(null)
 const remoteVideo=useRef<HTMLVideoElement>(null)
 const audioContainer=useRef<HTMLDivElement>(null)
 const chatEnd=useRef<HTMLDivElement>(null)

 const invoke=useCallback(async(name:string,body:Record<string,unknown>)=>{
  if(!supabase)throw new Error('Nightstream authentication is not configured.')
  const {data,error}=await supabase.functions.invoke(name,{body})
  if(error)throw new Error(error.message)
  if(data?.error)throw new Error(String(data.error))
  return data
 },[])
 const loadRooms=useCallback(async()=>{
  if(!supabase)return
  const {data,error}=await supabase.from('nightstream_live_rooms').select('id,title,host_id,audience,started_at,status').eq('status','live').order('started_at',{ascending:false}).limit(50)
  if(error){setError(error.message);return}
  setRooms((data??[]) as LiveRoom[])
 },[])
 const loadGuestInvites=useCallback(async()=>{
  if(!supabase)return
  const {data,error}=await supabase.from('nightstream_live_participants').select('room_id').eq('user_id',userId).eq('role','guest').eq('state','approved')
  if(error){setError(error.message);return}
  const ids=(data??[]).map((item:any)=>item.room_id)
  if(!ids.length){setGuestInvites([]);return}
  const {data:liveRooms,error:roomError}=await supabase.from('nightstream_live_rooms').select('id,title,host_id,audience,started_at,status').in('id',ids).eq('status','live')
  if(roomError){setError(roomError.message);return}
  setGuestInvites((liveRooms??[]) as LiveRoom[])
 },[userId])
 const loadJoinRequests=useCallback(async(roomId:string)=>{
  if(!supabase)return
  const {data,error}=await supabase.from('nightstream_live_participants').select('user_id,role,state,can_publish').eq('room_id',roomId).eq('state','requested')
  if(error){setError(error.message);return}
  setJoinRequests((data??[]) as GuestRequest[])
 },[])
 useEffect(()=>{void loadRooms();void loadGuestInvites()},[loadRooms,loadGuestInvites])

 useEffect(()=>{
  if(!activeRoom||!supabase)return
  let cancelled=false
  const load=async()=>{
   const {data,error}=await supabase!.from('nightstream_chat_messages').select('id,room_id,sender_id,body,created_at').eq('room_id',activeRoom.id).order('created_at',{ascending:true}).limit(100)
   if(!cancelled){if(error)setError(error.message);else setMessages((data??[]) as ChatMessage[])}
  }
  void load()
  const channel=supabase.channel('nightstream-chat-'+activeRoom.id)
   .on('postgres_changes',{event:'INSERT',schema:'public',table:'nightstream_chat_messages',filter:'room_id=eq.'+activeRoom.id},payload=>{
    const row=payload.new as ChatMessage
    setMessages(previous=>previous.some(item=>item.id===row.id)?previous:[...previous,row])
   }).subscribe()
  return ()=>{cancelled=true;void supabase!.removeChannel(channel)}
 },[activeRoom])

 useEffect(()=>{
  if(activeRoom&&(isHost||isAdmin))void loadJoinRequests(activeRoom.id)
  else setJoinRequests([])
 },[activeRoom,isHost,isAdmin,loadJoinRequests])

 useEffect(()=>{chatEnd.current?.scrollIntoView({behavior:'smooth'})},[messages])

 useEffect(()=>{
  if(!mediaRoom)return
  const attachRemote=(track:any)=>{
   if(track.kind===Track.Kind.Video&&remoteVideo.current)track.attach(remoteVideo.current)
   if(track.kind===Track.Kind.Audio&&audioContainer.current){const element=track.attach();audioContainer.current.appendChild(element)}
  }
  const detachRemote=(track:any)=>{track.detach()}
  mediaRoom.on(RoomEvent.TrackSubscribed,attachRemote)
  mediaRoom.on(RoomEvent.TrackUnsubscribed,detachRemote)
  mediaRoom.remoteParticipants.forEach(participant=>participant.trackPublications.forEach(publication=>{if(publication.track)attachRemote(publication.track)}))
  const localPublication=[...mediaRoom.localParticipant.videoTrackPublications.values()].find(publication=>publication.source===Track.Source.Camera)
  if(localPublication?.track&&localVideo.current)localPublication.track.attach(localVideo.current)
  return ()=>{
   mediaRoom.off(RoomEvent.TrackSubscribed,attachRemote)
   mediaRoom.off(RoomEvent.TrackUnsubscribed,detachRemote)
   mediaRoom.localParticipant.videoTrackPublications.forEach(publication=>publication.track?.detach())
   mediaRoom.remoteParticipants.forEach(participant=>participant.trackPublications.forEach(publication=>publication.track?.detach()))
  }
 },[mediaRoom])

 async function createRoom(){
  if(!title.trim())return setError('Enter a title for your broadcast.')
  if(!hostConsent)return setError('Confirm the host consent before creating a broadcast.')
  setBusy(true);setError('');setNotice('')
  try{
   const data=await invoke('nightstream-room-control',{action:'create',title:title.trim(),audience:'public',consentAccepted:true})
   setOwnRoom(data.room as LiveRoom);setNotice('Your room is ready. Start the broadcast when your camera and microphone are ready.')
   await loadRooms()
  }catch(e){setError(e instanceof Error?e.message:'Unable to create room.')}
  finally{setBusy(false)}
 }
 async function connectToRoom(target:LiveRoom,host:boolean,guest=false){
  setBusy(true);setError('');setNotice('')
  let live:Room|null=null
  try{
   if(host)await invoke('nightstream-room-control',{action:'start',roomId:target.id})
   else if(guest)await invoke('nightstream-room-control',{action:'accept-guest-consent',roomId:target.id,consentAccepted:true})
   else await invoke('nightstream-room-control',{action:'join-public',roomId:target.id})
   const credentials=await invoke('nightstream-livekit-token',{roomId:target.id})
   if(!credentials?.url||!credentials?.token)throw new Error('Nightstream did not return a valid media session.')
   live=new Room({adaptiveStream:true,dynacast:true})
   await live.connect(String(credentials.url),String(credentials.token))
   const publisher=host||guest
   if(publisher){
    const mediaResults=await Promise.allSettled([live.localParticipant.setCameraEnabled(true),live.localParticipant.setMicrophoneEnabled(true)])
    const cameraReady=mediaResults[0].status==='fulfilled',microphoneReady=mediaResults[1].status==='fulfilled'
    if(!cameraReady&&!microphoneReady)throw new Error('Allow camera or microphone access before entering the host/guest stage.')
    setCameraOn(cameraReady);setMicOn(microphoneReady)
    if(host)await invoke('nightstream-room-control',{action:'mark-live',roomId:target.id})
    else await invoke('nightstream-room-control',{action:'mark-connected',roomId:target.id})
   }else{
    await invoke('nightstream-room-control',{action:'mark-connected',roomId:target.id})
   }
   setMediaRoom(live);setActiveRoom(target);setIsHost(host);setCanPublish(publisher);setCameraOn(publisher);setMicOn(publisher)
   setNotice(host?'You are live on Nightstream.':guest?'You joined the approved Nightstream guest stage.':'You joined the Nightstream broadcast.')
   await loadRooms()
   if(host)await loadJoinRequests(target.id)
  }catch(e){
   await live?.disconnect()
   if(host){try{await invoke('nightstream-room-control',{action:'end',roomId:target.id})}catch{/* keep the original failure visible */}}
   setError(e instanceof Error?e.message:'Unable to connect to this broadcast.')
  }finally{setBusy(false)}
 }
 async function requestGuestStage(target:LiveRoom){
  setBusy(true);setError('');setNotice('')
  try{
   await invoke('nightstream-room-control',{action:'request-join',roomId:target.id})
   setNotice('Guest-stage request sent. The host must approve you and you must confirm consent before publishing.')
  }catch(e){setError(e instanceof Error?e.message:'Unable to request guest access.')}
  finally{setBusy(false)}
 }
 async function approveGuest(participantId:string){
  if(!activeRoom)return
  setBusy(true);setError('')
  try{
   await invoke('nightstream-room-control',{action:'approve-guest',roomId:activeRoom.id,participantId,role:'guest',canPublish:true})
   setNotice('Guest approved. They must accept the invitation and confirm consent before joining the stage.')
   await loadJoinRequests(activeRoom.id)
  }catch(e){setError(e instanceof Error?e.message:'Guest approval failed.')}
  finally{setBusy(false)}
 }
 async function acceptGuestInvite(target:LiveRoom){
  await connectToRoom(target,false,true)
  setGuestConsentRoomId(null)
 }
 async function leaveRoom(){
  if(!activeRoom)return
  setBusy(true);setError('')
  try{
   if(isHost||isAdmin)await invoke('nightstream-room-control',{action:'end',roomId:activeRoom.id})
   else await invoke('nightstream-room-control',{action:'leave',roomId:activeRoom.id})
   await mediaRoom?.disconnect();setMediaRoom(null);setActiveRoom(null);setMessages([]);setIsHost(false);setCanPublish(false);setJoinRequests([])
   if(isHost)setOwnRoom(null)
   await loadRooms();await loadGuestInvites()
  }catch(e){setError(e instanceof Error?e.message:'Unable to close the room.')}
  finally{setBusy(false)}
 }
 async function submitReport(event:FormEvent){
  event.preventDefault()
  if(!activeRoom||!supabase)return
  const details=reportDetails.trim()
  if(details.length<10){setError('Please provide at least 10 characters so the moderation team can review the report.');return}
  setBusy(true);setError('');setNotice('')
  const {error}=await supabase.from('nightstream_reports').insert({
   reporter_id:userId,target_user_id:activeRoom.host_id,room_id:activeRoom.id,
   category:reportCategory,details,status:'open',
  })
  if(error)setError(error.message)
  else{setNotice('Your report was sent to Nightstream moderation.');setShowReport(false);setReportDetails('')}
  setBusy(false)
 }
 async function sendMessage(e:FormEvent){
  e.preventDefault()
  const body=message.trim()
  if(!body||!activeRoom||!supabase)return
  setMessage('')
  const {error}=await supabase.from('nightstream_chat_messages').insert({room_id:activeRoom.id,sender_id:userId,body})
  if(error){setMessage(body);setError(error.message)}
 }
 async function toggleCamera(){
  if(!mediaRoom||!canPublish)return
  try{await mediaRoom.localParticipant.setCameraEnabled(!cameraOn);setCameraOn(!cameraOn)}catch(e){setError(e instanceof Error?e.message:'Camera control failed.')}
 }
 async function toggleMic(){
  if(!mediaRoom||!canPublish)return
  try{await mediaRoom.localParticipant.setMicrophoneEnabled(!micOn);setMicOn(!micOn)}catch(e){setError(e instanceof Error?e.message:'Microphone control failed.')}
 }

 return <section className="live-workspace">
  <div className="live-heading"><div><p className="eyebrow">NIGHTSTREAM BROADCASTING</p><h2>Nightstream LIVE</h2><p className="muted">Independent rooms, separate from TIKORA LIVE. {isAdmin ? "Owner administrator access is active." : "Your 18+ access is verified."}</p></div><button className="secondary compact" onClick={()=>{void loadRooms();void loadGuestInvites();if(activeRoom&&(isHost||isAdmin))void loadJoinRequests(activeRoom.id)}} disabled={busy}><RefreshCw size={15}/> Refresh</button></div>
  {error&&<div className="live-alert error-alert">{error}<button onClick={()=>setError('')} aria-label="Dismiss"><X size={15}/></button></div>}
  {notice&&<div className="live-alert notice-alert">{notice}<button onClick={()=>setNotice('')} aria-label="Dismiss"><X size={15}/></button></div>}
  {guestInvites.length>0&&!activeRoom&&<div className="panel guest-invites"><div className="panel-heading"><h3><Users size={18}/> Guest invitations</h3><span className="live-count">{guestInvites.length} pending</span></div>{guestInvites.map(invite=><div className="guest-request-row" key={invite.id}><div><b>{invite.title}</b><small>Host invited you to join the stage. Your camera and microphone remain off until you accept and grant permission.</small><label className="consent-line"><input type="checkbox" checked={guestConsentRoomId===invite.id} onChange={event=>setGuestConsentRoomId(event.target.checked?invite.id:null)}/><span>I consent to join this guest stage and publish my camera and microphone after browser permission is granted.</span></label></div><button className="primary compact" disabled={busy||guestConsentRoomId!==invite.id} onClick={()=>void acceptGuestInvite(invite)}>Accept & join stage</button></div>)}</div>}
  {activeRoom?<div className="broadcast-layout">
   <div className="broadcast-stage">
    <div className="stage-top"><span className="live-pill">{isHost?'YOU ARE LIVE':'LIVE NOW'}</span><b>{activeRoom.title}</b><span className="stage-viewer-label">{isHost?'Host studio':canPublish?'Approved guest stage':'Viewer'}</span></div>
    <div className="video-stage">
     <video ref={remoteVideo} autoPlay playsInline className="remote-video"/>
     <video ref={localVideo} autoPlay muted playsInline className={canPublish?'local-video':'hidden-video'}/>
     {!canPublish&&<div className="viewer-label">Watching Nightstream LIVE</div>}
     <div ref={audioContainer} className="audio-container"/>
    </div>
    <div className="stage-controls">
     {canPublish&&<><button className={cameraOn?'control-button':'control-button disabled-control'} onClick={()=>void toggleCamera()}><Video size={17}/>{cameraOn?'Camera on':'Camera off'}</button><button className={micOn?'control-button':'control-button disabled-control'} onClick={()=>void toggleMic()}>{micOn?<Mic size={17}/>:<MicOff size={17} />}{micOn?'Mic on':'Mic off'}</button></>}
     {activeRoom.host_id!==userId&&<button className="control-button" onClick={()=>setShowReport(value=>!value)}><Flag size={16}/> Report broadcast</button>}<button className="end-button" disabled={busy} onClick={()=>void leaveRoom()}>{isHost||isAdmin?'End broadcast':'Leave broadcast'}</button>
    </div>
   </div>
   <div className="chat-panel"><div className="chat-title"><b>LIVE Chat</b><span>Room conversation</span></div><div className="chat-messages">{messages.map(item=><div className={item.sender_id===userId?'chat-message own-message':'chat-message'} key={item.id}><small>{item.sender_id===userId?'You':'Member'}</small><p>{item.body}</p></div>)}{messages.length===0&&<p className="muted chat-empty">The conversation starts here.</p>}<div ref={chatEnd}/></div><form className="chat-compose" onSubmit={sendMessage}><input value={message} onChange={e=>setMessage(e.target.value)} maxLength={2000} placeholder="Write a message…" aria-label="Write a chat message"/><button aria-label="Send message" disabled={!message.trim()}><Send size={17}/></button></form></div>
   {showReport&&<form className="panel report-form" onSubmit={submitReport}><div className="panel-heading"><h3><Flag size={17}/> Report this broadcast</h3><button type="button" className="secondary compact" onClick={()=>setShowReport(false)}>Cancel</button></div><label>Report category<select value={reportCategory} onChange={event=>setReportCategory(event.target.value)}><option value="safety">Safety concern</option><option value="harassment">Harassment</option><option value="copyright">Copyright</option><option value="privacy">Privacy</option><option value="other">Other</option></select></label><label>Details<textarea value={reportDetails} onChange={event=>setReportDetails(event.target.value)} minLength={10} maxLength={3000} rows={4} required placeholder="Describe what happened so the moderation team can review it."/></label><button className="primary compact" disabled={busy||reportDetails.trim().length<10}>Submit report</button></form>}
   {(isHost||isAdmin)&&<div className="panel guest-requests"><div className="panel-heading"><h3><Users size={18}/> Guest requests</h3><button className="secondary compact" onClick={()=>void loadJoinRequests(activeRoom.id)} disabled={busy}>Refresh requests</button></div>{joinRequests.length===0?<p className="muted">No pending join requests.</p>:joinRequests.map(request=><div className="guest-request-row" key={request.user_id}><div><b>Member {request.user_id.slice(0,8)}</b><small>Requests a guest stage. Eligibility is checked by the server.</small></div><button className="primary compact" disabled={busy} onClick={()=>void approveGuest(request.user_id)}>Approve guest</button></div>)}</div>}
  </div>:<div className="live-columns">
   <div className="panel create-broadcast"><div className="panel-heading"><h3><Radio size={19}/> Start a broadcast</h3><ShieldCheck size={18}/></div><p className="muted">Create a Nightstream room with explicit host consent. Your room becomes public only after LiveKit confirms your connection.</p><label>Broadcast title<input value={title} onChange={e=>setTitle(e.target.value)} maxLength={120} placeholder="What are you streaming?"/></label><label className="consent-line"><input type="checkbox" checked={hostConsent} onChange={e=>setHostConsent(e.target.checked)}/><span>I confirm that I am authorized to broadcast, will respect participant consent and rights, and will follow Nightstream safety rules.</span></label><button className="primary" onClick={()=>void createRoom()} disabled={busy||!hostConsent||!title.trim()}>{busy?'Preparing…':'Create broadcast room'}</button>
    {ownRoom&&<div className="pending-room"><div><b>{ownRoom.title}</b><small>Room ready · not public yet</small></div><button className="primary compact" disabled={busy} onClick={()=>void connectToRoom(ownRoom,true)}>Go LIVE</button></div>}
   </div>
   <div className="panel live-directory"><div className="panel-heading"><h3>Live now</h3><span className="live-count">{rooms.length} rooms</span></div>{rooms.length===0?<p className="muted">No public Nightstream broadcasts are live right now.</p>:rooms.map(room=><div className="live-room-row" key={room.id}><div className="live-room-icon"><Radio size={18}/></div><div className="live-room-info"><b>{room.title}</b><small>{room.host_id===userId?'Your broadcast':'Nightstream creator'}</small></div>{room.host_id!==userId&&<><button className="secondary compact" disabled={busy} onClick={()=>void connectToRoom(room,false)}>Join</button><button className="secondary compact" disabled={busy} onClick={()=>void requestGuestStage(room)}>Request guest stage</button></>}</div>)}</div>
  </div>}
  <p className="live-footnote">Broadcast and chat access is checked by Nightstream server policies. LiveKit credentials are never issued directly by the browser. Guests must be individually approved and explicitly consent before publishing.</p>
 </section>
}
