// Runs on the checkout itself with no npm installation or browser.
import assert from 'node:assert/strict';
import test from 'node:test';
import {changed,select} from '../scripts/ci.mjs';

const none={world:false,film:false,portable:false,node:'',browser:''};
const full=select(null);
const includes=(list,tests)=>{
  for(const name of tests.split(' '))assert.ok(list.split(' ').includes(name),name)
};

test('manual runs, unclassified files and workflow edits run all checks',()=>{
  for(const files of [['scripts/ci.mjs'],['.github/workflows/ci.yml'],['docs/help.md','unknown.file'],
    ['src/new-feature.js'],changed('workflow_dispatch')])assert.deepEqual(select(files),full);
  assert.ok(full.world&&full.film&&full.portable);
  includes(full.node,'jump drone characters riding-speeds guide roadside roadside-signals life-traffic');
  includes(full.browser,'vehicle-layout kayak recumbent indoor-layout leaf-lighting')
});

test('docs, films, Go, private rooms and packaging stay separate',()=>{
  assert.deepEqual(select(['README.md','docs/help.md','docs/screenshots/pool.jpg']),none);
  for(const file of ['docs/watch/index.html','tests/watch-share.mjs','tests/reel-path.mjs'])
    assert.deepEqual(select([file]),{...none,film:true});
  for(const file of ['server/go/chat_test.go','server/go/.dockerignore','.dockerignore'])
    assert.deepEqual(select([file]),{...none,world:true});
  for(const file of ['server/meeting.js','drizzle/0000_rooms.sql','src/friend-room.js']){
    const plan=select([file]);
    includes(plan.node,'rooms friends room-profiles player-profile presence room-activities room-snack');
    assert.deepEqual({...plan,node:''},none)
  }
  for(const file of ['scripts/standalone.mjs','tests/portable.mjs','scripts/package.mjs'])
    assert.deepEqual(select([file]),{...none,portable:true})
});

test('shared paths select both sides; multiple inputs deduplicate work',()=>{
  for(const file of ['src/room-wire.js','src/indoor-level.js','src/profile.js','src/presence.js','src/redgym-plan.js','src/characters.js']){
    const plan=select([file]);
    assert.ok(plan.world,file);
    includes(plan.node,'rooms friends room-profiles')
  }
  const plan=select(['src/travel-speeds.js','src/world-chat.js','src/hud.css','tests/jump.mjs']);
  includes(plan.node,'jump guide riding-speeds player-profile');
  includes(plan.browser,'launch-pad-dom vehicle-layout recumbent kayak chat-bubbles');
  for(const list of [plan.node,plan.browser])assert.equal(new Set(list.split(' ')).size,list.split(' ').length);
  assert.ok(!plan.film&&!plan.world&&!plan.portable);
  for(const file of ['src/main.js','src/runtime.js','index.html','vite.config.js','package-lock.json'])
    assert.ok(select([file]).portable,file);
  // The list, placement and shader of the stop signs share one check.
  for(const file of ['src/stops.js','scripts/stops.mjs','src/street.js','src/life-enamel.js'])
    includes(select([file]).node,'stops');
  const trees=select(['src/foliage.js']);
  includes(trees.browser,'leaf-lighting ray-shaders');
  assert.ok(!trees.portable&&!trees.world&&!trees.film);
  // The shading passes are checked on level ground.
  for(const file of ['src/optics.js','src/local-light.js'])
    includes(select([file]).browser,'optics ray-shaders')
});

test('the flock, map and HUD run the relevant hunt checks',()=>{
  for(const path of ['src/flamingo-model.js','src/flamingo.css','src/atlas.js','tests/flamingo-live.mjs']){
    const plan=select([path]);
    includes(plan.node,'flamingo-hunt flamingo-flock flamingo-map flamingo-trail');
    includes(plan.browser,'flamingo-layout');
    assert.ok(!plan.world&&!plan.film&&!plan.portable)
  }
  includes(select(['src/hud.css']).browser,'flamingo-layout');
  assert.ok(select(['public/art/activities/flock.webp']).portable)
});

test('each configured check can run alone; output comes from the allowlist',()=>{
  for(const kind of ['node','browser'])for(const name of full[kind].split(' ')){
    assert.match(name,/^[\w-]+$/);
    assert.deepEqual(select(['tests/'+name+'.mjs']),{...none,[kind]:name})
  }
  assert.deepEqual(select(['tests/unknown\nname.mjs']),full)
});

test('PR diff uses merge parent one, both rename paths and deleted paths, NUL-delimited',()=>{
  const calls=[];
  const paths=['server/go/old.go','docs/new\nname.md','src/oneway.js'];
  const files=changed('pull_request',null,(...args)=>{
    calls.push(args);
    return args[0]==='diff'?paths.join('\0')+'\0':''
  });
  assert.deepEqual(calls,[['rev-parse','--verify','HEAD^2'],['diff','--name-only','--no-renames','-z','HEAD^1','HEAD','--']]);
  assert.deepEqual(files,paths);
  const plan=select(files);
  assert.ok(plan.world);
  includes(plan.node,'roadside roadside-signals life-traffic');
  assert.equal(plan.browser,'')
});

test('push verifies the old tip and falls back to full on missing history',()=>{
  const sha='a'.repeat(40),calls=[];
  assert.deepEqual(changed('push',sha,(...args)=>{calls.push(args);return 'README.md\0'}),['README.md']);
  assert.deepEqual(calls,[['merge-base','--is-ancestor',sha,'HEAD'],['diff','--name-only','--no-renames','-z',sha,'HEAD','--']]);
  for(const bad of [undefined,'','0'.repeat(40),'HEAD~1'])assert.equal(changed('push',bad,()=>''),null);
  const missing=()=>{throw Error('shallow history')};
  assert.equal(changed('push',sha,missing),null);
  assert.equal(changed('pull_request',null,missing),null)
});
