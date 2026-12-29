import { useEffect, useState, type FormEvent } from 'react'
import { Compass, Film, Radio, Users, Upload, Heart, UserRound, Save, MessageCircle } from 'lucide-react'
import { supabase } from './lib/supabase'

type Creator = { user_id:string; category:string|null; intro:string; handle:string; display_name:string; bio:string; followed:boolean }
type LiveRoom = { id:string; title:string; host_id:string; started_at:string|null }
type MediaItem = { id:string; owner_id:string; object_key:string; title:string; media_type:string; audience:string; moderation_state:string; url?:string|null }

function Notice({error,notice}:{error:string;notice:string}) {
 return <>{error&&<p className="error">{error}</p>}{notice&&<p className="notice">{notice}</p>}</>
}

export function DiscoverWorkspace({userId,onOpenLive}:{userId:string;onOpenLive:()=>void}) {
 const [rooms,setRooms]=useState<LiveRoom[]>([])
 const [creators,setCreators]=useState<Creator[]>([])
 const [busy,setBusy]=useState(false)
 const [error,setError]=useState('')
 const [notice,setNotice]=useState('')
 async function load() {
  if(!supabase)return
  setError('')
  const [roomResult,creatorResult]=await Promise.all([
   supabase.from('nightstream_live_rooms').select('id,title,host_id,started_at').eq('status','live').eq('audience','public').order('started_at',{ascending:false}).limit(30),
   supabase.from('nightstream_creator_profiles').select('user_id,category,intro').eq('creator_status','approved').limit(40),
  ])
  if(roomResult.error)setError(roomResult.error.message)
  setRooms((roomResult.data??[]) as LiveRoom[])
  if(creatorResult.error){setError(creatorResult.error.message);setCreators([]);return}
  const ids=(creatorResult.data??[]).map((item:any)=>item.user_id)
  if(!ids.length){setCreators([]);return}
  const [profileResult,followResult]=await Promise.all([
   supabase.from('nightstream_profiles').select('user_id,handle,display_name,bio').in('user_id',ids).eq('visibility','public'),
   supabase.from('nightstream_follows').select('creator_id').eq('follower_id',userId).in('creator_id',ids),
  ])
  if(profileResult.error)setError(profileResult.error.message)
  const followed=new Set((followResult.data??[]).map((item:any)=>item.creator_id))
  const profiles=new Map((profileResult.data??[]).map((item:any)=>[item.user_id,item]))
  setCreators((creatorResult.data??[]).flatMap((item:any)=>{
   const profile=profiles.get(item.user_id)
   return profile?[{...item,...profile,followed:followed.has(item.user_id)}]:[]
  }))
 }
 useEffect(()=>{void load()},[userId])
 async function toggleFollow(creatorId:string,followed:boolean) {
  if(!supabase)return
  setBusy(true);setError('');setNotice('')
  const result=followed
   ? await supabase.from('nightstream_follows').delete().eq('follower_id',userId).eq('creator_id',creatorId)
   : await supabase.from('nightstream_follows').insert({follower_id:userId,creator_id:creatorId})
  if(result.error)setError(result.error.message)
  else {setNotice(followed?'Creator unfollowed.':'Creator followed.');await load()}
  setBusy(false)
 }
 return <section className="section-page member-workspace">
  <div className="section-title"><div><p className="eyebrow">NIGHTSTREAM DISCOVERY</p><h1>Discover</h1><p className="muted">Explore public Nightstream broadcasts and approved creators.</p></div><button className="secondary" onClick={()=>void load()}>Refresh</button></div>
  <Notice error={error} notice={notice}/>
  <div className="panel"><div className="panel-heading"><h2><Radio size={19}/> Live now</h2><button className="primary compact" onClick={onOpenLive}>Open LIVE workspace</button></div>
   {rooms.length===0?<p className="muted">No public broadcasts are live right now.</p>:<div className="member-grid">{rooms.map(room=><article className="member-card" key={room.id}><span className="live-pill">LIVE</span><h3>{room.title}</h3><p className="muted">Host {room.host_id===userId?'You':room.host_id.slice(0,8)}</p><button className="secondary compact" onClick={onOpenLive}>Open broadcast directory</button></article>)}</div>}
  </div>
  <div className="panel"><div className="panel-heading"><h2><Users size={19}/> Approved creators</h2><span className="live-count">{creators.length} creators</span></div>
   {creators.length===0?<p className="muted">No approved public creator profiles are available yet.</p>:<div className="member-grid">{creators.map(creator=><article className="member-card" key={creator.user_id}><div className="member-avatar"><UserRound size={20}/></div><h3>{creator.display_name}</h3><small>@{creator.handle} · {creator.category||'Creator'}</small><p>{creator.bio||creator.intro}</p>{creator.user_id!==userId&&<button className={creator.followed?'secondary compact':'primary compact'} disabled={busy} onClick={()=>void toggleFollow(creator.user_id,creator.followed)}><Heart size={15}/>{creator.followed?'Following':'Follow creator'}</button>}</article>)}</div>}
  </div>
 </section>
}

