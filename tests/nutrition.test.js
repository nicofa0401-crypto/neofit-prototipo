const test=require('node:test');
const assert=require('node:assert/strict');
const N=require('../nutrition.js');
const today='2027-01-01', before='2026-12-31';
const meal=(id,more={})=>({id,type:'Lanche',desc:'Iogurte',time:'16:20',...more});
const drink=(id,more={})=>({id,type:'Água',ml:250,count:1,time:'10:00',...more});
const freeze=o=>{if(o && typeof o==='object'){Object.values(o).forEach(freeze);Object.freeze(o);}return o;};

test('cada dia é independente, aceita refeições repetidas e não altera o estado recebido',()=>{
  let n=freeze(N.fresh());
  n=freeze(N.saveMeal(n,before,meal('a'),today));
  n=freeze(N.saveMeal(n,today,meal('b',{time:'18:00'}),today));
  n=freeze(N.saveMeal(n,today,meal('c',{time:'09:00'}),today));
  n=freeze(N.saveMeal(n,today,meal('d',{time:''}),today));
  assert.deepEqual(N.day(n,today).meals.map(m=>m.id),['c','b','d']);
  const yesterday=N.day(n,before);
  n=freeze(N.saveMeal(n,today,meal('b',{desc:'Fruta',time:'08:00'}),today));
  assert.deepEqual(N.day(n,today).meals.map(m=>m.desc),['Fruta','Iogurte','Iogurte']);
  n=N.removeMeal(n,today,'c');
  assert.equal(N.day(n,today).meals.length,2);
  assert.equal(N.day(n,before),yesterday);
});
test('datas futuras, horários inválidos e registros vazios são recusados',()=>{
  const n=N.fresh();
  assert.throws(()=>N.saveMeal(n,'2027-01-02',meal('a'),today),/hoje/);
  assert.throws(()=>N.saveMeal(n,'2026-02-30',meal('a'),today),/hoje/);
  assert.throws(()=>N.saveMeal(n,today,meal('a',{time:'25:00'}),today),/horário/);
  assert.throws(()=>N.saveMeal(n,today,meal('a',{desc:'  '}),today),/Escreva/);
  assert.throws(()=>N.saveMeal(n,today,meal('a',{kcal:NaN}),today),/Energia/);
  assert.throws(()=>N.saveMeal(n,today,meal('a',{prot:-1}),today),/Proteínas/);
  assert.equal(N.day(N.saveMeal(n,today,meal('a',{desc:'',kcal:0}),today),today).meals[0].kcal,0);
  assert.equal(N.day(N.saveMeal(n,today,meal('a',{desc:'',photo:'f'}),today),today).meals[0].photo,'f');
});
test('números em português e valores ausentes continuam ausentes na soma',()=>{
  assert.deepEqual(['2.400','2400','12,5','12.5','1.234,5','0',' '].map(N.parse),[2400,2400,12.5,12.5,1234.5,0,null]);
  assert.ok(['abc','-3','1,2,3','2.40.0'].every(s=>Number.isNaN(N.parse(s))));
  let n=N.saveMeal(N.fresh(),today,meal('a',{kcal:200,prot:0.1}),today);
  n=N.saveMeal(n,today,meal('b',{prot:0.2}),today);
  const totals=N.totals(N.day(n,today).meals);
  assert.deepEqual(totals.kcal,{sum:200,missing:1});
  assert.deepEqual(totals.prot,{sum:0.3,missing:0});
  assert.deepEqual(totals.fat,{sum:null,missing:2});
});
test('bebidas somam volume, podem ser corrigidas e um dia vazio deixa de ser marcado',()=>{
  let n=N.saveDrink(N.fresh(),today,drink('a',{count:3}),today);
  n=N.saveDrink(n,today,drink('b',{type:'Café',ml:50}),today);
  assert.equal(N.volume(N.day(n,today).drinks),800);
  n=N.saveDrink(n,today,drink('a',{count:1}),today);
  assert.equal(N.volume(N.day(n,today).drinks),300);
  assert.throws(()=>N.saveDrink(n,today,drink('c',{count:0}),today),/quantidade/);
  assert.throws(()=>N.saveDrink(n,'2027-01-02',drink('c'),today),/hoje/);
  n=N.removeDrink(N.removeDrink(n,today,'a'),today,'b');
  assert.equal(N.hasRecord(n,today),false);
  assert.deepEqual(n.days,{});
});
test('mudar fase ou metas vale do dia em diante e cada fase guarda as suas metas',()=>{
  let n=N.saveGoals(N.fresh(),'bulking',{kcal:3000,water:3000},before);
  assert.equal(N.target(n,before).id,N.FREE);
  n=N.choose(n,'bulking',before);
  n=N.choose(n,'cutting',today);
  assert.equal(N.target(n,before).goals.kcal,3000);
  assert.equal(N.target(n,today).name,'Cutting');
  assert.equal(N.target(n,today).goals.kcal,null);
  n=N.saveGoals(n,'cutting',{kcal:2000,prot:150,water:null},today);
  assert.equal(N.target(n,today).goals.prot,150);
  assert.equal(N.target(n,today).goals.water,null);
  assert.equal(n.periods.length,2);
  assert.equal(N.choose(n,'bulking','2027-02-01').periods.at(-1).goals.kcal,3000);
  assert.equal(N.target(N.fresh(),today).goals.water,2000);
  assert.throws(()=>N.saveGoals(n,'cutting',{kcal:0},today),/Energia/);
  assert.throws(()=>N.saveGoals(n,'cutting',{water:375},today),/copos/);
});
test('dieta própria é ativada ao criar, editada sem reescrever o passado e excluída com segurança',()=>{
  const diet={id:'x',name:' Plano A ',notes:'',goals:{kcal:2400,water:2000}};
  let n=N.saveDiet(N.fresh(),diet,before);
  assert.equal(N.target(n,before).name,'Plano A');
  n=N.saveDiet(n,{...diet,name:'Plano B',goals:{kcal:2200,water:2000}},today);
  assert.equal(N.target(n,before).goals.kcal,2400);
  assert.equal(N.target(n,today).goals.kcal,2200);
  assert.throws(()=>N.saveDiet(n,{...diet,id:'y',name:'plano b'},today),/Já existe/);
  assert.throws(()=>N.saveDiet(n,{...diet,id:'y',name:'CUTTING'},today),/Já existe/);
  assert.throws(()=>N.saveDiet(n,{...diet,id:'y',name:' '},today),/nome/);
  const idle=N.saveDiet(N.choose(n,'cutting',today),{...diet,name:'Plano C'},today);
  assert.equal(N.target(idle,today).id,'cutting');
  n=N.removeDiet(n,'x',today);
  assert.equal(N.target(n,today).id,N.FREE);
  assert.equal(N.target(n,before).name,'Plano A');
});
test('a migração separa os exemplos e preserva o que a pessoa anotou',()=>{
  const sample={type:'Café da manhã',desc:'Ovos, pão integral e banana',kcal:420,prot:28,carb:52,fat:14,time:'08:10',ph:'prato.jpg'};
  const old={phase:'custom',day:4,waterGoal:8,water:{4:7,1:2},
    custom:{name:'Dieta da nutri',kcal:'2400',prot:'150',carb:'',fat:'x',water:10,obs:'Sem lactose'},
    meals:{4:[sample,{...sample,type:'Almoço'}],1:[{type:'Lanche',desc:'Fruta',kcal:'90',prot:'',carb:'',fat:'',time:'16:00',ph:'blob:x'}]}};
  const state=N.migrate({nutri:old,posts:[1]},'2026-12-23'), n=state.nutri;
  assert.deepEqual(Object.keys(n.days).sort(),['2026-12-15','2026-12-18']);
  assert.deepEqual(N.day(n,'2026-12-18').meals.map(m=>m.type),['Almoço']);
  assert.equal(N.volume(N.day(n,'2026-12-18').drinks),500);
  const snack=N.day(n,'2026-12-15').meals[0];
  assert.deepEqual([snack.kcal,snack.prot,snack.photo],[90,null,null]);
  const plan=N.target(n,'2026-12-23');
  assert.deepEqual(plan,{id:'v1',name:'Dieta da nutri',goals:{kcal:2400,prot:150,carb:null,fat:null,water:2500}});
  assert.equal(state.legacyNutri,old);
  assert.equal(N.migrate(state,today),state);
  const demo=N.migrate({nutri:{phase:'Bulking',custom:null,water:{4:5},meals:{4:[sample]}}},'2026-12-23').nutri;
  assert.deepEqual(demo.days,{});
  assert.equal(N.target(demo,'2026-12-23').id,'bulking');
});
test('fotos em uso são listadas para a limpeza de sobras',()=>{
  let n=N.saveMeal(N.fresh(),today,meal('a',{photo:'p1'}),today);
  n=N.saveMeal(n,before,meal('b',{photo:'p2'}),today);
  assert.deepEqual([...N.photos(n)].sort(),['p1','p2']);
});
