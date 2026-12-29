import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
const architecture=await readFile(new URL('../docs/ARCHITECTURE.md',import.meta.url),'utf8')
const access=await readFile(new URL('../supabase/functions/nightstream-access/index.ts',import.meta.url),'utf8')
const token=await readFile(new URL('../supabase/functions/nightstream-livekit-token/index.ts',import.meta.url),'utf8')
const roomControl=await readFile(new URL('../supabase/functions/nightstream-room-control/index.ts',import.meta.url),'utf8')
const app=await readFile(new URL('../src/App.tsx',import.meta.url),'utf8')
const css=await readFile(new URL('../src/styles.css',import.meta.url),'utf8')
test('ordinary access requires trusted verified age and jurisdiction approval',()=>{assert.match(access,/age\?\.status==='verified'/);assert.match(access,/jurisdiction_allowed===true/);assert.match(access,/expiresAt>now/);assert.match(access,/provider-unavailable|Access remains locked/)})
test('owner admin uses existing TIKORA super-admin authority, not client metadata',()=>{assert.match(access,/from\('tikora_admins'\)/);assert.match(access,/eq\('role','super_admin'\)/);assert.doesNotMatch(access,/user_metadata|app_metadata|nightstream_admins/);assert.match(architecture,/existing TIKORA super_admin assignment/)})
test('database migrations are maintained in canonical TIKORA manifest',()=>{assert.match(architecture,/canonical TIKORA migration manifest/);assert.match(architecture,/row-level security/);assert.match(architecture,/private media/i)})
test('LiveKit tokens require approved Nightstream membership and expire quickly',()=>{assert.match(token,/roomJoin:true,room:room\.room_key/);assert.match(token,/\['approved','connected'\]/);assert.match(token,/ttl:'10m'/);assert.match(token,/product:'nightstream'/)})
test('mobile navigation preserves horizontal whole-word labels',()=>{assert.match(css,/overflow-x:auto/);assert.match(css,/white-space:nowrap/);assert.match(app,/<span>\{name\}<\/span>/)})
test('room creation requires host consent and stores a host membership',()=>{assert.match(roomControl,/consentAccepted!==true/);assert.match(roomControl,/role:'host',state:'approved',can_publish:true/);assert.match(roomControl,/status:'scheduled'/)})
test('room becomes discoverable only after server verifies host connection in LiveKit',()=>{assert.match(roomControl,/listParticipants\(room\.room_key\)/);assert.match(roomControl,/hostConnected/);assert.match(roomControl,/status:'live'/)})
test('active room shutdown fails closed when LiveKit termination is unavailable',()=>{assert.match(roomControl,/LiveKit room termination failed; database state was not changed/);assert.match(roomControl,/refusing to mark an active room ended/)})

const liveUi=await readFile(new URL('../src/LiveWorkspace.tsx',import.meta.url),'utf8')
test('LIVE workspace connects room lifecycle, viewer access and chat to backend actions',()=>{
 for(const action of ["action:'create'","action:'start'","action:'mark-live'","action:'join-public'","action:'mark-connected'","action:'end'","action:'leave'"])assert.ok(liveUi.includes(action),action)
 assert.match(liveUi,/nightstream_chat_messages/)
 assert.match(liveUi,/setCameraEnabled/)
 assert.match(liveUi,/setMicrophoneEnabled/)
})
test('host consent is explicit before a broadcast room can be created',()=>{
 assert.match(liveUi,/hostConsent/)
 assert.match(liveUi,/Confirm the host consent/)
 assert.match(liveUi,/consentAccepted:true/)
})
test('the age gate blocks non-admin users before platform navigation renders',()=>{
 assert.match(app,/if\(!access\.allowed&&!access\.administrator\)/)
 assert.match(app,/access\?\.administrator\?\[\.\.\.sections,adminSection\]/)
 assert.match(app,/18\+ access verified/)
})
test('host cannot leave a live room without ending it',()=>{assert.match(roomControl,/The host must end the broadcast rather than leave an active room/)})
test('host broadcast requires at least one permitted media input',()=>{assert.match(liveUi,/!cameraReady&&!microphoneReady/);assert.match(liveUi,/Allow camera or microphone access/)})
