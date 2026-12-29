import { useCallback, useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { Activity, Bell, Clapperboard, Compass, Film, House, LogOut, MessageCircle, Radio, Settings, ShieldCheck, Users, Video } from 'lucide-react'
import type { Session } from '@supabase/supabase-js'
import { isSupabaseConfigured, supabase } from './lib/supabase'
import LiveWorkspace from './LiveWorkspace'
import AdminWorkspace from './AdminWorkspace'
import { DiscoverWorkspace, MediaWorkspace, CreatorWorkspace, ChatWorkspace, SettingsWorkspace } from './MemberWorkspaces'

type Access = { allowed: boolean; administrator: boolean; reason: string; sections: string[] }
type Section = 'Home' | 'Discover' | 'Videos' | 'Creators' | 'LIVE' | 'Chat' | 'Settings' | 'Admin Centre'
const sections: { name: Section; icon: typeof House }[] = [
 {name:'Home',icon:House},{name:'Discover',icon:Compass},{name:'Videos',icon:Film},{name:'Creators',icon:Users},{name:'LIVE',icon:Radio},{name:'Chat',icon:MessageCircle},{name:'Settings',icon:Settings},
]
const adminSection = {name:'Admin Centre' as Section,icon:ShieldCheck}
export default function App() {
 const [session,setSession]=useState<Session|null>(null),[access,setAccess]=useState<Access|null>(null),[section,setSection]=useState<Section>('Home')
 const [email,setEmail]=useState(''),[password,setPassword]=useState(''),[busy,setBusy]=useState(false),[providerBusy,setProviderBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('')
 const refreshAccess=useCallback(async()=>{
  if(!supabase)return
  const {data}=await supabase.auth.getSession();setSession(data.session)
  if(!data.session){setAccess(null);return}
  const params=new URLSearchParams(window.location.search)
  const providerSessionId=params.get('sessionId')
  if(providerSessionId){
   const {data:verification,error:verificationError}=await supabase.functions.invoke('nightstream-age-assurance',{body:{action:'refresh-session',sessionId:providerSessionId}})
   if(verificationError||verification?.error)setError(verificationError?.message||String(verification?.error||'Age verification could not be confirmed.'))
   else setNotice(verification?.allowed?'Your 18+ verification is complete.':'Your age verification is still processing or requires review.')
   if(verification?.status==='verified'||verification?.status==='rejected'||verification?.status==='expired')window.history.replaceState({},'',window.location.pathname)
  }
  const {data:result,error:invokeError}=await supabase.functions.invoke('nightstream-access')
  setAccess(invokeError||!result?{allowed:false,administrator:false,reason:'Access verification is unavailable. Access remains locked.',sections:[]}:result as Access)
 },[])
 async function beginAgeVerification(){
  if(!supabase)return
  setProviderBusy(true);setError('');setNotice('')
  const {data,error:providerError}=await supabase.functions.invoke('nightstream-age-assurance',{body:{action:'create-session'}})
  if(providerError||data?.error){setError(providerError?.message||String(data?.error||'Age verification could not start.'));setProviderBusy(false);return}
  if(data?.allowed){await refreshAccess();setProviderBusy(false);return}
  if(typeof data?.verificationUrl==='string'){window.location.assign(data.verificationUrl);return}
  setError('The age-assurance provider did not return a verification link. Access remains locked.')
  setProviderBusy(false)
 }
 useEffect(()=>{if(!supabase)return;void refreshAccess();const {data}=supabase.auth.onAuthStateChange(()=>{void refreshAccess()});return()=>data.subscription.unsubscribe()},[refreshAccess])
 const visibleSections=useMemo(()=>access?.administrator?[...sections,adminSection]:sections,[access])
 async function signIn(e:FormEvent){e.preventDefault();if(!supabase)return;setBusy(true);setError('');const {error:e1}=await supabase.auth.signInWithPassword({email:email.trim(),password});if(e1)setError(e1.message);else{setPassword('');await refreshAccess()}setBusy(false)}
 async function signOut(){if(!supabase)return;await supabase.auth.signOut();setSession(null);setAccess(null);setSection('Home')}
 async function magicLink(){if(!supabase||!email.trim()){setError('Enter your account email first.');return}setBusy(true);setError('');const {error:e1}=await supabase.auth.signInWithOtp({email:email.trim(),options:{emailRedirectTo:window.location.origin}});if(e1)setError(e1.message);else setNotice('A sign-in link has been requested. Check your email.');setBusy(false)}
 if(!isSupabaseConfigured||!supabase)return <main className="config-screen"><div className="brand-mark"><Radio/></div><p className="eyebrow">INDEPENDENT CREATOR PLATFORM</p><h1>Nightstream</h1><p className="muted">Shared TIKORA authentication is not configured for this deployment.</p><div className="notice">Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to the existing TIKORA Supabase project. Do not use a second auth project or expose service-role credentials.</div></main>
 if(!session)return <main className="auth-screen"><section className="auth-art"><div className="brand"><span className="brand-mark"><Radio/></span><span>nightstream</span></div><div><p className="eyebrow">YOUR CREATOR SPACE</p><h1>Go live.<br/><span>Find your people.</span></h1><p>Broadcast, connect and build your community in one dedicated space.</p></div><div className="auth-foot">Independent from TIKORA LIVE · Secure shared sign-in</div></section><section className="auth-panel"><form onSubmit={signIn}><p className="eyebrow">WELCOME BACK</p><h2>Sign in to Nightstream</h2><p className="muted">Use your existing TIKORA account.</p><label>Email address<input type="email" autoComplete="username" required value={email} onChange={e=>setEmail(e.target.value)}/></label><label>Password<input type="password" autoComplete="current-password" required value={password} onChange={e=>setPassword(e.target.value)}/></label>{error&&<p className="error">{error}</p>}{notice&&<p className="muted">{notice}</p>}<button className="primary" disabled={busy}>{busy?'Signing in…':'Sign in'}</button><button className="text-button" type="button" disabled={busy} onClick={()=>void magicLink()}>Email me a sign-in link</button></form></section></main>
 if(!access)return <main className="center-screen"><div className="spinner"/><p>Checking Nightstream access…</p></main>
 if(!access.allowed&&!access.administrator)return <main className="locked-screen"><div className="brand"><span className="brand-mark"><Radio/></span><span>nightstream</span></div><div className="lock-card"><ShieldCheck size={38}/><p className="eyebrow">AGE-RESTRICTED PLATFORM · 18+</p><h1>Access is locked</h1><p>{access.reason||'Nightstream requires a current, trusted 18+ age-assurance result verified by the server.'}</p><p className="muted small">Every non-administrator account must complete independent 18+ age verification. A self-declared date of birth or checkbox is not proof. The owner administrator bypasses this member gate.</p>{error&&<p className="error">{error}</p>}{notice&&<p className="muted">{notice}</p>}<button className="primary" disabled={providerBusy} onClick={()=>void beginAgeVerification()}>{providerBusy?'Opening secure verification…':'Verify age securely'}</button><button className="secondary" onClick={()=>void refreshAccess()}>Check access again</button><button className="text-button" onClick={()=>void signOut()}>Sign out</button></div></main>
 return <div className="app-shell"><aside className="sidebar"><div className="brand"><span className="brand-mark"><Radio/></span><span>nightstream</span></div><div className="side-label">WORKSPACE</div><nav>{visibleSections.map(({name,icon:Icon})=><button key={name} className={section===name?'nav-item active':'nav-item'} onClick={()=>setSection(name)}><Icon size={18}/><span>{name}</span>{name==='LIVE'&&<i className="live-dot"/>}</button>)}</nav><div className="sidebar-bottom"><div className="account"><div className="avatar">{session.user.email?.slice(0,1).toUpperCase()}</div><div className="account-copy"><b>{access.administrator?'Owner administrator':'Signed in'}</b><small>{session.user.email}</small></div><button className="icon-button" title="Sign out" onClick={()=>void signOut()}><LogOut size={17}/></button></div></div></aside><main className="main-area"><header className="topbar"><div className="mobile-brand"><Radio size={19}/> Nightstream</div><div className="top-status"><span className="status-dot"/> Secure session <span className="divider-dot"/> {access.administrator?'Administrator access':'18+ access verified'}</div><button className="icon-button" aria-label="Notifications"><Bell size={18}/></button></header><div className="content">
 {section==='Home'&&<><div className="welcome"><div><p className="eyebrow">YOUR SPACE, YOUR COMMUNITY</p><h1>Welcome to Nightstream</h1><p className="muted">Your independent home for creator broadcasts and community.</p></div><div className="welcome-mark"><Clapperboard size={34}/></div></div><div className="feature-grid"><button className="feature-card" onClick={()=>setSection('Discover')}><Compass/><b>Discover</b><span>Explore live communities and creators.</span></button><button className="feature-card" onClick={()=>setSection('Videos')}><Film/><b>Video library</b><span>Browse creator video collections.</span></button><button className="feature-card" onClick={()=>setSection('LIVE')}><Video/><b>Nightstream LIVE</b><span>Open your broadcast workspace.</span></button><button className="feature-card" onClick={()=>setSection('Creators')}><Users/><b>Creators</b><span>Find and follow creators.</span></button></div><div className="panel"><div className="panel-heading"><h2>Platform status</h2><Activity size={18}/></div><p className="muted">Your Nightstream session is authenticated. Data access remains controlled by Nightstream-specific backend authorization.</p><div className="status-row"><span>Identity</span><b className="good">Connected</b></div><div className="status-row"><span>Access policy</span><b className="good">{access.administrator?'Owner administrator':'18+ verified'}</b></div><div className="status-row"><span>Payments</span><b className="neutral">Disabled pending provider approval</b></div></div></>}
 {section==='LIVE'&&<LiveWorkspace userId={session.user.id} isAdmin={access.administrator}/>}
 {section==='Discover'&&<DiscoverWorkspace userId={session.user.id} onOpenLive={()=>setSection('LIVE')}/>}
 {section==='Videos'&&<MediaWorkspace userId={session.user.id} isAdmin={access.administrator}/>}
 {section==='Creators'&&<CreatorWorkspace userId={session.user.id} onDiscover={()=>setSection('Discover')}/>}
 {section==='Chat'&&<ChatWorkspace onOpenLive={()=>setSection('LIVE')}/>}
 {section==='Settings'&&<SettingsWorkspace userId={session.user.id} email={session.user.email||''}/>}
 {section==='Admin Centre'&&access.administrator&&<AdminWorkspace/>}
 </div></main></div>
}
