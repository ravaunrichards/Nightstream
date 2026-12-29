import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
const app=await readFile(new URL('../src/App.tsx',import.meta.url),'utf8')
const css=await readFile(new URL('../src/styles.css',import.meta.url),'utf8')
const liveUi=await readFile(new URL('../src/LiveWorkspace.tsx',import.meta.url),'utf8')
const memberUi=await readFile(new URL('../src/MemberWorkspaces.tsx',import.meta.url),'utf8')
const adminUi=await readFile(new URL('../src/AdminWorkspace.tsx',import.meta.url),'utf8')
const architecture=await readFile(new URL('../docs/ARCHITECTURE.md',import.meta.url),'utf8')
test('mobile navigation preserves horizontal whole-word labels',()=>{assert.match(css,/overflow-x:auto/);assert.match(css,/white-space:nowrap/);assert.match(app,/<span>\{name\}<\/span>/)})
test('non-admin users are age-gated before platform navigation renders',()=>{assert.match(app,/if\(!access\.allowed&&!access\.administrator\)/);assert.match(app,/access\?\.administrator\?\[\.\.\.sections,adminSection\]/);assert.match(app,/18\+ access verified/)})
test('LIVE workspace calls the canonical backend room and token functions',()=>{assert.match(liveUi,/nightstream-room-control/);assert.match(liveUi,/nightstream-livekit-token/);assert.match(liveUi,/nightstream_chat_messages/)})
test('host consent and media permissions are explicit before broadcasting',()=>{assert.match(liveUi,/hostConsent/);assert.match(liveUi,/consentAccepted:true/);assert.match(liveUi,/!cameraReady&&!microphoneReady/)})
test('LIVE workspace supports host, viewer, chat and room lifecycle operations',()=>{for(const action of ["action:'create'","action:'start'","action:'mark-live'","action:'join-public'","action:'mark-connected'","action:'end'","action:'leave'"])assert.ok(liveUi.includes(action),action);assert.match(liveUi,/setCameraEnabled/);assert.match(liveUi,/setMicrophoneEnabled/)})
test('backend source of truth is the TIKORA shared Supabase repository',()=>{assert.match(architecture,/canonical TIKORA migration manifest/);assert.match(architecture,/canonical TIKORA Supabase repository/);assert.match(architecture,/existing TIKORA super_admin/)})

test('locked member gate offers server-side Yoti age verification and refreshes signed results',()=>{assert.match(app,/nightstream-age-assurance/);assert.match(app,/action:'create-session'/);assert.match(app,/action:'refresh-session'/);assert.match(app,/Verify age securely/);assert.match(app,/access\.administrator/)})

test('guest-stage workflow requests host approval and records explicit consent before publishing',()=>{assert.match(liveUi,/action:'request-join'/);assert.match(liveUi,/action:'approve-guest'/);assert.match(liveUi,/action:'accept-guest-consent'/);assert.match(liveUi,/Request guest stage/);assert.match(liveUi,/Approve guest/);assert.match(liveUi,/Accept & join stage/);assert.match(liveUi,/setCanPublish\(publisher\)/)})

test('Render static hosting rewrites Yoti callback paths to the SPA entry point',async()=>{const render=await readFile(new URL('../render.yaml',import.meta.url),'utf8');assert.match(render,/source: \/\*/);assert.match(render,/destination: \/index\.html/)})

test('Render hosting applies baseline browser security and immutable asset cache headers',async()=>{const render=await readFile(new URL('../render.yaml',import.meta.url),'utf8');assert.match(render,/name: X-Content-Type-Options/);assert.match(render,/name: X-Frame-Options/);assert.match(render,/name: Referrer-Policy/);assert.match(render,/name: Strict-Transport-Security/);assert.match(render,/max-age=31536000, immutable/)})

test('guest stage requires an explicit consent checkbox before acceptance',()=>{assert.match(liveUi,/I consent to join this guest stage/);assert.match(liveUi,/guestConsentRoomId!==invite\.id/);assert.match(liveUi,/accept-guest-consent/)})

test('owner administrator can review guest requests and end any Nightstream room',()=>{assert.match(liveUi,/activeRoom&&\(isHost\|\|isAdmin\)/);assert.match(liveUi,/\(isHost\|\|isAdmin\)&&<div className="panel guest-requests"/);assert.match(liveUi,/if\(isHost\|\|isAdmin\)await invoke\('nightstream-room-control',\{action:'end'/)})

test('Yoti callback keeps the session identifier available while verification is pending or under review',()=>{assert.match(app,/if\(verification\?\.status==='verified'\|\|verification\?\.status==='rejected'\|\|verification\?\.status==='expired'\)window\.history\.replaceState/)})

test('member navigation renders functional discovery, media, creator, chat and settings workspaces',()=>{for(const name of ['DiscoverWorkspace','MediaWorkspace','CreatorWorkspace','ChatWorkspace','SettingsWorkspace'])assert.match(memberUi,new RegExp('export function '+name));for(const table of ['nightstream_live_rooms','nightstream_creator_profiles','nightstream_follows','nightstream_media','nightstream_profiles'])assert.ok(memberUi.includes(table),table);assert.match(app,/section==='Discover'&&<DiscoverWorkspace/);assert.match(app,/section==='Videos'&&<MediaWorkspace/);assert.match(app,/section==='Creators'&&<CreatorWorkspace/);assert.match(app,/section==='Settings'&&<SettingsWorkspace/);assert.doesNotMatch(app,/Feature operations are not enabled/)})

test('owner administrator workspace provides audited moderation queues and live room controls',()=>{for(const action of ['review-report','review-creator','review-media','moderate-chat','remove-participant','end'])assert.ok(adminUi.includes(action),action);assert.match(adminUi,/nightstream-admin-control/);assert.match(app,/section==='Admin Centre'&&access\.administrator&&<AdminWorkspace\/>/)})

test('media owners control private/public visibility while moderation remains approval-gated',()=>{assert.match(memberUi,/uploadAudience/);assert.match(memberUi,/Public after moderation approval/);assert.match(memberUi,/update\(\{audience\}\)/);assert.match(memberUi,/moderation_state:'pending'/)})

test('Nightstream profile privacy defaults to private until the member opts into public visibility',()=>{assert.match(memberUi,/const \[visibility,setVisibility\]=useState\('private'\)/);assert.match(memberUi,/option value="private">Private/)})

test('members can submit a room report that enters the owner moderation queue',()=>{assert.match(liveUi,/nightstream_reports'\)\.insert/);assert.match(liveUi,/Report this broadcast/);assert.match(liveUi,/Submit report/);assert.match(liveUi,/category:reportCategory,details,status:'open'/)})

test('owner moderation supports creator reinstatement and chat-message restoration',()=>{assert.match(adminUi,/creator_status==='suspended'\?'Reinstate':'Approve'/);assert.match(adminUi,/moderation_state==='hidden'\?\<button className="primary compact"[^]*Restore/)})
