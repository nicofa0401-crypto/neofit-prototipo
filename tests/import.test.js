const test=require('node:test');
const assert=require('node:assert/strict');
const zlib=require('node:zlib');
const I=require('../import.js');
const R=require('../records.js');
const G=require('../agenda.js');
const P=require('../progress.js');
const C=require('../recap.js');

const file=(name,...parts)=>new File(parts,name);
const read=(name,...parts)=>I.read([file(name,...parts)]);
const local=(...a)=>new Date(a[0],a[1]-1,...a.slice(2)).getTime();
const HEVY='title,start_time,end_time,description,exercise_title,superset_id,exercise_notes,set_index,set_type,weight_kg,reps,distance_km,duration_seconds,rpe\n';
const STRONG='Date,Workout Name,Duration,Exercise Name,Set Order,Weight,Reps,Distance,Seconds,Notes,Workout Notes,RPE\n';
// Monta um ZIP mínimo com os arquivos informados.
function zip(files) {
  const parts=[], central=[];
  let at=0;
  for(const [name,data] of files) {
    const title=Buffer.from(name), packed=zlib.deflateRawSync(data), head=Buffer.alloc(30), entry=Buffer.alloc(46);
    head.writeUInt32LE(0x04034b50);head.writeUInt16LE(8,8);head.writeUInt32LE(packed.length,18);head.writeUInt32LE(data.length,22);head.writeUInt16LE(title.length,26);
    entry.writeUInt32LE(0x02014b50);entry.writeUInt16LE(8,10);entry.writeUInt32LE(packed.length,20);entry.writeUInt32LE(data.length,24);entry.writeUInt16LE(title.length,28);entry.writeUInt32LE(at,42);
    parts.push(head,title,packed);central.push(entry,title);at+=30+title.length+packed.length;
  }
  const list=Buffer.concat(central), end=Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50);end.writeUInt16LE(files.length,8);end.writeUInt16LE(files.length,10);end.writeUInt32LE(list.length,12);end.writeUInt32LE(at,16);
  return Buffer.concat([...parts,list,end]);
}
// Monta um arquivo FIT com uma definição por mensagem. fields: [número, tamanho, tipo, valor].
function fit(messages) {
  const body=Buffer.concat(messages.flatMap(([number,fields])=>{
    const head=Buffer.from([0x40,0,0,number&255,number>>8,fields.length,...fields.flatMap(([n,size,type])=>[n,size,type])]);
    const data=Buffer.alloc(1+fields.reduce((sum,f)=>sum+f[1],0));
    let at=1;
    for(const [,size,,value] of fields) {data.writeUIntLE(value,at,size);at+=size;}
    return [head,data];
  }));
  const head=Buffer.alloc(14);
  head[0]=14;head[1]=32;head.writeUInt32LE(body.length,4);head.write('.FIT',8,'latin1');
  return Buffer.concat([head,body,Buffer.alloc(2)]);
}
const FIT0=631065600, stamp=ms=>ms/1000-FIT0;

