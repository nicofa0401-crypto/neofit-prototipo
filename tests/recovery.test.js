const test=require('node:test');
const assert=require('node:assert/strict');
const V=require('../recovery.js');
const R=require('../records.js');
const G=require('../agenda.js');

const today='2026-12-24', empty={recovery:{}};
const item=(sleep,energy=null,soreness=null)=>({sleep,energy,soreness});
test('campos em branco continuam em branco e valores fora da escala são recusados',()=>{
  const state=V.save(empty,today,item(null,4),today);
  assert.deepEqual(state.recovery[today],item(null,4));
  assert.deepEqual(R.check('checkin:'+today,state.recovery[today]),item(null,4));
  for(const bad of [item(null),item(-1),item(1441),item(450.5),item(400,6),item(400,0),item(400,3,9)])assert.throws(()=>V.save(empty,today,bad,today));
  assert.throws(()=>V.save(empty,'2026-12-25',item(400),today),/passado/);
  assert.deepEqual(V.remove(state,today).recovery,{});
});
test('as médias usam só os dias informados',()=>{
  let state=empty;
  state=V.save(state,today,item(480,5),today);
  state=V.save(state,G.shift(today,-2),item(360),today);
  state=V.save(state,G.shift(today,-8),item(300),today);
  const {sleep,before,energy,soreness,days}=V.summary(state,today);
  assert.deepEqual([sleep,before,energy,soreness],[{value:420,count:2},{value:300,count:1},{value:5,count:1},null]);
  assert.equal(days.length,14);
  assert.equal(days.at(-1).day,today);
});
test('a comparação só aparece com três noites de cada lado',()=>{
  let state=empty;
  for(let i=0;i<5;i++)state=V.save(state,G.shift(today,-i),item(i<2?300:480,i<2?2:4),today);
  assert.equal(V.summary(state,today).compare,null);
  state=V.save(state,G.shift(today,-6),item(330,2),today);
  assert.deepEqual(V.summary(state,today).compare,{short:{value:2,count:3},long:{value:4,count:3}});
});
test('o tempo de sono é lido em horas',()=>{assert.deepEqual([450,480,45,485].map(V.time),['7 h 30','8 h','45 min','8 h 05']);});
