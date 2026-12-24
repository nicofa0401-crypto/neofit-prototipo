const test=require('node:test');
const assert=require('node:assert/strict');
const L=require('../library.js');
const D=require('../demo.js');
const G=require('../agenda.js');
const W=require('../workout.js');
const P=require('../progress.js');
const R=require('../records.js');

test('todo exercício tem nome único, grupo, medida válida e demonstração',()=>{
  assert.ok(L.all.length>=150);
  assert.equal(new Set(L.all.map(e=>G.normalize(e.n))).size,L.all.length);
  for(const item of L.catalog()) {
    G.validate(item);
    assert.deepEqual(R.check('exercise:'+G.normalize(item.n),item),item,item.n);
  }
  for(const {n,demo} of L.all) {
    assert.match(D.draw(demo),/^<svg/,n);
    assert.equal(D.tips(demo).length,2,n);
  }
});
test('os desenhos ficam dentro do quadro e mantêm o tamanho do corpo',()=>{
  for(const name of D.names)for(let i=0;i<=8;i++) {
    const pose=D.pose(name,i/8);
    const points=[pose.head,...pose.lines.filter(Boolean).flat()];
    for(const [x,y] of points)assert.ok(x>=-4 && x<=204 && y>=-24 && y<=165,`${name}: ${x},${y}`);
  }
});
test('a figura parada mostra início e fim e os quadros do movimento mostram só uma posição',()=>{
  assert.match(D.draw('agachamento'),/dm-ghost/);
  assert.ok(!D.draw('agachamento',.5).includes('dm-ghost'));
  assert.ok(D.still('prancha') && !D.still('agachamento'));
  assert.equal(D.draw('inexistente'),'');
});
test('nomes de outros aplicativos levam ao exercício da biblioteca',()=>{
  assert.equal(L.find('barbell bench-press').n,'Supino reto');
  assert.equal(L.find('  SUPINO RETO ').n,'Supino reto');
  assert.equal(L.find('Exercício inventado'),null);
});
test('prancha e cardio usam tempo e ficam fora da evolução de carga',()=>{
  const plan=[{n:'Prancha',eq:'peso do corpo',sets:1,reps:30,kg:0,unit:'s'}];
  assert.equal(G.volume(plan[0]),'1 × 30 s');
  assert.throws(()=>G.validate({...plan[0],unit:'km'}),/segundos/);
  const state=W.complete({run:W.start(plan,'Core',true,1e12,'a'),sessions:[]},1e12+1000);
  assert.deepEqual(state.sessions[0].log[0],{i:0,set:1,n:'Prancha',eq:'peso do corpo',kg:0,reps:30,unit:'s'});
  assert.equal(P.lifts(state.sessions).length,0);
  assert.equal(R.check('session:a',state.sessions[0]).log[0].unit,'s');
});
