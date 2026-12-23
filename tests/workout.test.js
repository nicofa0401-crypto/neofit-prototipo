const {test} = require('node:test');
const assert = require('node:assert/strict');
const W = require('../workout');
const plan = [{n:'Remada', eq:'polia', sets:2, reps:8, kg:22.5}, {n:'Barra', sets:1, reps:5, kg:0}];
const start = (track=true) => ({sessions:[], run:W.start(plan,'Costas',track,0,'s1')});
const skip = state => ({...state,run:W.adjustRest(state.run,0,2000)});

test('o descanso usa um prazo e permanece congelado durante a pausa e a recarga', () => {
  const {run} = W.complete(start(),1000);
  assert.equal(W.rest(run,6000),85);
  const extended = W.adjustRest(run,15,6000);
  const frozen = JSON.parse(JSON.stringify(W.pause(extended,11000)));
  assert.equal(W.rest(frozen,80000),95);
  const active = W.resume(frozen,81000);
  assert.equal(W.duration(active,91000),21000);
  assert.equal(W.rest(active,91000),85);
  assert.equal(W.rest(active,177000),0);
});
test('a sessão congela a ficha, avança, finaliza uma vez e aceita correção', () => {
  const s = start();
  assert.notEqual(s.run.plan[0],plan[0]);
  const one = W.complete(s,1000);
  assert.equal(W.complete(one,1100),one);
  const two = W.complete(skip(one),2000);
  assert.equal(two.run.i,1);
  assert.equal(two.run.kg,0);
  const end = W.complete(skip(two),3000);
  assert.equal(end.run,null);
  assert.equal(W.complete(end,3001),end);
  assert.equal(end.sessions.length,1);
  const saved = end.sessions[0];
  assert.equal(saved.partial,false);
  assert.deepEqual(saved.log.map(s=>s.set),[1,2,1]);
  assert.equal(W.correct(saved,0,24.5,10).log[0].kg,24.5);
  assert.equal(saved.log[0].kg,22.5);
  for (const [kg,reps] of [[-1,1],[Infinity,1],[0,0],[0,1.5]]) {
    assert.throws(()=>W.correct(saved,0,kg,reps));
  }
});
test('sem registro de carga não se inventam números', () => {
  const s = W.complete(start(false),1000);
  assert.equal(s.run.log[0].kg,null);
  assert.equal(s.run.log[0].reps,null);
  assert.throws(()=>W.correct(s.run,0,2,1));
});
test('encerramento parcial exclui a pausa e não aceita treino vazio', () => {
  assert.throws(()=>W.partial(start(),5000));
  const s = W.complete(start(),1000);
  s.run = W.pause(s.run,3000);
  assert.equal(W.complete(s,91001),s);
  const end = W.partial(s,120000);
  assert.equal(end.sessions[0].durationMs,3000);
  assert.equal(end.sessions[0].partial,true);
});
test('preserva dados locais da versão anterior e restaura a série correta', () => {
  const legacy = {today:plan,parts:{series:true},run:{i:0,set:2,t0:1000,kg:20,reps:8,
    log:[{n:'Remada',kg:20,reps:9}]},posts:['ok']};
  const data = W.restore(legacy,3000);
  assert.deepEqual(data.posts,['ok']);
  assert.equal(data.run.log[0].set,1);
  assert.equal(data.run.pausedAt,3000);
  assert.equal(data.run.set,2);
  assert.deepEqual(W.restore(data,6000),data);
});
test('o dia é local e não muda se o treino atravessa a meia-noite', () => {
  const t = new Date(2026,11,31,23,59).getTime();
  const run = W.start([plan[1]],'Teste',true,t,'x');
  assert.equal(W.complete({run,sessions:[]},t+90000).sessions[0].day,'2026-12-31');
});
