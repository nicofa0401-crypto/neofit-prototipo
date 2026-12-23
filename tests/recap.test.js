const test=require('node:test');
const assert=require('node:assert/strict');
const R=require('../recap.js');
const W=require('../workout.js');
const today='2026-12-23';
const lift=(kg,reps=10,eq='barra',n='Supino reto')=>({n,kg,eq,reps});
const session=(day,id,...log)=>({id,day,startedAt:id,log,durationMs:45*60000,track:true,partial:false});

test('só meses fechados, com virada de ano e intervalos sem registro',()=>{
  assert.equal(R.latest('2027-01-01'),'2026-12');
  assert.equal(R.latest('2024-03-01'),'2024-02');
  const list=R.archive([session('2026-12-01',1,lift(20)),session('2026-08-20',2,lift(30))],today);
  assert.deepEqual(list.map(m=>m.count),[0,0,0,1]);
  assert.equal(list[0].month,'2026-11');
  assert.equal(R.archive([],today)[0].count,0);
});
test('duas sessões em um dia contam duas vezes no ranking e uma vez no calendário',()=>{
  const s=session('2026-11-02',1,lift(20),lift(20));
  const partial={...session('2026-11-01',2,lift(90)),partial:true};
  const [m]=R.archive([s,s,session(s.day,3,lift(20)),partial],today);
  assert.equal(m.count,2);
  assert.equal(m.partial,1);
  assert.deepEqual(m.days,[s.day]);
  assert.equal(m.stamps.length,4);
  assert.equal(m.stamps.flat().filter(Boolean).length,1);
  assert.equal(m.ranking[0].count,2);
  assert.equal(m.marks.length,0);
  assert.equal(R.time(m.duration),'1 h 30 min');
});
test('semana incompleta fica apenas no calendário integral e sessões sem carga contam',()=>{
  const [m]=R.archive(['01','30'].map((d,i)=>({...session('2026-11-'+d,i,lift(null)),track:false})),today);
  assert.equal(m.count,2);
  assert.ok(!m.stamps.flat().some(Boolean));
  assert.equal(m.marks.length,0);
  assert.equal(m.ranking.length,1);
});
test('recorde usa a linha de base anterior, com uma marca por exercício e recálculo após correção',()=>{
  const old=session('2026-10-01',1,lift(40));
  const a=session('2026-11-01',2,lift(41),lift(44,8),lift(50,10,'máquina'));
  const b=session('2026-11-02',3,lift(42),lift(45,8));
  const [m]=R.archive([b,old,a],today);
  assert.deepEqual(m.marks.map(x=>x.kg),[45]);
  const fixed=W.correct(b,1,43,8);
  assert.deepEqual(R.archive([fixed,old,a],today)[0].marks.map(x=>x.kg),[42]);
  assert.equal(R.archive([fixed,W.correct(old,0,50,10),a],today)[0].marks.length,0);
});
test('exportação privada omite nomes, identificadores e cargas sem mudar o histórico',()=>{
  const [m]=R.archive([session('2026-11-01',1,lift(30)),session('2026-11-02',2,lift(40))],today);
  m.profile='IDENTIDADE';
  const hidden=JSON.stringify(R.poster(m));
  assert.doesNotMatch(hidden,/IDENTIDADE|Supino|kg|reps|ranking/);
  const shown=R.poster(m,true);
  assert.deepEqual(shown.marks,[{n:'Supino reto',reps:10,kg:40}]);
  assert.doesNotMatch(JSON.stringify(shown),/IDENTIDADE|"id"/);
});