test('Hevy: datas, nomes, aquecimento, séries por tempo e textos com vírgula',async()=>{
  const row=(name,i,type,kg,reps,seconds='')=>`"Peito, ombro","30 Jun 2025, 19:56","30 Jun 2025, 20:56","linha\nnova","${name}",,"diz ""ok""",${i},${type},${kg},${reps},,${seconds},\n`;
  const {app,sessions,warmup,unit}=await read('workouts.csv',HEVY+row('Bench Press (Barbell)',0,'warmup',20,15)+row('Bench Press (Barbell)',1,'normal',62.5,8)+
    row('Plank',0,'normal','','',45)+row('Bench Press (Barbell)',2,'failure',60,6)+row('Meu exercício (Cable)',0,'normal',10,12));
  assert.deepEqual([app,warmup,unit,sessions.length],['Hevy',1,null,1]);
  const [s]=sessions;
  assert.deepEqual([s.title,s.day,s.startedAt,s.durationMs],['Peito, ombro','2025-06-30',local(2025,6,30,19,56),36e5]);
  assert.deepEqual(s.log,[{i:0,set:1,n:'Supino reto',eq:'barra',kg:62.5,reps:8},{i:0,set:2,n:'Supino reto',eq:'barra',kg:60,reps:6},
    {i:1,set:1,n:'Prancha',eq:'peso do corpo',kg:0,reps:45,unit:'s'},{i:2,set:1,n:'Meu exercício (Cable)',eq:'polia',kg:10,reps:12}]);
});
test('Strong: pede a unidade, converte libras e lê o formato com ponto e vírgula',async()=>{
  const found=await read('strong.csv',STRONG+'2020-09-15 11:22:57,Dia A,1h 43m,"Squat (Barbell)",1,225,5,0,0,,,\n2020-09-15 11:22:57,Dia A,1h 43m,"Squat (Barbell)",Rest Timer,0,0,0,90,,,\n2020-09-15 11:22:57,Dia A,1h 43m,"Squat (Barbell)",W,45,5,0,0,,,\n');
  assert.deepEqual([found.app,found.unit,found.warmup],['Strong','?',1]);
  assert.equal(found.sessions[0].durationMs,103*6e4);
  const state=I.save({sessions:[]},found.sessions,{pounds:true,now:5});
  assert.equal(state.sessions[0].log[0].kg,102.06);
  assert.deepEqual(state.sessions[0].from,{app:'Strong',at:5});
  const other=await read('strong.csv','"Workout #";"Date";"Workout Name";"Duration (sec)";"Exercise Name";"Set Order";"Weight (kg)";"Reps";"RPE";"Distance (meters)";"Seconds"\n"1";"2024-01-15 10:30:00";"Dia B";"3600";"Deadlift (Barbell)";"1";"140,5";"5";"";"";""\n');
  assert.deepEqual([other.unit,other.sessions[0].durationMs,other.sessions[0].log[0].kg],[null,36e5,140.5]);
});
test('listas de atividades do Garmin e do Strava viram atividades sem séries',async()=>{
  const garmin=await read('Activities.csv','Tipo de atividade,Data,Favorito,Título,Distância,Calorias,Tempo,FC Média\nCorrida,2026-11-02 06:10:00,false,Corrida matinal,"10,52","1,012",00:55:10,151\nNatação em piscina,2026-11-03 06:10:00,false,,"1,500",300,00:40:00,--\n');
  assert.deepEqual([garmin.app,garmin.sessions.length],['Garmin',2]);
  assert.deepEqual(garmin.sessions[1].activity,{kind:'Corrida',distance:10520,hr:151,kcal:1012});
  assert.equal(garmin.sessions[0].title,'Natação');
  const strava=await read('activities.csv','Activity ID,Activity Date,Activity Name,Activity Type,Elapsed Time,Distance\n1,"Jun 30, 2025, 10:56:12 PM",Pedal,Ride,3600,25.4\n');
  assert.equal(strava.sessions[0].startedAt,Date.UTC(2025,5,30,22,56,12));
  assert.equal(strava.sessions[0].activity.distance,25400);
});
test('FIT: musculação com séries e corrida só com totais',async()=>{
  const start=Date.UTC(2026,10,2,9), set=(kind,reps,weight,category,at)=>[225,[[254,4,0x86,stamp(at)],[0,4,0x86,40000],[3,2,0x84,reps],[4,2,0x84,weight*16],[5,1,0x02,kind],[6,4,0x86,stamp(at)],[7,2,0x84,category]]];
  const session=(at,sport,sub,distance)=>[18,[[253,4,0x86,stamp(at+18e5)],[2,4,0x86,stamp(at)],[7,4,0x86,18e5],[8,4,0x86,17e5],[9,4,0x86,distance],[5,1,0,sport],[6,1,0,sub],[16,1,2,133],[11,2,0x84,210]]];
  const strength=(await read('a.fit',fit([[0,[[0,1,0,4]]],set(1,10,60,0,start),set(0,0xffff,0,0xffff,start+6e4),set(1,8,62.5,0,start+12e4),session(start,10,20,0xffffffff)]))).sessions[0];
  assert.deepEqual(strength.log,[{i:0,set:1,n:'Supino',eq:'livre',kg:60,reps:10},{i:0,set:2,n:'Supino',eq:'livre',kg:62.5,reps:8}]);
  assert.deepEqual([strength.startedAt,strength.durationMs,strength.activity],[start,17e5,{kind:'Musculação',distance:null,hr:133,kcal:210}]);
  const run=(await read('b.fit.gz',zlib.gzipSync(fit([session(start,1,0,512345)])))).sessions[0];
  assert.deepEqual([run.title,run.activity.distance,run.log],['Corrida',5123,[]]);
});
test('TCX e GPX guardam totais e descartam o percurso',async()=>{
  const lap='<Lap StartTime="2026-11-02T09:00:00Z"><TotalTimeSeconds>600</TotalTimeSeconds><DistanceMeters>2000</DistanceMeters><Calories>90</Calories><AverageHeartRateBpm><Value>140</Value></AverageHeartRateBpm><Track><Trackpoint><Position><LatitudeDegrees>-23.5</LatitudeDegrees></Position><DistanceMeters>9</DistanceMeters></Trackpoint></Track></Lap>';
  const tcx=(await read('a.tcx',`<TrainingCenterDatabase><Activities><Activity Sport="Running"><Id>2026-11-02T09:00:00.000Z</Id>${lap}${lap}</Activity></Activities></TrainingCenterDatabase>`)).sessions[0];
  assert.deepEqual([tcx.durationMs,tcx.activity],[12e5,{kind:'Corrida',distance:4000,hr:140,kcal:180}]);
  const gpx=(await read('a.gpx','<gpx><trk><name>Volta &amp; meia</name><type>cycling</type><trkseg><trkpt lat="-23.5" lon="-46.6"><time>2026-11-02T09:00:00Z</time></trkpt><trkpt lat="-23.51" lon="-46.6"><time>2026-11-02T09:05:00Z</time><extensions><gpxtpx:hr>120</gpxtpx:hr></extensions></trkpt></trkseg></trk></gpx>')).sessions[0];
  assert.deepEqual([gpx.title,gpx.durationMs,gpx.activity],['Volta & meia',3e5,{kind:'Bicicleta',distance:1112,hr:120,kcal:null}]);
  assert.ok(!/23\.5/.test(JSON.stringify([tcx,gpx])));
});
test('Apple Saúde: lê o ZIP em pedaços e aceita o formato antigo e o novo',async()=>{
  const old='<Workout workoutActivityType="HKWorkoutActivityTypeRunning" duration="30.5" durationUnit="min" totalDistance="5.1" totalDistanceUnit="km" totalEnergyBurned="300" sourceName="Apple Watch" startDate="2023-01-01 07:00:00 -0300" endDate="2023-01-01 07:30:30 -0300"/>';
  const recent='<Workout workoutActivityType="HKWorkoutActivityTypeTraditionalStrengthTraining" duration="45" durationUnit="min" startDate="2026-01-02 07:00:00 -0300" endDate="2026-01-02 07:45:00 -0300">\n<WorkoutEvent type="x"/><WorkoutStatistics type="HKQuantityTypeIdentifierActiveEnergyBurned" sum="210.4" unit="kcal"/><WorkoutStatistics type="HKQuantityTypeIdentifierHeartRate" average="118.2" minimum="80" unit="count/min"/></Workout>';
  const noise='<Record type="HKQuantityTypeIdentifierStepCount" value="10"/>\n'.repeat(20000);
  const {app,sessions}=await read('exportar.zip',zip([['apple_health_export/export_cda.xml',Buffer.from('<x/>')],['apple_health_export/exportar.xml',Buffer.from('<HealthData>'+noise+old+noise+recent+'</HealthData>')]]));
  assert.deepEqual([app,sessions.length],['Apple Saúde',2]);
  assert.deepEqual(sessions[0].activity,{kind:'Musculação',distance:null,hr:118,kcal:210});
  assert.deepEqual([sessions[1].startedAt,sessions[1].durationMs,sessions[1].activity.distance],[Date.UTC(2023,0,1,10),1830000,5100]);
});
test('ZIP com vários treinos junta os arquivos e avisa os que falharam',async()=>{
  const gpx=day=>Buffer.from(`<gpx><trk><trkseg><trkpt lat="1" lon="1"><time>2026-11-0${day}T09:00:00Z</time></trkpt></trkseg></trk></gpx>`);
  const found=await read('treinos.zip',zip([['a.gpx',gpx(1)],['b.gpx',gpx(2)],['c.fit',Buffer.from('nada de útil aqui')],['foto.jpg',Buffer.from('x')]]));
  assert.deepEqual([found.sessions.length,found.ignored],[2,1]);
});
test('arquivos errados, danificados ou sem treinos explicam o problema',async()=>{
  await assert.rejects(read('foto.jpg','x'),/não é aceito/);
  await assert.rejects(read('a.csv','nome,idade\nana,3'),/colunas/);
  await assert.rejects(read('a.csv',''),/vazio/);
  await assert.rejects(read('a.fit',Buffer.from('1234567890123456')),/danificado/);
  await assert.rejects(read('a.fit',fit([[18,[[2,4,0x86,1e9]]]]).subarray(0,25)),/incompleto|danificado|nenhum/i);
  await assert.rejects(read('a.zip',Buffer.from('PK\x03\x04estragado')),/danificado/);
  await assert.rejects(read('a.gpx','<gpx></gpx>'),/Nenhum treino/);
  // Data impossível ou no futuro não entra.
  const {sessions,ignored}=await read('a.csv',HEVY+'A,31 Feb 2025,,,Plank,,,0,normal,,,,30,\nB,30 Jun 2199,,,Plank,,,0,normal,,,,30,\nC,30 Jun 2025,,,Plank,,,0,normal,,,,30,\n');
  assert.deepEqual([sessions.length,ignored],[1,2]);
});
test('importar de novo não duplica, treino parecido é marcado e o lote pode ser desfeito',async()=>{
  const csv=HEVY+'A,"30 Jun 2025, 19:56",,,Plank,,,0,normal,,,,30,\nB,"29 Jun 2025, 19:56",,,Plank,,,0,normal,,,,30,\n';
  const first=await read('a.csv',csv), own={id:'meu',title:'Meu',day:'2025-06-29',startedAt:local(2025,6,29,19,58),durationMs:1,track:true,partial:false,log:[]};
  assert.deepEqual(I.compare(first.sessions,[own]),['novo','parecido']);
  const state=I.save({sessions:[own]},first.sessions,{now:7});
  assert.deepEqual(state.sessions.map(s=>s.title),['A','Meu','B']);
  assert.deepEqual(I.compare((await read('a.csv',csv)).sessions,state.sessions),['igual','igual']);
  assert.equal(I.save(state,first.sessions).sessions.length,3);
  assert.deepEqual(I.batches(state.sessions),[{key:'7|Hevy',app:'Hevy',at:7,count:2}]);
  assert.deepEqual(I.undo(state,'7|Hevy').sessions,[own]);
});
test('atividade importada conta no progresso, mas não conclui o treino de força planejado',async()=>{
  const {sessions}=await read('a.csv','Tipo de atividade,Data,Título,Distância,Tempo\nCorrida,2026-11-02 06:10:00,Corrida,5,00:30:00\n');
  assert.deepEqual(R.check('session:'+sessions[0].id,sessions[0]),sessions[0]);
  const plan=unit=>({agenda:{'2026-11-02':{t:'X',ex:[{n:'a',eq:'b',sets:1,reps:9,kg:0,...(unit?{unit}:{})}]}},moved:{},run:null,sessions});
  const strength=G.entry(plan(),'2026-11-02','2026-11-05'), cardio=G.entry(plan('min'),'2026-11-02','2026-11-05');
  assert.deepEqual([strength.status,strength.activity.id],['Pendente',sessions[0].id]);
  assert.deepEqual([cardio.status,cardio.activity],['Concluído',undefined]);
  assert.equal(P.summary(sessions,'2026-11-05').count,1);
  assert.equal(C.archive(sessions,'2026-12-05')[0].duration,18e5);
});
