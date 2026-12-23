const test=require('node:test');
const assert=require('node:assert/strict');
const G=require('../agenda.js');
const W=require('../workout.js');
const key='2026-12-27', next='2026-12-28';
const exercise={n:'Supino',eq:'barra',sets:3,reps:12,kg:0,rest:0};
const base=()=>G.migrate({todayTitle:'Força',today:[exercise,{...exercise,n:'Rosca'}],sessions:[]},key);

test('domingo, virada de ano, fevereiro bissexto e semana vazia',()=>{
  assert.equal(G.week(key)[0],'2026-12-21');
  assert.equal(G.week(next)[6],'2027-01-03');
  assert.equal(G.month('2024-03-31',-1).at(-1),'2024-02-29');
  assert.equal(G.month('2026-12-31',1)[0],'2027-01-01');
  assert.equal(G.valid('2026-02-29'),false);
  assert.ok(G.week(next).every(day=>G.entry(base(),day,key).status==='Livre'));
});
test('a migração não recria a ficha no dia seguinte e o rascunho é independente',()=>{
  const s=G.migrate({...base(),today:[exercise]},next);
  assert.equal(s.agenda[next],undefined);
  const d=G.draft(s,key);
  d.ex.reverse();
  d.ex[0].sets=4;
  assert.equal(s.agenda[key].ex[0].n,'Supino');
  assert.equal(s.agenda[key].ex[1].sets,3);
  assert.equal(G.normalize('  Tríceps   CORDA '),'triceps corda');
});
test('salvar não altera sessão, ficha anterior, modelo ou exercício próprio',()=>{
  const s=base(), d=G.draft(s,key);
  s.run=W.start(d.ex,d.t,true,G.date(key).getTime(),'abc');
  d.ex[0].kg=25;
  const saved=G.save(s,key,d,{bookmark:true,custom:[d.ex[0]]},key);
  d.ex[0].kg=30;
  assert.equal(saved.run.plan[0].kg,0);
  assert.equal(s.agenda[key].ex[0].kg,0);
  assert.equal(saved.agenda[key].ex[0].kg,25);
  assert.equal(saved.customExercises[0].kg,25);
  assert.equal(saved.templates[0].ex[0].kg,25);
  assert.throws(()=>G.save(saved,key,d,{},next));
  for(const invalid of [{kg:-1},{kg:NaN},{sets:0},{reps:2.5},{rest:-1},{rest:Infinity}])
    assert.throws(()=>G.validate({...exercise,...invalid}));
});
test('reposição parcial soma ao destino sem perder o histórico ou repetir a origem',()=>{
  const s=G.save(base(),next,{t:'Outro',ex:[exercise]},{},next);
  const preview=G.reschedule(s,key,next,[1],next);
  assert.deepEqual(G.entry(s,key,next).remaining,[0,1]);
  assert.deepEqual(G.entry(preview,key,next).remaining,[0]);
  assert.equal(preview.agenda[next].t,'Outro');
  assert.equal(preview.agenda[next].ex.length,2);
  assert.throws(()=>G.reschedule(preview,key,next,[1],next));
  const result=G.reschedule(preview,key,next,[0],next);
  assert.equal(G.entry(result,key,next).status,'Reagendado');
  assert.equal(result.agenda[key].ex.length,2);
  assert.deepEqual(result.sessions,[]);
});
test('não repõe sessões iniciadas, parciais ou concluídas',()=>{
  for(const day of [key,next]){
    for(const partial of [true,false]){
      assert.throws(()=>G.reschedule({...base(),sessions:[{day,partial}]},key,next,[0],next));
    }
    assert.throws(()=>G.reschedule({...base(),run:{day}},key,next,[0],next));
  }
});
