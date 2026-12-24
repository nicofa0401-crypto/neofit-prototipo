// Biblioteca de exercícios. Cada item traz nome, equipamento, demonstração e nomes usados por outros aplicativos.
// A demonstração é um desenho próprio, compartilhado por exercícios com o mesmo movimento. Ver demo.js.
const Library=(() => {
  const DATA={
    Peito:`Supino reto|barra|supino|bench press;barbell bench press;supino reto barra
Supino inclinado|halteres|inclinado|incline bench press dumbbell;incline dumbbell bench press;incline dumbbell press
Supino declinado|barra|supino|decline bench press;decline barbell bench press
Crucifixo|halteres|abrir|chest fly dumbbell;dumbbell fly;dumbbell chest fly
Crossover|polia|abrir|cable crossover;cable fly;cable fly crossovers
Peck deck|máquina|abrir|pec deck;butterfly pec deck;chest fly machine;butterfly
Flexão de braço|peso do corpo|flexao|push up;pushup;push ups
Crucifixo inclinado|halteres|abrir|incline chest fly dumbbell;incline dumbbell fly
Supino com halteres|halteres|supino|bench press dumbbell;dumbbell bench press
Pullover|halter|pullover|pullover dumbbell;dumbbell pullover
Supino inclinado com barra|barra|inclinado|incline bench press;incline bench press barbell;incline barbell bench press
Supino na máquina|máquina|supinosentado|chest press machine;chest press;machine chest press;seated chest press
Supino inclinado na máquina|máquina|supinosentado|incline chest press machine
Supino no Smith|Smith|supino|bench press smith machine;smith machine bench press
Supino inclinado no Smith|Smith|inclinado|incline bench press smith machine
Crossover de baixo para cima|polia|abrir|low cable fly;low cable fly crossovers
Flexão inclinada|peso do corpo|flexao|incline push up;incline push ups
Flexão com joelhos apoiados|peso do corpo|flexao|knee push up;push up knees;kneeling push up
Mergulho para peito|paralela|mergulho|chest dip;chest dips`,
    Costas:`Puxada frontal|máquina|puxada|lat pulldown;lat pulldown cable;lat pulldown machine
Remada curvada|barra|remadacurvada|bent over row;bent over row barbell;barbell row
Remada baixa|polia|remada|seated cable row;seated row cable;cable row;seated cable row v grip cable
Barra fixa|peso do corpo|barrafixa|pull up;pullup;pull ups
Pulldown|polia|pulldown|straight arm pulldown;straight arm lat pulldown cable
Puxada com triângulo|máquina|puxada|lat pulldown close grip cable;v bar lat pulldown;close grip lat pulldown
Puxada supinada|máquina|puxada|reverse grip lat pulldown;reverse grip lat pulldown cable;underhand lat pulldown
Barra fixa supinada|peso do corpo|barrafixa|chin up;chinup;chin ups
Barra fixa assistida|máquina|barrafixa|pull up assisted;assisted pull up;chin up assisted
Remada unilateral|halter|remadacurvada|dumbbell row;one arm dumbbell row;single arm dumbbell row
Remada cavalinho|barra|remadacurvada|t bar row;t bar row machine
Remada na máquina|máquina|remada|seated row machine;machine row;iso lateral row machine
Remada com apoio no peito|halteres|remadacurvada|chest supported row;chest supported incline row dumbbell;chest supported dumbbell row
Remada invertida|barra|remadainvertida|inverted row;body row
Levantamento terra|barra|terra|deadlift;deadlift barbell;barbell deadlift
Extensão lombar|banco|lombar|back extension;back extension hyperextension;hyperextension
Encolhimento|halteres|encolher|shrug;shrug dumbbell;dumbbell shrug
Encolhimento com barra|barra|encolher|shrug barbell;barbell shrug`,
    Pernas:`Agachamento livre|barra|agachamento|squat;squat barbell;barbell squat;back squat;back squat barbell
Leg press|máquina|legpress|leg press machine;leg press horizontal machine
Cadeira extensora|máquina|extensora|leg extension;leg extension machine
Mesa flexora|máquina|flexora|lying leg curl;lying leg curl machine;leg curl
Stiff|barra|stiff|romanian deadlift;romanian deadlift barbell;stiff leg deadlift;straight leg deadlift
Afundo|halteres|afundo|lunge;lunge dumbbell;dumbbell lunge
Elevação pélvica|barra|pelvica|hip thrust;hip thrust barbell;barbell hip thrust
Agachamento frontal|barra|agachamento|front squat;front squat barbell
Agachamento goblet|halter|goblet|goblet squat;goblet squat kettlebell
Agachamento sumô|halter|goblet|sumo squat;sumo squat dumbbell
Agachamento no Smith|Smith|agachamento|squat smith machine;smith machine squat
Agachamento no hack|máquina|agachamento|hack squat;hack squat machine
Agachamento búlgaro|halteres|bulgaro|bulgarian split squat;split squat
Agachamento com peso do corpo|peso do corpo|agachamentolivre|squat bodyweight;bodyweight squat;air squat
Passada|halteres|afundo|walking lunge;walking lunge dumbbell
Subida no banco|halteres|subida|step up;dumbbell step up
Cadeira flexora|máquina|flexorasentada|seated leg curl;seated leg curl machine
Flexora em pé|máquina|flexorape|standing leg curl;standing leg curls
Stiff com halteres|halteres|stiff|romanian deadlift dumbbell;dumbbell romanian deadlift
Levantamento terra sumô|barra|terra|sumo deadlift;sumo deadlift barbell
Cadeira adutora|máquina|adutora|hip adduction machine;hip adduction;hip adductor
Agachamento isométrico na parede|peso do corpo|parede|wall sit||s:30`,
    Glúteos:`Glúteo na polia|polia|coice|glute kickback;cable kickback;cable glute kickback
Glúteo quatro apoios|peso do corpo|quatroapoios|donkey kick;glute kickback on floor
Glúteo na máquina|máquina|coice|glute kickback machine;rear kick machine
Ponte de glúteo|peso do corpo|ponte|glute bridge
Elevação pélvica na máquina|máquina|pelvica|hip thrust machine
Elevação pélvica unilateral|peso do corpo|ponte|single leg glute bridge;single leg hip thrust
Cadeira abdutora|máquina|abdutora|hip abduction machine;hip abduction;hip abductor
Abdução em pé na polia|polia|abducao|standing hip abduction;cable hip abduction
Abdução com elástico|elástico|abducao|lateral band walks;banded hip abduction
Balanço com kettlebell|kettlebell|balanco|kettlebell swing;kettlebell swings`,
    Panturrilha:`Panturrilha em pé|máquina|panturrilha|standing calf raise;standing calf raise machine;calf raise
Panturrilha sentado|máquina|panturrilhasentada|seated calf raise;seated calf raise machine
Panturrilha no leg press|máquina|panturrilhalegpress|calf press machine;calf press;leg press calf raise
Panturrilha no Smith|Smith|panturrilha|standing calf raise smith;calf raise smith machine
Panturrilha com halteres|halteres|panturrilha|standing calf raise dumbbell;dumbbell calf raise
Panturrilha unilateral|peso do corpo|panturrilha|single leg standing calf raise;single leg calf raise
Panturrilha livre|peso do corpo|panturrilha|standing calf raise bodyweight;bodyweight calf raise`,
    Ombros:`Desenvolvimento|halteres|desenvolvimento|shoulder press dumbbell;dumbbell shoulder press;seated shoulder press dumbbell
Elevação lateral|halteres|lateral|lateral raise;lateral raise dumbbell;dumbbell lateral raise
Elevação frontal|halteres|frontal|front raise;front raise dumbbell
Crucifixo inverso|halteres|inverso|reverse fly;rear delt reverse fly dumbbell;reverse fly dumbbell
Desenvolvimento com barra|barra|desenvolvimento|overhead press;overhead press barbell;military press;standing military press barbell
Desenvolvimento na máquina|máquina|desenvolvimento|shoulder press machine;machine shoulder press;seated shoulder press machine
Desenvolvimento Arnold|halteres|desenvolvimento|arnold press;arnold press dumbbell
Elevação lateral na polia|polia|lateral|lateral raise cable;cable lateral raise;single arm lateral raise cable
Elevação lateral na máquina|máquina|lateral|lateral raise machine
Elevação frontal na polia|polia|frontal|front raise cable;cable front raise
Crucifixo inverso na máquina|máquina|inversomaquina|rear delt reverse fly machine;reverse fly machine;reverse pec deck
Face pull|polia|facepull|face pull cable
Remada alta|barra|remadaalta|upright row;upright row barbell
Rotação externa|elástico|rotacao|external rotation;band external rotation`,
    Bíceps:`Rosca direta|barra|rosca|bicep curl barbell;barbell curl;barbell bicep curl
Rosca martelo|halteres|rosca|hammer curl;hammer curl dumbbell
Rosca alternada|halteres|rosca|bicep curl dumbbell;dumbbell curl;dumbbell bicep curl
Rosca direta na polia|polia|rosca|bicep curl cable;cable curl
Rosca com barra W|barra W|rosca|ez bar biceps curl;ez bar curl;bicep curl ez bar
Rosca concentrada|halter|roscasentada|concentration curl;concentration curl dumbbell
Rosca Scott|barra W|scott|preacher curl barbell;preacher curl;preacher curl ez bar
Rosca Scott na máquina|máquina|scott|preacher curl machine
Rosca inclinada|halteres|roscasentada|incline curl dumbbell;seated incline curl dumbbell;incline dumbbell curl
Rosca na máquina|máquina|scott|bicep curl machine
Rosca martelo na corda|polia|rosca|rope cable curl;hammer curl cable;cross body hammer curl rope`,
    Tríceps:`Tríceps pulley|polia|tricepspolia|triceps pushdown;triceps pushdown cable;tricep pushdown
Tríceps testa|barra W|testa|skullcrusher;skullcrusher barbell;skull crusher;lying triceps extension
Tríceps corda|polia|tricepspolia|triceps rope pushdown;rope pushdown
Tríceps francês|halter|frances|overhead triceps extension;triceps extension dumbbell;seated triceps extension
Tríceps francês na polia|polia|frances|overhead triceps extension cable;cable overhead triceps extension
Tríceps coice|halteres|tricepscoice|triceps kickback;triceps kickback dumbbell
Tríceps banco|banco|mergulhobanco|bench dip;bench dips
Tríceps na máquina|máquina|tricepspolia|triceps extension machine;triceps press machine
Mergulho nas paralelas|paralela|mergulho|triceps dip;dips;dip
Mergulho assistido|máquina|mergulho|triceps dip assisted;assisted dip
Supino fechado|barra|supino|bench press close grip barbell;close grip bench press
Flexão diamante|peso do corpo|flexao|diamond push up;diamond push ups`,
    Antebraço:`Rosca de punho|barra|punho|wrist curl;seated palms up wrist curl;wrist curl barbell
Rosca de punho inversa|barra|punho|reverse wrist curl;seated wrist extension barbell
Rosca inversa|barra|rosca|reverse curl;reverse curl barbell
Caminhada do fazendeiro|halteres|caminhadapeso|farmers walk;farmer s walk;farmers carry||s:40`,
    Abdômen:`Abdominal reto|peso do corpo|abdominal|crunch;crunches
Abdominal na máquina|máquina|abdominalmaquina|crunch machine;ab crunch machine
Abdominal na polia|polia|abdominalpolia|cable crunch;cable crunch kneeling
Abdominal infra|peso do corpo|infra|lying leg raise;leg raise;reverse crunch
Elevação de pernas na barra|barra|pernasbarra|hanging leg raise;hanging knee raise
Abdominal completo|peso do corpo|remador|sit up;situp;sit ups
Abdominal bicicleta|peso do corpo|bicicletachao|bicycle crunch;bicycle crunches
Abdominal oblíquo|peso do corpo|abdominal|oblique crunch;side crunch
Rotação russa|peso do corpo|russa|russian twist;russian twist bodyweight;russian twist weighted
Roda abdominal|roda|roda|ab wheel;ab wheel rollout
Prancha|peso do corpo|prancha|plank||s:30
Prancha lateral|peso do corpo|pranchalateral|side plank||s:30
Inseto morto|peso do corpo|insetomorto|dead bug
Perdigueiro|peso do corpo|perdigueiro|bird dog
Escalador|peso do corpo|escalador|mountain climber;mountain climbers||s:30`,
    Cardio:`Corrida|livre|corrida|running;run;outdoor run||min:20
Esteira|máquina|corrida|treadmill;running treadmill;treadmill running||min:20
Caminhada|livre|caminhada|walking;walk||min:30
Bicicleta|livre|bike|cycling;bike;outdoor cycling||min:30
Bicicleta ergométrica|máquina|bike|stationary bike;exercise bike;cycling indoor;indoor cycling||min:20
Elíptico|máquina|caminhada|elliptical trainer;elliptical machine;elliptical||min:20
Escada|máquina|subida|stair machine;stair machine steps;stair stepper;climbing stairs||min:15
Remo ergométrico|máquina|remo|rowing machine;rower;rowing||min:10
Pular corda|corda|corda|jump rope||min:5
Natação|livre|natacao|swimming||min:30
Polichinelo|peso do corpo|polichinelo|jumping jack;jumping jacks||s:40
Burpee|peso do corpo|burpee|burpees
Salto na caixa|caixa|salto|box jump
Corda naval|corda|cordanaval|battle ropes;battle rope||s:30`,
    'Corpo todo':`Arremesso|barra|arremesso|clean and jerk
Primeiro tempo do arremesso|barra|clean|power clean;clean;hang clean
Arranco|barra|arremesso|snatch;power snatch;snatch barbell
Agachamento com desenvolvimento|barra|thruster|thruster;thruster barbell;dumbbell thruster
Levantamento turco|kettlebell|turco|turkish get up
Alongamento|livre|alongar|stretching||min:10
Mobilidade|livre|alongar|mobility;warm up||min:10`
  };
  const plain=text=>text.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
  const groups=Object.keys(DATA), all=[], index=new Map();
  for(const group of groups)for(const line of DATA[group].split('\n')) {
    const [n,eq,demo,names,,time]=line.split('|');
    const [unit,amount]=(time||'').split(':');
    // Tempo e repetições usam o mesmo campo. unit diz como ler o número.
    const item={n,eq,group,demo,names:names.split(';'),...(unit?{unit,amount:Number(amount)}:{})};
    all.push(item);
    // O nome exato da biblioteca vale mais que um apelido.
    index.set(plain(n),item);
    for(const name of names.split(';'))if(!index.has(plain(name)))index.set(plain(name),item);
  }
  const find=name=>index.get(plain(String(name||''))) || null;
  // Exercício pronto para entrar em uma ficha.
  const entry=({n,eq,group,unit,amount})=>({n,eq,group,sets:unit==='min'?1:3,reps:amount||12,kg:0,rest:unit==='min'?60:90,...(unit?{unit}:{})});
  return {groups,all,find,plain,catalog:()=>all.map(entry)};
})();
if(typeof module!=='undefined')module.exports=Library;