export function MediaWorkspace({userId,isAdmin}:{userId:string;isAdmin:boolean}) {
 const [items,setItems]=useState<MediaItem[]>([])
 const [title,setTitle]=useState('')
 const [uploadAudience,setUploadAudience]=useState('private')
 const [audienceById,setAudienceById]=useState<Record<string,string>>({})
 const [busy,setBusy]=useState(false)
 const [error,setError]=useState('')
 const [notice,setNotice]=useState('')
 async function load() {
  if(!supabase)return
  const {data,error}=await supabase.from('nightstream_media').select('id,owner_id,object_key,title,media_type,audience,moderation_state').order('created_at',{ascending:false}).limit(100)
  if(error){setError(error.message);return}
  const signed=await Promise.all((data??[]).map(async(item:any)=>{
   const {data:urlData}=await supabase.storage.from('nightstream-media').createSignedUrl(item.object_key,600)
   return {...item,url:urlData?.signedUrl??null}
  }))
  setItems(signed as MediaItem[])
 }
 useEffect(()=>{void load()},[userId])
 async function updateAudience(item:MediaItem) {
  if(!supabase||item.owner_id!==userId)return
  const audience=audienceById[item.id]||item.audience
  setBusy(true);setError('');setNotice('')
  const {error}=await supabase.from('nightstream_media').update({audience}).eq('id',item.id).eq('owner_id',userId)
  if(error)setError(error.message);else{setNotice('Media visibility updated.');await load()}
  setBusy(false)
 }
 async function upload(event:FormEvent<HTMLFormElement>) {
  event.preventDefault()
  if(!supabase)return
  const form=event.currentTarget
  const input=form.elements.namedItem('mediaFile') as HTMLInputElement
  const file=input.files?.[0]
  if(!file){setError('Choose an image or video file.');return}
  if(!['image/jpeg','image/png','image/webp','video/mp4','video/webm','video/quicktime'].includes(file.type)){setError('Unsupported media format.');return}
  if(file.size>250*1024*1024){setError('Files must be 250 MB or smaller.');return}
  setBusy(true);setError('');setNotice('')
  const extension=file.name.split('.').pop()?.toLowerCase()||'bin'
  const objectKey=userId+'/'+crypto.randomUUID()+'.'+extension
  const {error:uploadError}=await supabase.storage.from('nightstream-media').upload(objectKey,file,{contentType:file.type,upsert:false})
  if(uploadError){setError(uploadError.message);setBusy(false);return}
  const {error:insertError}=await supabase.from('nightstream_media').insert({
   owner_id:userId,object_key:objectKey,media_type:file.type.startsWith('video/')?'video':'image',
   title:title.trim()||file.name.slice(0,120),description:'',audience:uploadAudience,rights_confirmed:true,moderation_state:'pending',
  })
  if(insertError){await supabase.storage.from('nightstream-media').remove([objectKey]);setError(insertError.message)}
  else{setNotice('Media uploaded and queued for moderation. Public items remain hidden until approved.');setTitle('');setUploadAudience('private');form.reset();await load()}
  setBusy(false)
 }
 return <section className="section-page member-workspace">
  <div className="section-title"><div><p className="eyebrow">PRIVATE MEDIA STORAGE</p><h1>Videos & media</h1><p className="muted">Your uploads are private until reviewed and approved for public discovery.</p></div><button className="secondary" onClick={()=>void load()}>Refresh</button></div>
  <Notice error={error} notice={notice}/>
  <div className="panel"><h2><Upload size={19}/> Upload media</h2><form className="member-form" onSubmit={upload}><label>Media title<input value={title} onChange={e=>setTitle(e.target.value)} maxLength={120} placeholder="Optional title"/></label><label>Visibility<select value={uploadAudience} onChange={e=>setUploadAudience(e.target.value)}><option value="private">Private</option><option value="public">Public after moderation approval</option></select></label><label>Choose image or video<input name="mediaFile" type="file" accept="image/jpeg,image/png,image/webp,video/mp4,video/webm,video/quicktime" required/></label><label className="consent-line"><input type="checkbox" required/><span>I own or am licensed to upload this media and have consent from every person depicted.</span></label><button className="primary" disabled={busy}>{busy?'Uploading…':'Upload privately'}</button></form></div>
  <div className="panel"><div className="panel-heading"><h2><Film size={19}/> Your accessible library</h2><span className="live-count">{items.length} items</span></div>
   {items.length===0?<p className="muted">No media is available yet.</p>:<div className="member-grid">{items.map(item=><article className="member-card media-item" key={item.id}>{item.url&&(item.media_type==='video'?<video src={item.url} controls preload="metadata"/>:<img src={item.url} alt={item.title}/>)}<h3>{item.title}</h3><small>{item.owner_id===userId?'Your upload':'Public creator media'} · {item.moderation_state} · {item.audience}</small>{item.owner_id===userId&&<div className="media-visibility"><select value={audienceById[item.id]||item.audience} onChange={e=>setAudienceById(current=>({...current,[item.id]:e.target.value}))}><option value="private">Private</option><option value="public">Public after approval</option></select><button className="secondary compact" disabled={busy||(audienceById[item.id]||item.audience)===item.audience} onClick={()=>void updateAudience(item)}>Save visibility</button></div>}</article>)}</div>}
  </div>
 </section>
}

