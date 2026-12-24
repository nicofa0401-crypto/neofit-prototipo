// Demonstrações dos exercícios em desenho vetorial próprio. Uma figura articulada passa da posição inicial à final.
// Ângulos em graus na tela: 0 aponta para a direita, 90 para baixo, -90 para cima.
const Demo=(() => {
  const SIZE=[200,190], FLOOR=156;
  const LEN={torso:44,neck:15,upper:22,fore:22,thigh:32,shin:32,foot:11};
  const polar=([x,y],angle,length)=>[x+Math.cos(angle*Math.PI/180)*length,y+Math.sin(angle*Math.PI/180)*length];

  // De lado. a: ponto fixo [articulação,x,y] · t tronco · u,f braço e antebraço · h,s coxa e perna · o pé · k cabeça.
  // u2,f2,h2,s2 desenham o outro lado do corpo quando ele faz algo diferente.
  function side(p) {
    const hip=[0,0], shoulder=polar(hip,p.t,LEN.torso), head=polar(shoulder,p.k??p.t,LEN.neck);
    const arm=(u,f)=>{const elbow=polar(shoulder,u,LEN.upper);return [shoulder,elbow,polar(elbow,f,LEN.fore)];};
    const leg=(h,s,o=0)=>{const knee=polar(hip,h,LEN.thigh), ankle=polar(knee,s,LEN.shin);return [hip,knee,ankle,polar(ankle,o,LEN.foot)];};
    const main=arm(p.u,p.f), base=leg(p.h,p.s,p.o);
    const joints={hip,shoulder,hand:main[2],knee:base[1],ankle:base[2],toe:base[3]};
    // Entre as duas posições, um pé pode cruzar o chão. O limite evita isso.
    const [name,x,y]=p.a, dx=x-joints[name][0], dy=y-joints[name][1], put=([a,b])=>[a+dx,Math.min(FLOOR+2,b+dy)];
    return {head:put(head),lines:[p.h2==null?null:leg(p.h2,p.s2,p.o2),p.u2==null?null:arm(p.u2,p.f2),[hip,shoulder],base,main].map(l=>l && l.map(put)),
      hand:put(main[2]),other:p.u2==null?null:put(arm(p.u2,p.f2)[2]),shoulder:put(shoulder),hip:put(hip),knee:put(base[1]),ankle:put(base[2]),toe:put(base[3])};
  }
  // De frente. Os dois lados se espelham. y é a altura do quadril.
  function front(p) {
    const cx=100, y=p.y??92, lift=p.lift??0, top=y-LEN.torso-lift, w=p.w??15;
    const mirror=points=>points.map(([a,b])=>[2*cx-a,b]);
    const shoulder=[cx+w,top], elbow=polar(shoulder,p.u,p.ul??LEN.upper), hand=polar(elbow,p.f,p.fl??LEN.fore);
    const hip=[cx+8,y], knee=polar(hip,p.h??86,p.hl??LEN.thigh), ankle=polar(knee,p.s??90,p.sl??LEN.shin);
    const leg=[hip,knee,ankle,[ankle[0]+7,ankle[1]+2]], arm=[shoulder,elbow,hand], fixed=p.h2==null?mirror(leg):(()=>{
      const k=polar([cx-8,y],180-p.h2,LEN.thigh), a=polar(k,180-p.s2,LEN.shin);return [[cx-8,y],k,a,[a[0]-7,a[1]+2]];})();
    return {head:[cx,top-LEN.neck-1],lines:[fixed,mirror(arm),[[cx,y],[cx,top]],[[cx-w,top],[cx+w,top]],[[cx-8,y],[cx+8,y]],leg,arm],
      hand,other:mirror([hand])[0],shoulder,hip,knee,ankle,toe:ankle};
  }

  // Objetos presos ao corpo acompanham cada quadro. Os de cenário ficam parados.
  const bench=(x,y,w,angle=0)=>`<g transform="translate(${x} ${y}) rotate(${angle})"><rect width="${w}" height="7" rx="3.5"/></g>`;
  const legs=(...xs)=>xs.map(([x,y])=>`<path d="M${x} ${y}V${FLOOR}"/>`).join('');
  const flat=bench(48,113,92)+legs([58,119],[128,119]);
  const lying={a:['hip',112,105],t:180,h:14,s:84}, tilted={a:['hip',112,122],t:-142,h:0,s:90}, seated={a:['hip',86,118],t:-92,h:0,s:90};
  const inclined=bench(66,82,64,38)+bench(103,130,30)+legs([118,136]);
  const seat=bench(66,126,40)+legs([86,132]), chair=seat+bench(72,126,54,-90);
  const stand={a:['ankle',92,FLOOR-3],t:-90,h:90,s:90}, pulley=(x,y)=>`<path d="M${x+6} ${FLOOR}V14"/><circle cx="${x}" cy="${y}" r="4"/>`;
  const plank=(x,y)=>({a:['hand',x,y]});
  const F='front';
  // [visão, objetos da mão, cenário, posição inicial, posição final, como fazer, cuidado]
  const MOVES={
    supino:['barra',flat,{...lying,u:35,f:-90},{...lying,u:-90,f:-90},'Desça a carga até perto do peito e empurre até estender os braços.','Mantenha os pés no chão e os ombros apoiados no banco.'],
    inclinado:['barra',inclined,{...tilted,u:60,f:-88},{...tilted,u:-86,f:-90},'Desça a carga até a parte alta do peito e empurre para cima.','Mantenha as costas apoiadas no banco.'],
    supinosentado:['pega',chair,{...seated,u:150,f:0},{...seated,u:6,f:0},'Empurre as manoplas para a frente até estender os braços e volte devagar.','Ajuste o banco para as manoplas ficarem na altura do peito.'],
    abrir:[F+' halter','',{u:4,f:-14},{u:66,f:128},'Abra os braços até sentir o peito alongar e feche na frente do corpo.','Mantenha uma leve dobra nos cotovelos.'],
    pullover:['halter',flat,{...lying,u:-168,f:-172},{...lying,u:-90,f:-90},'Leve a carga para trás da cabeça e volte até ficar acima do peito.','Vá só até onde o ombro se move sem incômodo.'],
    flexao:['','',{...plank(136,FLOOR),t:-21,u:90,f:90,h:159,s:159,o:80},{...plank(136,FLOOR),t:-9,u:-172,f:74,h:171,s:171,o:80},'Desça o corpo inteiro até perto do chão e empurre de volta.','Mantenha cabeça, quadril e pés alinhados.'],
    mergulho:['','<path d="M70 98H132M76 98V156M126 98V156"/>',{...plank(100,96),t:-84,u:88,f:92,h:96,s:158,o:110},{...plank(100,96),t:-66,u:-176,f:80,h:106,s:182,o:130},'Desça dobrando os cotovelos e empurre até estender os braços.','Desça só até onde o ombro ficar confortável.'],
    puxada:['pega',seat+pulley(112,16),{...seated,u:-68,f:-72},{...seated,t:-100,u:104,f:-64},'Puxe a barra até a parte alta do peito e solte com controle.','Evite jogar o corpo para trás para ganhar impulso.','cabo',112,16],
    barrafixa:['','<path d="M60 22H140"/>',{...plank(100,22),t:-90,u:-90,f:-90,h:92,s:158,o:120},{...plank(100,22),t:-84,u:120,f:-82,h:92,s:158,o:120},'Puxe o corpo até o queixo passar da barra e desça até estender os braços.','Desça com controle, sem balançar.'],
    pulldown:['pega',pulley(154,26),{...stand,t:-72,h:92,u:-24,f:-22},{...stand,t:-78,h:92,u:84,f:78},'Com os braços quase retos, puxe a barra até as coxas.','Mova só os ombros e mantenha o tronco parado.','cabo',154,26],
    remadacurvada:['barra','',{...stand,t:-28,h:62,s:102,u:90,f:90},{...stand,t:-28,h:62,s:102,u:-166,f:78},'Incline o tronco e puxe a carga em direção ao abdômen.','Mantenha as costas retas e o abdômen firme.'],
    remada:['pega',seat+pulley(172,92)+'<path d="M158 112L150 150"/>',{...seated,t:-84,h:-4,s:26,u:14,f:4},{...seated,t:-94,h:-4,s:26,u:136,f:-14},'Puxe a pega até o abdômen e volte até estender os braços.','Puxe com as costas, sem balançar o tronco.','cabo',172,92],
    remadainvertida:['','<path d="M46 72H112M52 72V156M106 72V156"/>',{...plank(72,72),t:-166,u:-90,f:-90,h:14,s:14,o:-70},{...plank(72,72),t:-152,u:34,f:-94,h:28,s:28,o:-70},'Segure a barra baixa e puxe o peito até ela.','Mantenha o corpo reto do ombro ao calcanhar.'],
    terra:['anilha','',{...stand,t:-32,h:28,s:112,u:88,f:92},{...stand,u:88,f:88},'Tire a barra do chão estendendo pernas e quadril ao mesmo tempo.','Mantenha a barra perto do corpo e as costas retas.'],
    stiff:['anilha','',{...stand,u:86,f:88},{...stand,t:-14,h:72,s:96,u:92,f:92},'Leve o quadril para trás e desça a barra perto das pernas. Volte estendendo o quadril.','Pare quando sentir a parte de trás da coxa alongar.'],
    lombar:['','<path d="M92 104L118 156M86 156H140"/>'+bench(84,98,30,28),{a:['hip',98,94],t:64,k:74,h:152,s:152,o:60,u:20,f:150},{a:['hip',98,94],t:-28,h:152,s:152,o:60,u:62,f:-168},'Desça o tronco e suba até ele alinhar com as pernas.','Pare na linha do corpo, sem forçar para trás.'],
    encolher:[F+' halter','',{u:86,f:90,lift:0},{u:86,f:90,lift:9},'Suba os ombros em direção às orelhas e desça devagar.','Não gire os ombros.'],
    agachamento:['costas','',{...stand,u:112,f:-64},{...stand,t:-58,h:14,s:112,u:128,f:-52},'Desça levando o quadril para trás e suba empurrando o chão.','Mantenha os pés inteiros no chão e os joelhos na direção dos pés.'],
    agachamentolivre:['','',{...stand,u:86,f:86},{...stand,t:-56,h:12,s:112,u:0,f:0},'Desça levando o quadril para trás e suba empurrando o chão.','Mantenha os pés inteiros no chão e os joelhos na direção dos pés.'],
    goblet:['halter','',{...stand,u:72,f:-62},{...stand,t:-68,h:10,s:112,u:72,f:-58},'Segure a carga junto ao peito, desça e suba empurrando o chão.','Mantenha o tronco firme e os joelhos na direção dos pés.'],
    legpress:['pes',bench(38,84,62,46)+bench(80,130,28)+legs([92,136]),{a:['hip',88,120],t:-134,u:62,f:62,h:-74,s:14,o:-50},{a:['hip',88,120],t:-134,u:62,f:62,h:-38,s:-32,o:-120},'Dobre os joelhos com controle e empurre a plataforma.','Mantenha o quadril no banco e não trave os joelhos.'],
    extensora:['tornozelo',chair,{...seated,u:92,f:80,h:0,s:94},{...seated,u:92,f:80,h:0,s:6,o:-70},'Estenda os joelhos até as pernas ficarem quase retas e desça devagar.','Alinhe o joelho com o eixo da máquina.'],
    flexora:['tornozelo',flat,{...lying,k:176,h:0,s:4,o:70,u:110,f:20},{...lying,k:176,h:0,s:-104,o:-20,u:110,f:20},'Deitado de bruços, dobre os joelhos e traga o apoio em direção ao glúteo.','Mantenha o quadril encostado no banco.'],
    flexorasentada:['tornozelo',chair,{...seated,u:92,f:60,h:0,s:8,o:-70},{...seated,u:92,f:60,h:0,s:112,o:20},'Dobre os joelhos puxando o apoio para baixo e volte devagar.','Mantenha as costas no encosto.'],
    flexorape:['tornozelo','<path d="M130 60V156"/>',{...stand,a:['hip',92,89],u:40,f:-20,h2:90,s2:90,h:92,s:92},{...stand,a:['hip',92,89],u:40,f:-20,h2:90,s2:90,h:92,s:186,o:90},'Dobre um joelho levando o calcanhar em direção ao glúteo.','Mantenha as coxas paradas.'],
    afundo:['halter','',{a:['hip',96,92],t:-90,u:90,f:90,h:62,s:100,h2:112,s2:104,o2:20},{a:['hip',96,112],t:-88,u:90,f:90,h:8,s:92,h2:98,s2:166,o2:70},'Dê um passo à frente e desça até os dois joelhos dobrarem.','Mantenha o tronco reto e o pé da frente inteiro no chão.'],
    bulgaro:['halter',bench(20,128,34)+legs([28,134],[46,134]),{a:['hip',98,92],t:-84,u:90,f:90,h:74,s:98,h2:128,s2:164,o2:120},{a:['hip',92,112],t:-74,u:90,f:90,h:8,s:98,h2:116,s2:192,o2:150},'Apoie um pé no banco atrás e desça com a perna da frente.','Ajuste a distância para o joelho da frente ficar estável.'],
    subida:['halter','<rect x="104" y="124" width="62" height="32" rx="4"/>',{a:['hip',88,92],t:-80,u:90,f:90,h:-2,s:82,h2:92,s2:92},{a:['ankle',126,121],t:-90,u:90,f:90,h:90,s:90,h2:96,s2:104},'Suba no apoio empurrando com a perna da frente e desça devagar.','Coloque o pé inteiro sobre o apoio.'],
    pelvica:['quadril',bench(30,104,38)+legs([38,110],[60,110]),{a:['shoulder',60,100],t:-146,k:-120,u:40,f:30,h:-30,s:82},{a:['shoulder',60,100],t:180,k:-150,u:30,f:14,h:4,s:92},'Suba o quadril até alinhar tronco e coxas e desça com controle.','Aperte os glúteos no alto, sem curvar a lombar.'],
    ponte:['','',{a:['shoulder',46,148],t:180,u:4,f:4,h:-48,s:62},{a:['shoulder',46,148],t:146,k:180,u:8,f:4,h:-10,s:92},'Deitado de costas, suba o quadril até alinhar com os joelhos.','Empurre o chão com os calcanhares.'],
    coice:['tornozelo','<path d="M148 40V156"/>',{a:['hip',92,89],t:-74,u:28,f:-10,h:78,s:96,h2:90,s2:90},{a:['hip',92,89],t:-66,u:28,f:-10,h:142,s:146,o:60,h2:90,s2:90},'Leve a perna para trás contraindo o glúteo e volte devagar.','Mantenha o tronco parado.'],
    quatroapoios:['','',{a:['hip',84,122],t:-14,k:-4,u:90,f:90,h:88,s:178,o:178,h2:90,s2:178,o2:178},{a:['hip',84,122],t:-14,k:-4,u:90,f:90,h:176,s:-92,o:180,h2:90,s2:178,o2:178},'Com mãos e joelhos no chão, suba uma perna com o joelho dobrado.','Mantenha a lombar parada.'],
    balanco:['kettle','',{...stand,t:-26,h:58,s:102,u:112,f:122},{...stand,u:4,f:0},'Leve o quadril para trás e estenda com força para o peso subir.','O impulso vem do quadril. Os braços só acompanham.'],
    parede:['','<path d="M66 40V156"/>',{a:['ankle',110,153],t:-90,h:2,s:90,u:80,f:20},{a:['ankle',110,153],t:-90,h:2,s:90,u:80,f:20},'Encoste as costas na parede, desça até a coxa ficar na horizontal e segure.','Respire normalmente durante o tempo.'],
    adutora:[F,'<path d="M66 100H134"/>',{y:98,u:70,f:110,h:24,hl:28,s:88},{y:98,u:70,f:110,h:66,hl:20,s:92},'Sentado, feche as pernas contra o apoio e volte devagar.','Mantenha as costas no encosto.'],
    abdutora:[F,'<path d="M66 100H134"/>',{y:98,u:70,f:110,h:66,hl:20,s:92},{y:98,u:70,f:110,h:24,hl:28,s:88},'Sentado, abra as pernas contra o apoio e volte devagar.','Mantenha as costas no encosto.'],
    abducao:[F,'',{u:70,f:140,h:88,s:90,h2:90,s2:90},{u:70,f:140,h:46,s:48,h2:90,s2:90},'Leve uma perna para o lado e volte com controle.','Mantenha o tronco parado e a ponta do pé para a frente.'],
    panturrilha:['','<rect x="94" y="148" width="26" height="8" rx="2"/>',{a:['toe',104,146],t:-90,u:88,f:88,h:90,s:90,o:-18},{a:['toe',104,146],t:-90,u:88,f:88,h:90,s:90,o:52},'Suba na ponta dos pés e desça até o calcanhar passar do apoio.','Pare um instante no alto.'],
    panturrilhasentada:['joelho',seat+'<rect x="114" y="148" width="26" height="8" rx="2"/>',{a:['toe',126,146],t:-92,u:70,f:20,h:-2,s:92,o:-16},{a:['toe',126,146],t:-92,u:70,f:20,h:-14,s:92,o:46},'Sentado, suba os calcanhares e desça até alongar.','Faça o movimento completo, sem pressa.'],
    panturrilhalegpress:['pes',bench(38,84,62,46)+bench(80,130,28)+legs([92,136]),{a:['hip',88,120],t:-134,u:62,f:62,h:-37,s:-37,o:-142},{a:['hip',88,120],t:-134,u:62,f:62,h:-37,s:-37,o:-88},'Com as pernas quase retas, empurre a plataforma com a ponta dos pés.','Não trave os joelhos.'],
    desenvolvimento:[F+' halter','',{u:34,f:-88},{u:-72,f:-96},'Empurre a carga da altura dos ombros até acima da cabeça.','Mantenha o abdômen firme, sem curvar a lombar.'],
    lateral:[F+' halter','',{u:82,f:84},{u:4,f:6},'Suba os braços para os lados até a altura dos ombros.','Mantenha uma leve dobra nos cotovelos e não balance.'],
    frontal:['halter','',{...stand,u:82,f:84},{...stand,u:2,f:0},'Suba os braços à frente até a altura dos ombros e desça devagar.','Mantenha o tronco parado.'],
    inverso:[F+' halter','',{y:98,u:104,f:96},{y:98,u:-4,f:0},'Com o tronco inclinado, abra os braços para os lados.','Una as escápulas no fim do movimento.'],
    inversomaquina:['pega',bench(116,116,54,-90)+seat,{...seated,u:0,f:0},{...seated,u:176,f:170},'De frente para o encosto, abra os braços para trás.','Mantenha o peito apoiado.'],
    facepull:['pega',pulley(172,56),{...stand,t:-94,u:4,f:2},{...stand,t:-94,u:-176,f:-22},'Puxe a corda em direção ao rosto, com os cotovelos altos.','Una as escápulas no fim.','cabo',172,56],
    remadaalta:[F+' halter','',{u:104,f:96},{u:-10,f:118},'Suba a barra perto do corpo, com os cotovelos guiando.','Pare na altura em que o ombro ficar confortável.'],
    rotacao:[F,'',{u:88,f:170,fl:18},{u:88,f:6,fl:20},'Com o cotovelo junto ao corpo, gire o antebraço para fora.','Use pouca carga e movimento lento.'],
    rosca:['halter','',{...stand,u:92,f:84},{...stand,u:86,f:-62},'Dobre os cotovelos levando a carga até perto dos ombros.','Mantenha os cotovelos junto ao corpo.'],
    roscasentada:['halter',chair,{...seated,t:-100,u:92,f:84},{...seated,t:-100,u:82,f:-62},'Sentado, dobre o cotovelo e desça até estender o braço.','Mantenha a parte de cima do braço parada.'],
    scott:['halter',seat+bench(100,82,34,48),{...seated,a:['hip',80,118],t:-78,u:44,f:42},{...seated,a:['hip',80,118],t:-78,u:44,f:-82},'Com o braço apoiado, dobre o cotovelo e desça devagar.','Não estenda o cotovelo com tranco.'],
    tricepspolia:['pega',pulley(134,22),{...stand,t:-84,u:88,f:-34},{...stand,t:-84,u:88,f:82},'Empurre a pega para baixo até estender os cotovelos.','Mantenha os cotovelos junto ao corpo.','cabo',134,22],
    testa:['halter',flat,{...lying,u:-94,f:-172},{...lying,u:-94,f:-90},'Dobre só os cotovelos, descendo a carga perto da testa, e estenda.','Mantenha a parte de cima do braço parada.'],
    frances:['halter',chair,{...seated,u:-82,f:122},{...seated,u:-84,f:-90},'Desça a carga atrás da cabeça e estenda os cotovelos.','Mantenha os cotovelos apontados para cima.'],
    tricepscoice:['halter','',{...stand,t:-28,h:62,s:102,u:158,f:82},{...stand,t:-28,h:62,s:102,u:158,f:162},'Com o tronco inclinado, estenda o cotovelo para trás.','Mantenha a parte de cima do braço parada.'],
    mergulhobanco:['',bench(44,112,42)+legs([52,118],[78,118]),{...plank(78,110),t:-88,u:92,f:88,h:14,s:36,o:-60},{...plank(78,110),t:-90,u:-164,f:62,h:2,s:22,o:-60},'Com as mãos no banco, desça o quadril e empurre até estender os braços.','Mantenha as costas perto do banco.'],
    punho:['halter',seat,{...seated,t:-66,u:86,f:12},{...seated,t:-66,u:86,f:-4},'Com o antebraço apoiado na coxa, mova só o punho.','Use pouca carga e movimento lento.'],
    caminhadapeso:['halter','',{a:['hip',96,90],t:-88,u:90,f:90,h:66,s:98,h2:110,s2:112},{a:['hip',100,90],t:-88,u:90,f:90,h:110,s:112,h2:66,s2:98},'Caminhe com passos curtos segurando a carga ao lado do corpo.','Mantenha os ombros firmes e o tronco reto.'],
    abdominal:['','',{a:['hip',104,150],t:180,u:-70,f:164,h:-46,s:62},{a:['hip',104,150],t:-154,k:-140,u:-44,f:-168,h:-46,s:62},'Suba os ombros do chão contraindo o abdômen e desça devagar.','Não puxe o pescoço com as mãos.'],
    abdominalmaquina:['pega',chair,{...seated,u:-34,f:-150,k:-90},{...seated,t:-58,k:-36,u:-10,f:-120},'Leve o tronco em direção às coxas contraindo o abdômen.','Puxe com o abdômen, não com os braços.'],
    abdominalpolia:['pega',pulley(152,20),{a:['knee',88,152],t:-78,u:-44,f:-150,h:92,s:178,o:150},{a:['knee',88,152],t:-14,k:26,u:12,f:-138,h:106,s:178,o:150},'De joelhos, leve os cotovelos em direção às coxas.','Mantenha o quadril parado.','cabo',152,20],
    infra:['','',{a:['hip',96,150],t:180,u:6,f:4,h:-4,s:-4,o:-80},{a:['hip',96,150],t:180,u:6,f:4,h:-84,s:-84,o:-160},'Suba as pernas e desça até perto do chão.','Se a lombar sair do chão, desça menos ou dobre os joelhos.'],
    pernasbarra:['','<path d="M60 16H140"/>',{...plank(100,16),t:-90,u:-90,f:-90,h:92,s:162,o:140},{...plank(100,16),t:-86,u:-90,f:-90,h:4,s:20,o:-60},'Pendurado na barra, suba as pernas e desça sem balançar.','Dobre os joelhos para facilitar.'],
    remador:['','',{a:['hip',100,150],t:180,u:-160,f:172,h:-42,s:60},{a:['hip',100,150],t:-72,u:-6,f:-20,h:-42,s:60},'Suba o tronco inteiro até perto dos joelhos e desça devagar.','Suba com o abdômen, sem puxar o pescoço.'],
    bicicletachao:['','',{a:['hip',100,150],t:-160,k:-146,u:-64,f:-176,h:-62,s:10,h2:-14,s2:-14,o2:-80},{a:['hip',100,150],t:-160,k:-146,u:-30,f:-160,h:-14,s:-14,o:-80,h2:-62,s2:10},'Alterne as pernas levando o cotovelo ao joelho oposto.','Faça devagar e sem puxar o pescoço.'],
    russa:['halter','',{a:['hip',88,150],t:-62,u:62,f:34,h:-34,s:42},{a:['hip',88,150],t:-62,u:100,f:120,h:-34,s:42},'Com o tronco inclinado, gire levando as mãos de um lado ao outro.','Gire o tronco inteiro, não só os braços.'],
    roda:['roda','',{a:['knee',62,152],t:-34,u:78,f:78,h:112,s:178,o:150},{a:['knee',62,152],t:-6,u:22,f:22,h:152,s:178,o:150},'De joelhos, role a roda para a frente e volte.','Vá só até onde a lombar ficar firme.'],
    prancha:['','',{a:['shoulder',138,130],t:-12,u:90,f:0,h:168,s:168,o:80},{a:['shoulder',138,130],t:-12,u:90,f:0,h:168,s:168,o:80},'Apoie os antebraços e os pés e mantenha o corpo reto.','Mantenha o abdômen firme e respire normalmente.'],
    pranchalateral:['','',{a:['shoulder',138,132],t:-12,u:90,f:0,h:168,s:168,o:110,u2:-90,f2:-90},{a:['shoulder',138,132],t:-12,u:90,f:0,h:168,s:168,o:110,u2:-90,f2:-90},'Apoie um antebraço e mantenha o corpo reto de lado.','Não deixe o quadril cair.'],
    insetomorto:['','',{a:['hip',104,148],t:180,u:-90,f:-90,h:-90,s:0,u2:-90,f2:-90,h2:-90,s2:0},{a:['hip',104,148],t:180,u:-170,f:-174,h:-90,s:0,u2:-90,f2:-90,h2:-10,s2:-8,o2:-80},'Estenda um braço e a perna oposta e volte.','Mantenha a lombar encostada no chão.'],
    perdigueiro:['','',{a:['hip',80,122],t:-14,k:-4,u:90,f:90,h:90,s:178,o:178,u2:90,f2:90,h2:90,s2:178,o2:178},{a:['hip',80,122],t:-14,k:-4,u:90,f:90,h:90,s:178,o:178,u2:-16,f2:-14,h2:184,s2:186,o2:100},'De quatro apoios, estenda um braço e a perna oposta.','Mantenha o quadril parado.'],
    escalador:['','',{...plank(138,FLOOR),t:-20,u:90,f:90,h:160,s:160,o:80,h2:16,s2:152,o2:80},{...plank(138,FLOOR),t:-20,u:90,f:90,h:16,s:152,o:80,h2:160,s2:160,o2:80},'Na posição de flexão, alterne os joelhos em direção ao peito.','Mantenha os ombros acima das mãos.'],
    corrida:['','',{a:['hip',96,88],t:-80,u:128,f:18,h:28,s:104,u2:42,f2:-54,h2:122,s2:168,o2:80},{a:['hip',100,88],t:-80,u:42,f:-54,h:122,s:168,o:80,u2:128,f2:18,h2:28,s2:104},'Alterne braços e pernas em um ritmo que você consiga manter.','Comece leve e aumente aos poucos.'],
    caminhada:['','',{a:['hip',96,90],t:-88,u:112,f:82,h:68,s:98,u2:68,f2:38,h2:112,s2:110},{a:['hip',100,90],t:-88,u:68,f:38,h:112,s:110,u2:112,f2:82,h2:68,s2:98},'Caminhe com passos regulares e braços soltos.','Mantenha o tronco reto.'],
    bike:['','<circle cx="54" cy="130" r="25"/><circle cx="150" cy="130" r="25"/><path d="M54 130L88 92L104 130H54M104 130L138 84M150 130L136 78H148M78 92H98"/>',{a:['hip',88,88],t:-48,k:-62,u:46,f:12,h:20,s:98,h2:52,s2:108},{a:['hip',88,88],t:-48,k:-62,u:46,f:12,h:52,s:108,h2:20,s2:98},'Pedale em ritmo constante, com a coluna confortável.','Ajuste o banco para o joelho ficar levemente dobrado embaixo.'],
    remo:['pega','<path d="M40 142H176M176 142V96"/>',{a:['hip',70,130],t:-66,u:12,f:4,h:-52,s:62,o:-40},{a:['hip',58,130],t:-108,u:122,f:-12,h:-2,s:2,o:-60},'Empurre com as pernas, depois puxe a pega até o abdômen.','Na volta, estenda os braços antes de dobrar os joelhos.','cabo',176,108],
    corda:['corda','',{...stand,a:['toe',104,152],u:104,f:22,o:20},{...stand,a:['toe',104,138],u:104,f:16,h:84,s:98,o:40},'Dê saltos baixos girando a corda com os punhos.','Caia na ponta dos pés, com os joelhos soltos.'],
    natacao:['','<path d="M12 112q11 -8 22 0t22 0t22 0t22 0t22 0t22 0t22 0t22 0"/>',{a:['hip',88,104],t:-4,u:-20,f:-6,h:174,s:178,o:170,u2:150,f2:160,h2:186,s2:182,o2:180},{a:['hip',88,104],t:-4,u:150,f:160,h:186,s:182,o:180,u2:-20,f2:-6,h2:174,s2:178,o2:170},'Alterne os braços e bata as pernas em ritmo constante.','Respire de forma regular.'],
    polichinelo:[F,'',{y:90,u:84,f:86,h:88},{y:90,u:-58,f:-74,h:60,s:66},'Salte abrindo braços e pernas e volte à posição inicial.','Caia com os joelhos levemente dobrados.'],
    burpee:['','',{a:['ankle',74,153],t:-34,u:86,f:92,h:4,s:118},{...plank(140,FLOOR),t:-20,u:90,f:90,h:160,s:160,o:80},'Agache, leve os pés para trás, volte e salte.','Dê um passo no lugar do salto para facilitar.'],
    salto:['','<rect x="116" y="122" width="60" height="34" rx="4"/>',{a:['ankle',74,153],t:-54,u:140,f:120,h:14,s:112},{a:['ankle',136,119],t:-72,u:20,f:0,h:34,s:108},'Agache um pouco, salte e caia com os dois pés na caixa.','Desça com um passo, sem saltar de volta.'],
    cordanaval:['corda2','',{...stand,t:-70,h:58,s:104,u:-8,f:-22},{...stand,t:-70,h:58,s:104,u:62,f:30},'Suba e desça os braços para formar ondas na corda.','Mantenha o tronco firme e os joelhos dobrados.'],
    arremesso:['anilha','',{...stand,t:-32,h:28,s:112,u:88,f:92},{...stand,u:-88,f:-90},'Tire a barra do chão e leve até acima da cabeça.','Aprenda com um profissional antes de usar carga.'],
    clean:['anilha','',{...stand,t:-32,h:28,s:112,u:88,f:92},{...stand,t:-86,h:76,s:98,u:24,f:-150},'Tire a barra do chão e receba na altura dos ombros.','Aprenda com um profissional antes de usar carga.'],
    thruster:['anilha','',{...stand,t:-72,h:10,s:112,u:24,f:-150},{...stand,u:-88,f:-90},'Agache com a carga nos ombros e, ao subir, empurre acima da cabeça.','Suba em um movimento contínuo.'],
    turco:['kettle','',{a:['hip',104,150],t:180,u:-90,f:-90,h:-50,s:62,h2:0,s2:0,o2:-80},{...stand,u:-90,f:-90,h2:90,s2:90,o2:0},'Do chão até ficar em pé, mantenha o peso acima do ombro.','Aprenda cada etapa sem carga primeiro.'],
    alongar:['','',{...stand,u:-86,f:-88},{...stand,t:26,k:50,h:80,s:94,u:78,f:84},'Mova-se devagar e pare antes de sentir dor.','Respire fundo e não force com balanço.']
  };

  const n=v=>Math.round(v*10)/10;
  // Um membro gira sempre pelo caminho mais curto entre os dois ângulos.
  const SIZES=new Set(['y','w','lift','ul','fl','hl','sl']);
  const turn=(a,b)=>((b-a)%360+540)%360-180;
  // mix vai de 0, na posição inicial, a 1, na final.
  function pose([type,,from,to],mix) {
    const build=type.startsWith(F)?front:side;
    if(mix===0)return build(from);
    if(mix===1)return build(to);
    const angles={};
    for(const key of new Set([...Object.keys(from),...Object.keys(to)])) {
      if(key==='a')continue;
      const a=from[key] ?? to[key], b=to[key] ?? from[key];
      angles[key]=a+(SIZES.has(key)?b-a:turn(a,b))*mix;
    }
    // Quando o ponto de apoio muda, como em um salto, quem guia a passagem é o quadril.
    if(from.a && String(from.a)!==String(to.a)) {
      const start=build(from).hip, end=build(to).hip;
      angles.a=['hip',...[0,1].map(k=>start[k]+(end[k]-start[k])*mix)];
    } else angles.a=from.a;
    return build(angles);
  }
  const line=points=>points.map(p=>p.map(n).join(',')).join(' ');
  const polyline=(points,cls='')=>points?`<polyline${cls} points="${line(points)}"/>`:'';
  const circle=([x,y],r,cls='')=>`<circle${cls?` class="${cls}"`:''} r="${r}" cx="${n(x)}" cy="${n(y)}"/>`;
  const HELD={barra:[s=>s.hand,10],anilha:[s=>s.hand,15],halter:[s=>s.hand,6],pega:[s=>s.hand,4],kettle:[s=>[s.hand[0],s.hand[1]+5],8],roda:[s=>s.hand,9],
    costas:[s=>[s.shoulder[0]-5,s.shoulder[1]-3],11],quadril:[s=>[s.hip[0],s.hip[1]-9],12],tornozelo:[s=>s.ankle,5],joelho:[s=>[s.knee[0]-2,s.knee[1]-7],6]};
  function load(type,s) {
    const held=type.split(' ').at(-1), [at,size]=HELD[held] || [];
    if(at)return [at(s),type.startsWith(F) && s.other].filter(Boolean).map(point=>circle(point,size,size>8?'dm-load dm-plate':'dm-load')).join('');
    if(held==='pes') {
      const [x,y]=s.ankle, [a,b]=s.toe, l=Math.hypot(a-x,b-y)/22, dx=(a-x)/l, dy=(b-y)/l;
      return `<line class="dm-load" x1="${n(x-dx)}" y1="${n(y-dy)}" x2="${n(a+dx)}" y2="${n(b+dy)}"/>`;
    }
    if(held==='corda')return `<ellipse class="dm-rope" cx="${n(s.hip[0])}" cy="${n((s.head[1]+s.toe[1])/2)}" rx="34" ry="${n((s.toe[1]-s.head[1])/2+16)}"/>`;
    if(held==='corda2')return `<path class="dm-rope" d="M${s.hand.map(n).join(' ')}Q160 ${n(s.hand[1]*1.1-20)} 196 150"/>`;
    return '';
  }
  // Sem mix, o desenho fica parado na posição final, com a inicial em cinza.
  function draw(name,mix=null) {
    const move=MOVES[name];
    if(!move)return '';
    const [type,scene]=move, s=pose(move,mix ?? 1), side=s.lines.length<6;
    let ghost='';
    if(mix===null && !still(name)) {
      const start=pose(move,0);
      ghost=`<g class="dm-ghost">${start.lines.map(l=>polyline(l)).join('')}${circle(start.head,8.5)}</g>`;
    }
    const cable=move[6]==='cabo'?`<line class="dm-rope" x1="${move[7]}" y1="${move[8]}" x2="${n(s.hand[0])}" y2="${n(s.hand[1])}"/>`:'';
    return `<svg class="dm" viewBox="0 -24 ${SIZE.join(' ')}" aria-hidden="true"><g class="dm-scene"><path d="M10 ${FLOOR+4}H190"/>${scene}</g>${ghost}${cable}
      <g class="dm-body">${s.lines.map((l,i)=>polyline(l,side && i<2?' class="dm-far"':'')).join('')}${circle(s.head,8.5,'dm-head')}</g>${load(type,s)}</svg>`;
  }
  // Exercícios de sustentação têm a mesma posição no começo e no fim.
  const still=name=>JSON.stringify(MOVES[name][2])===JSON.stringify(MOVES[name][3]);
  // Mostra poucas repetições e para na posição final. Sair da tela encerra a animação.
  let playing=0;
  function play(stage,name,loops=2) {
    const turnId=++playing, start=performance.now(), length=2400;
    const step=now=>{
      if(turnId!==playing || !stage.isConnected)return;
      const progress=Math.max(0,now-start)/length;
      if(progress>=loops || still(name))return void (stage.innerHTML=draw(name));
      stage.innerHTML=draw(name,(1-Math.cos(progress*2*Math.PI))/2);
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }
  const tips=name=>MOVES[name]?MOVES[name].slice(4,6):[];
  return {names:Object.keys(MOVES),draw,play,tips,still,pose:(name,mix)=>pose(MOVES[name],mix)};
})();
if(typeof module!=='undefined')module.exports=Demo;
