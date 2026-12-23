const test=require('node:test');
const assert=require('node:assert/strict');
const P=require('../progress.js');
const W=require('../workout.js');
const today='2027-01-04';
const lift=(kg,reps=10,eq='barra')=>({n:'Supino',eq,kg,reps});
const session=(day,id,kg=20)=>({day,id,startedAt:id,log:[lift(kg)],track:true,partial:false});

test('dia único, sessões distintas e semana de segunda a domingo na virada de ano',()=>{
  const first=session('2026-12-27',1);
  const list=[first,session('2027-01-03',2),session('2027-01-03',3),first,
    {...session(today,4),partial:true},session('2027-01-12',5)];
  const a=P.summary(list,today);
  assert.deepEqual([a.count,a.days,a.sequence,a.longest,a.goal],[3,2,2,2,5]);
  assert.equal(P.summary(list,'2027-01-11').sequence,0);
  assert.equal(P.summary(list,'2027-01-11').longest,2);
  assert.equal(P.summary([],today).goal,1);
});
test('dias sem cargas valem para constância e as conquistas têm a data real',()=>{
  const list=['2026-12-14','2026-12-15','2026-12-21','2026-12-22','2026-12-28','2026-12-29',today]
    .map((day,i)=>({...session(day,i,null),track:false}));
  const result=P.summary(list,today);
  assert.deepEqual(result.groups,[]);
  assert.equal(result.sequence,4);
  assert.deepEqual(result.earned.map(a=>a.day),[today,today,'2026-12-28','2026-12-14']);
});
test('primeira marca, séries da mesma sessão, cargas iguais e equipamentos diferentes não geram recorde',()=>{
  const a=session('2026-12-30',1);
  a.log.push(lift(30),lift(40,8),lift(50,10,'halteres'));
  const b=session(today,2,30);
  const result=P.summary([b,a],today);
  assert.equal(result.groups.length,3);
  assert.equal(result.groups[0].points.length,2);
  assert.equal(result.earned.length,1);
  const fixed=P.summary([W.correct(b,0,30.5,10),a],today);
  assert.equal(fixed.groups[0].points[1].record,true);
  assert.equal(fixed.earned[0].name,'Primeiro recorde de carga');
  assert.equal(P.summary([W.correct(b,0,30.5,9),a],today).earned.length,1);
});
test('gráfico preserva carga zero e lacunas e compara os máximos de cada semana',()=>{
  const points=[session('2026-12-20',1,0),session('2026-12-29',2,22.5),session('2026-12-30',3,20)];
  const group=P.summary(points,today).groups[0];
  const data=P.chart(group.points,'weeks',today);
  assert.deepEqual(data.series.map(s=>s.kg),[null,null,0,null,22.5,null]);
  assert.equal(data.delta,22.5);
  assert.equal(data.series[4].id,2);
  assert.equal(P.chart(group.points,'weeks','2027-06-30').peak,null);
});
test('trimestre civil parcial e últimos 12 meses respeitam seus limites',()=>{
  const points=[{day:'2026-01-31',kg:90},{day:'2026-02-01',kg:40},
    {day:'2026-10-31',kg:70},{day:'2026-11-01',kg:12},{day:today,kg:10}];
  const year=P.chart(points,'year',today);
  assert.equal(year.series.length,12);
  assert.equal(year.peak,70);
  assert.equal(year.delta,-30);
  const quarter=P.chart(points,'quarter',today);
  assert.equal(quarter.series[0].day,'2026-11-01');
  assert.equal(quarter.peak,12);
  assert.equal(quarter.delta,-2);
});