export function CreatorWorkspace({userId,onDiscover}:{userId:string;onDiscover:()=>void}) {
 const [category,setCategory]=useState('creator')
 const [intro,setIntro]=useState('')
 const [status,setStatus]=useState('not_applied')
 const [busy,setBusy]=useState(false)
 const [error,setError]=useState('')
 const [notice,setNotice]=useState('')
 useEffect(()=>{if(!supabase)return;void supabase.from('nightstream_creator_profiles').select('creator_status,category,intro').eq('user_id',userId).maybeSingle().then(({data,error})=>{if(error)setError(error.message);if(data){setStatus(data.creator_status);setCategory(data.category||'creator');setIntro(data.intro||'')}})},[userId])
 async function save(event:FormEvent) {
  event.preventDefault()
  if(!supabase)return
  setBusy(true);setError('');setNotice('')
  const {data:existing}=await supabase.from('nightstream_creator_profiles').select('user_id').eq('user_id',userId).maybeSingle()
  const result=existing
   ? await supabase.from('nightstream_creator_profiles').update({category,intro}).eq('user_id',userId)
   : await supabase.from('nightstream_creator_profiles').insert({user_id:userId,category,intro,creator_status:'pending',approved_at:null})
  if(result.error)setError(result.error.message)
  else{setNotice(existing?'Creator profile updated.':'Creator application submitted for review.');setStatus(existing?status:'pending')}
  setBusy(false)
 }
 return <section className="section-page member-workspace">
  <div className="section-title"><div><p className="eyebrow">CREATOR STUDIO</p><h1>Creators</h1><p className="muted">Apply for creator status and build a public Nightstream profile.</p></div><button className="secondary" onClick={onDiscover}>Browse creators</button></div>
  <Notice error={error} notice={notice}/>
  <div className="panel"><div className="panel-heading"><h2><Users size={19}/> Creator application</h2><span className="status-chip">{status.replace('_',' ')}</span></div><p className="muted">Applications start as pending. Only an administrator can approve creator status.</p><form className="member-form" onSubmit={save}><label>Creator category<input value={category} onChange={e=>setCategory(e.target.value)} maxLength={80} required/></label><label>Introduction<textarea value={intro} onChange={e=>setIntro(e.target.value)} maxLength={1000} rows={5}/></label><button className="primary" disabled={busy}>{busy?'Saving…':'Save creator application'}</button></form></div>
 </section>
}

