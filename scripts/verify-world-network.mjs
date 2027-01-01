// Runs ONLY against the isolated local worker started in CI; never production.
import assert from 'node:assert/strict';
const root='http://127.0.0.1:8787',wsRoot='ws://127.0.0.1:8787/api/world';
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
async function json(path,body,token){
  const r=await fetch(root+path,{method:body===undefined?'GET':'POST',headers:{'content-type':'application/json',...(token?{authorization:'Bearer '+token}:{})},body:body===undefined?undefined:JSON.stringify(body)});
  return {status:r.status,body:await r.json()};
}
async function connect(token){
  const socket=new WebSocket(wsRoot+'?token='+encodeURIComponent(token)),messages=[];
  socket.addEventListener('message',e=>messages.push(JSON.parse(e.data)));
  const client={socket,messages,send(data){socket.send(JSON.stringify(data));},async wait(predicate,ms=10000){
    const until=Date.now()+ms;while(Date.now()<until){const i=messages.findIndex(predicate);if(i>=0)return messages.splice(i,1)[0];if(socket.readyState===WebSocket.CLOSED)throw Error('Connection closed');await sleep(15);}
    throw Error('Missing expected packet: '+JSON.stringify(messages.slice(-3)));
  }};
  const welcome=await client.wait(x=>x.t==='welcome');return {...client,welcome};
}
const clients=[];let heartbeat;
try{
  const accounts=await Promise.all(Array.from({length:30},(_,i)=>json('/api/account/guest',{name:'QA explorer '+i,character:'hero-sword-0',look:{archetype:'hero-sword-0'}})));
  assert.ok(accounts.every(a=>a.status===200&&a.body.token));
  for(const a of accounts)clients.push(await connect(a.body.token));
  assert.equal(new Set(clients.map(c=>c.welcome.id)).size,30);
  assert.equal(clients[29].welcome.players.length,29);
  const extra=await json('/api/account/guest',{name:'Extra QA'});
  await assert.rejects(()=>connect(extra.body.token));
  console.log('PASS 30 authenticated WebSockets and 31st rejected');

  const a=clients[0],observer=clients[1],token=accounts[0].body.token;
  const sendMove=(x,z)=>a.send({t:'move',x,y:1.12,z,rot:0,mode:'land'});
  a.send({t:'travel',destination:'farm'});
  assert.match((await a.wait(m=>m.t==='correction')).reason,/discover/i);
  // Move 30 clients by a legal stride simultaneously.
  for(let i=0;i<clients.length;i++)clients[i].send({t:'move',x:(i%5)*.3,y:1.12,z:62,rot:0,mode:'land'});
  await observer.wait(m=>m.t==='move'&&m.id===a.welcome.id&&m.z===62);
  await sleep(300);
  // Cross the former home-only coordinate boundary in accepted increments.
  for(let z=65;z<=179;z+=3){sendMove(0,z);await sleep(270);}
  const farm=await observer.wait(m=>m.t==='move'&&m.id===a.welcome.id&&m.z===179);
  assert.equal(farm.z,179);
  await a.wait(m=>m.t==='position'&&m.discovered?.includes('farm'));
  a.send({t:'travel',destination:'bayanihan'});
  const home=await a.wait(m=>m.t==='position'&&m.teleport&&m.x===13);
  assert.equal(home.z,74);
  await sleep(2300);
  a.send({t:'travel',destination:'farm'});
  await a.wait(m=>m.t==='position'&&m.teleport&&m.z===179);
  console.log('PASS cross-island broadcast, server discovery and round-trip jeepney travel');
  await sleep(300);
  // Both real WebSockets approach the same Farm creature; the observer
  // stays just outside detection until the first explorer owns the battle.
  const moveB=(x,z)=>observer.send({t:'move',x,y:1.12,z,rot:0,mode:'land'});
  // The observer stayed at spawn; move towards Farm in verified strides.
  for(let z=65;z<=179;z+=3){moveB(0,z);await sleep(270);}
  for(let z=182;z<=230;z+=3){sendMove(0,z);moveB(0,z);await sleep(270);}
  for(let x=3;x<=36;x+=3){sendMove(x,230);if(x<=24)moveB(x,230);await sleep(270);}
  await sleep(300);sendMove(37,231);
  let bX=24;
  heartbeat=setInterval(()=>{try{sendMove(37,231);moveB(bX,230);a.send({t:'field-watch'});observer.send({t:'field-watch'});}catch{}},400);
  const foe=m=>m.t==='field-state'&&m.enemies?.find(e=>e.id==='uod-bundok'&&e.owner===a.welcome.id&&Math.hypot(e.x-37,e.z-231)<3.6);
  const observed=await a.wait(foe,15000);
  const enemy=observed.enemies.find(e=>e.id==='uod-bundok');
  const same=await observer.wait(m=>m.t==='field-state'&&m.at===observed.at);
  assert.deepEqual(same.enemies.find(e=>e.id===enemy.id),enemy);
  console.log('PASS two clients received the same authoritative solo enemy position and owner');
  // Real incoming damage, then a guard action from the authenticated explorer.
  const hurt=await a.wait(m=>m.t==='field-vital'&&m.damage>0,15000);
  assert.ok(hurt.hp<100&&hurt.enemyId===enemy.id);
  a.send({t:'combat-defense',id:'qa-guard',action:'guard'});
  await a.wait(m=>m.t==='field-vital'&&m.hp<=hurt.hp&&!m.error);
  // Attempt to claim the same enemy from another account: ownership wins over
  // both forged enemy coordinates and any client-reported damage.
  observer.send({t:'combat-hit',id:'steal',enemyId:enemy.id,life:enemy.life,action:'attack',x:24,z:230,damage:99999});
  const stolen=await observer.wait(m=>m.t==='combat-result'&&m.id==='steal');
  assert.equal(stolen.ok,false);assert.match(stolen.error,/solo encounter/);
  const illegal=await json('/api/combat/reward',{enemyId:enemy.id,token:enemy.id+':1'},token);
  assert.equal(illegal.status,409);
  let result;
  for(let i=0;i<40;i++){
    const id='qa-'+i;
    a.send({t:'combat-hit',id,enemyId:enemy.id,life:enemy.life,action:'attack',x:999,z:-999,damage:99999});
    result=await a.wait(m=>m.t==='combat-result'&&m.id===id);
    if(!result.ok){
      assert.match(result.error,/range|cooldown|stamina/i);await sleep(750);continue;
    }
    assert.ok(result.damage<40);
    if(result.hp===0)break;
    await sleep(750);
  }
  assert.equal(result.hp,0);
  assert.ok(result.reward?.coins>0&&result.reward?.xp>0);
  const dead=await observer.wait(m=>m.t==='field-state'&&m.enemies?.some(e=>e.id===enemy.id&&e.hp===0));
  assert.equal(dead.enemies.find(e=>e.id===enemy.id).life,enemy.life);
  a.send({t:'combat-hit',id:'qa-replay',enemyId:enemy.id,life:enemy.life,action:'attack',x:38,z:230});
  assert.equal((await a.wait(m=>m.t==='combat-result'&&m.id==='qa-replay')).ok,false);
  clearInterval(heartbeat);
  console.log('PASS server incoming damage, guard, solo ownership, shared death and one verified reward');

  const replacement=await connect(token);
  assert.equal(replacement.welcome.id,a.welcome.id);
  assert.ok(replacement.welcome.self.x>=35&&replacement.welcome.self.z>=229);
  assert.ok(replacement.welcome.discovered.includes('farm'));
  clients[0]=replacement;
  replacement.send({t:'move',mode:'interior'});
  await observer.wait(m=>m.t==='move'&&m.id===a.welcome.id&&m.hidden===true);
  replacement.send({t:'recover'});
  const safe=await replacement.wait(m=>m.t==='position'&&m.teleport);
  assert.ok(safe.z>=175&&safe.z<=225);
  console.log('PASS authenticated reconnect, persisted location, private interiors and safe recovery');
}catch(error){
  console.error(error);process.exitCode=1;
}finally{
  clearInterval(heartbeat);
  for(const c of clients)try{c.socket.close();}catch{}
}
// Node's built-in WebSocket may retain a handle after a rejected upgrade or forced reconnect.
// The checks above are awaited; flush output before an explicit deterministic exit.
await Promise.all([new Promise(r=>process.stdout.write('',r)),new Promise(r=>process.stderr.write('',r))]);
process.exit(process.exitCode??0);
