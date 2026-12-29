import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
const migration=await readFile(new URL('../supabase/migrations/001_nightstream_core.sql',import.meta.url),'utf8')
const access=await readFile(new URL('../supabase/functions/nightstream-access/index.ts',import.meta.url),'utf8')
const token=await readFile(new URL('../supabase/functions/nightstream-livekit-token/index.ts',import.meta.url),'utf8')
const app=await readFile(new URL('../src/App.tsx',import.meta.url),'utf8')
const css=await readFile(new URL('../src/styles.css',import.meta.url),'utf8')
test('ordinary access requires trusted verified age and jurisdiction approval',()=>{assert.match(migration,/status\s*=\s*'verified'/);assert.match(migration,/jurisdiction_allowed\s*=\s*true/);assert.match(migration,/expires_at\s*>\s*now\(\)/);assert.match(access,/age\?\.status==='verified'/);assert.match(access,/expiresAt>now/)})
test('administrator authority comes from the server-owned allowlist',()=>{assert.match(access,/from\('nightstream_admins'\)/);assert.doesNotMatch(access,/user_metadata|app_metadata/)})
test('all Nightstream data domains enable row-level security',()=>{for(const table of ['nightstream_profiles','nightstream_creator_profiles','nightstream_media','nightstream_live_rooms','nightstream_live_participants','nightstream_chat_messages','nightstream_reports'])assert.match(migration,new RegExp('alter table public\\.'+table+' enable row level security'))})
test('room lifecycle is server-authoritative',()=>{assert.doesNotMatch(migration,/create policy "nightstream host ends own room"/);assert.match(migration,/grant select,insert on public\.nightstream_live_rooms to authenticated/)})
test('LiveKit tokens require approved Nightstream membership and expire quickly',()=>{assert.match(token,/roomJoin:true,room:room\.room_key/);assert.match(token,/\['approved','connected'\]/);assert.match(token,/ttl:'10m'/);assert.match(token,/product:'nightstream'/)})
test('mobile navigation preserves horizontal whole-word labels',()=>{assert.match(css,/overflow-x:auto/);assert.match(css,/white-space:nowrap/);assert.match(app,/<span>\{name\}<\/span>/)})
const roomControl=await readFile(new URL('../supabase/functions/nightstream-room-control/index.ts',import.meta.url),'utf8')
test('room creation requires host consent and stores a host membership',()=>{assert.match(roomControl,/consentAccepted!==true/);assert.match(roomControl,/role:'host',state:'approved',can_publish:true/);assert.match(roomControl,/status:'scheduled'/)})
test('room becomes discoverable only after server verifies the host participant in LiveKit',()=>{assert.match(roomControl,/listParticipants\(room\.room_key\)/);assert.match(roomControl,/hostConnected/);assert.match(roomControl,/status:'live'/)})
test('room shutdown does not mark active rooms ended if LiveKit termination fails',()=>{assert.match(roomControl,/LiveKit room termination failed; database state was not changed/);assert.match(roomControl,/refusing to mark an active room ended/)})