export function ChatWorkspace({onOpenLive}:{onOpenLive:()=>void}) {
 return <section className="section-page member-workspace">
  <div className="section-title"><div><p className="eyebrow">REAL-TIME COMMUNITY</p><h1>Chat</h1><p className="muted">Room conversations are attached to Nightstream LIVE broadcasts.</p></div></div>
  <div className="panel chat-hub"><MessageCircle size={30}/><h2>Join the conversation</h2><p className="muted">Nightstream chat is room-scoped. Join a live broadcast or start your own to read and send messages. Messages are moderated and protected by Nightstream room membership policies.</p><button className="primary" onClick={onOpenLive}>Open LIVE chat</button></div>
 </section>
}

export function SettingsWorkspace({userId,email}:{userId:string;email:string}) {
 const [handle,setHandle]=useState('user_'+userId.slice(0,8))
 const [displayName,setDisplayName]=useState(email.split('@')[0]||'Nightstream member')
 const [bio,setBio]=useState('')
 const [visibility,setVisibility]=useState('public')
 const [busy,setBusy]=useState(false)
 const [error,setError]=useState('')
 const [notice,setNotice]=useState('')
 useEffect(()=>{if(!supabase)return;void supabase.from('nightstream_profiles').select('handle,display_name,bio,visibility').eq('user_id',userId).maybeSingle().then(({data,error})=>{if(error)setError(error.message);if(data){setHandle(data.handle);setDisplayName(data.display_name);setBio(data.bio||'');setVisibility(data.visibility)}})},[userId,email])
 async function save(event:FormEvent) {
  event.preventDefault()
  if(!supabase)return
  setBusy(true);setError('');setNotice('')
  const {error}=await supabase.from('nightstream_profiles').upsert({user_id:userId,handle:handle.trim(),display_name:displayName.trim(),bio:bio.trim(),visibility},{onConflict:'user_id'})
  if(error)setError(error.message);else setNotice('Nightstream profile and privacy settings saved.')
  setBusy(false)
 }
 return <section className="section-page member-workspace">
  <div className="section-title"><div><p className="eyebrow">ACCOUNT & PRIVACY</p><h1>Settings</h1><p className="muted">Manage your separate Nightstream profile without changing your TIKORA profile.</p></div></div>
  <Notice error={error} notice={notice}/>
  <div className="panel"><h2><Save size={19}/> Profile and visibility</h2><form className="member-form" onSubmit={save}><label>Handle<input value={handle} onChange={e=>setHandle(e.target.value)} pattern="[A-Za-z0-9_]{3,30}" required/></label><label>Display name<input value={displayName} onChange={e=>setDisplayName(e.target.value)} maxLength={60} required/></label><label>Bio<textarea value={bio} onChange={e=>setBio(e.target.value)} maxLength={500} rows={4}/></label><label>Profile visibility<select value={visibility} onChange={e=>setVisibility(e.target.value)}><option value="public">Public</option><option value="private">Private</option></select></label><button className="primary" disabled={busy}>{busy?'Saving…':'Save settings'}</button></form></div>
 </section>
}
