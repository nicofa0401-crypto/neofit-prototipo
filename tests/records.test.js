const test=require('node:test');
const assert=require('node:assert/strict');
const R=require('../records.js');
const N=require('../nutrition.js');

const base=()=>({tourDone:true,parts:{series:true,nutri:true,comu:true,dicas:true},privacy:'Privado',profile:{name:'Ana',bio:''},
  favorites:['model-Pernas','own-t1'],sessions:[{id:'s2',title:'Peito',day:'2026-12-22',startedAt:2e12,durationMs:10,track:true,partial:false,
    log:[{i:0,set:1,n:'Supino reto',eq:'barra',kg:0,reps:10}]},{id:'s1',title:'Costas',day:'2026-12-21',startedAt:1e12,durationMs:10,track:false,
    partial:true,log:[{i:0,set:1,n:'Remada',eq:'polia',kg:null,reps:null}]},
    {id:'imp-1',title:'Corrida',day:'2026-12-20',startedAt:9e11,durationMs:10,track:true,partial:false,log:[],activity:{kind:'Corrida',distance:5000,hr:null,kcal:300},from:{app:'Garmin',at:5}}],
  recovery:{'2026-12-22':{sleep:450,energy:4,soreness:null}},
  agenda:{'2026-12-22':{t:'Peito',ex:[{n:'Supino reto',sets:3,reps:10,kg:40,eq:'barra'}]}},moved:{'2026-12-20':{0:'2026-12-22'}},
  customExercises:[{n:'Meu exercício',eq:'Livre',group:'Peito',sets:3,reps:10,kg:0,rest:0}],
  templates:[{id:'t1',at:5,t:'Ficha',ex:[{n:'Supino reto',sets:3,reps:10,kg:40,eq:'barra'}]}],
  run:{id:'ativo'},chats:{demo:1},posts:[],
  nutri:{version:2,days:{'2026-12-22':{meals:[{id:'m1',type:'Almoço',desc:'x',time:'12:00',kcal:0,prot:null,carb:null,fat:null,photo:'p1'}],
    drinks:[{id:'d1',type:'Água',ml:250,count:2,time:''}]}},diets:[{id:'x',name:'Minha',notes:'',goals:{kcal:2000,prot:null,carb:null,fat:null,water:2000}}],
    goals:{bulking:{kcal:3000,prot:null,carb:null,fat:null,water:null}},
    periods:[{from:'2026-12-01',plan:'x',name:'Minha',goals:{kcal:2000,prot:null,carb:null,fat:null,water:2000}}]}});

test('o estado volta igual depois de virar registros validados',()=>{
  const state=base(), map=new Map([...R.decompose(state)].map(([key,value])=>[key,R.check(key,value)]));
  assert.deepEqual(R.compose(state,map),state);
});
test('sessão em andamento e comunidade de demonstração não viram registros',()=>{
  assert.ok(![...R.decompose(base())].some(([key,value])=>/ativo|demo/.test(key+JSON.stringify(value))));
});
test('valores fora do formato são recusados e campos extras saem',()=>{
  const meal={id:'m1',day:'2026-12-22',type:'Almoço',desc:'',time:'12:00',kcal:1,prot:null,carb:null,fat:null,photo:null};
  assert.equal(R.clean('meal:m1',{...meal,extra:1}).extra,undefined);
  for(const change of [{time:'<b>'},{id:'m2'},{day:'2026-02-30'},{kcal:'1'},{kcal:-1},{photo:'../x'},{type:'<img>'}])
    assert.equal(R.clean('meal:m1',{...meal,...change}),undefined,JSON.stringify(change));
  for(const key of ['toString:x','__proto__','outra:1','meal','profile:x',null])assert.equal(R.clean(key,meal),undefined);
  assert.equal(R.clean('meal:m1',null),null);
});
test('fichas antigas ganham identificador e mantêm os favoritos',()=>{
  let n=0;
  const plan=t=>({t,ex:[]});
  const next=R.migrate({templates:[plan('nova'),plan('velha')],favorites:['own-1','model-Pernas','own-9']},()=>'id'+n++,100);
  assert.deepEqual(next.favorites,['own-id1','model-Pernas']);
  assert.equal(next.templates[1].t,'velha');
  assert.ok(next.templates[0].at>next.templates[1].at);
  assert.equal(R.migrate(next),next);
});
test('edição prevalece sobre exclusão e a mais recente vence',()=>{
  assert.equal(R.localWins(null,{},9,1),false);
  assert.equal(R.localWins({},null,0,9),true);
  assert.equal(R.localWins({},{},2,1),true);
  assert.equal(R.localWins({},{},1,1),false);
});
test('a ordem dos campos não altera a comparação',()=>{
  assert.equal(R.hash({a:1,b:[2,null]}),R.hash({b:[2,null],a:1}));
  assert.notEqual(R.hash({a:1}),R.hash({a:2}));
  assert.equal(R.hash(null),'');
});
