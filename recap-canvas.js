// As seis cenas e a imagem salva usam a mesma prancheta 9:16.
const RecapCanvas=(()=>{
  const R=Recap;
  const lime='#cefc70',ink='#1c0c2a',lilac='#bba4ff',black='#101012',paper='#faf8ff';
  const images=RecapArt.map(src=>{const img=new Image();img.src=src;return img;});
  const ready=()=>Promise.all(images.map(img=>img.decode()));
  const display='Impact, Haettenschweiler, "Arial Black", sans-serif';
  // No celular, usar a variante pesada da fonte local quando não houver Impact.
  const probe=document.createElement('canvas').getContext('2d');
  probe.font='100px Impact, monospace';
  const width=probe.measureText('NEOFIT').width;
  probe.font='100px monospace';
  const displayWeight=probe.measureText('NEOFIT').width===width?'900 ':'';
  const tau=Math.PI*2;
  const fmt=n=>n.toLocaleString('pt-BR');
  const transform=(c,x,y,angle,fn)=>{
    c.save();c.translate(x,y);c.rotate(angle);fn();c.restore();
  };
  function box(c,text,x,y,w,h,color,face=display,slant=.135) {
    c.save();
    c.font=`${face===display?displayWeight:'bold '}100px ${face}`;
    c.textBaseline='alphabetic';
    c.textAlign='left';
    const b=c.measureText(text);
    c.translate(x,y+h);
    c.transform(1,0,-slant,1,0,0);
    c.scale((w-slant*h)/Math.max(1,b.actualBoundingBoxLeft+b.actualBoundingBoxRight),
      h/Math.max(1,b.actualBoundingBoxAscent+b.actualBoundingBoxDescent));
    c.fillStyle=color;
    c.fillText(text,b.actualBoundingBoxLeft,-b.actualBoundingBoxDescent);
    c.restore();
  }
  function shine(c,stops,x,y,w,h) {
    const gradient=c.createLinearGradient(x,y,w,h);
    for(const [t,color] of stops)gradient.addColorStop(t,color);
    return gradient;
  }
  // Reflexo violeta na lateral, duas bordas chanfradas e faixa de luz na face.
  let cached;
  function chrome(count) {
    if(cached?.count===count)return cached.art;
    const art=document.createElement('canvas');
    art.width=1170;art.height=1080;
    const c=art.getContext('2d');
    c.scale(3,3);
    const text=String(count);
    const width=text.length===1?147:278;
    const height=text.length<3?231:Math.max(100,531/text.length);
    c.translate(189,170);c.rotate(-.185);c.transform(1,0,-.27,1,0,0);
    c.font=displayWeight+'100px '+display;
    c.lineJoin='round';
    const measure=c.measureText(text);
    c.scale(width/(measure.actualBoundingBoxRight+measure.actualBoundingBoxLeft),height/measure.actualBoundingBoxAscent);
    const x=measure.actualBoundingBoxLeft-(measure.actualBoundingBoxRight+measure.actualBoundingBoxLeft)/2;
    const y=measure.actualBoundingBoxAscent/2;
    const rim=shine(c,[[0,'#111019'],[.14,'#fcfaff'],[.27,'#342547'],[.45,'#e9deff'],[.59,'#251a31'],[.73,'#9953fd'],[.88,'#fff'],[1,'#21172e']],-44,-42,38,41);
    const side=shine(c,[[0,'#19141e'],[.25,'#655479'],[.48,'#0e0d13'],[.64,'#5e2998'],[.82,'#ae40ff'],[.9,'#281637'],[1,'#050408']],1,-48,0,47);
    const face=shine(c,[[0,'#e5e3ec'],[.09,'#565364'],[.17,'#ebeaf1'],[.195,'#fff'],[.24,'#fdfcff'],
      [.258,'#565363'],[.36,'#1b1827'],[.48,'#494356'],[.61,'#837e91'],[.7,'#fefeff'],
      [.74,'#fff'],[.755,'#8a8498'],[.91,'#2a1c3e'],[1,'#a260ff']],-9,-45,12,43);
    const stroke=(color,size,dx=0,dy=0)=>{
      c.strokeStyle=color;c.lineWidth=size;c.strokeText(text,x+dx,y+dy);
    };
    stroke('#20162a',8,5,6);
    for(let j=12;j>=0;j--)stroke(side,7,j*.42,j*.46);
    stroke('#15111c',7);stroke(rim,6.4);stroke('#edeaf8',4.3);stroke('#363140',3.3);stroke(rim,2.5);
    stroke('#fff',.8,-.45,-.45);
    c.fillStyle=face;c.fillText(text,x,y);
    cached={count,art};
    return art;
  }

  function draw(canvas,scene,m,previous=null,user='',seconds=null) {
    const c=canvas.getContext('2d');
    const scale=canvas.width/390;
    c.setTransform(scale,0,0,scale,0,0);
    const t=seconds??2;
    const ease=(delay=0,duration=.65)=>seconds===null?1:1-(1-Math.max(0,Math.min(1,(t-delay)/duration)))**4;
    const month=R.name(m.month);
    const monthShort=month.slice(0,3).toUpperCase();
    const year=m.month.slice(0,4);
    const dark=scene<3;
    const tone=dark?ink:paper;
    const fill=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
    const dot=(x,y,r,color)=>{c.beginPath();c.arc(x,y,r,0,tau);c.fillStyle=color;c.fill();};
    const path=(d,color)=>{c.fillStyle=color;c.fill(new Path2D(d));};
    const line=(y,color=ink)=>fill(23,y,344,1.3,color);
    const label=(text,x,y,size,color=tone,max=344,align='left',weight=700)=>{
      c.fillStyle=color;c.font=`${weight} ${size}px Manrope,Arial,sans-serif`;
      c.textBaseline='middle';c.textAlign=align;
      c.fillText(text,x,y,max);
    };
    const word=(text,x,y,w,h,color,delay=0)=>box(c,text,x-(1-ease(delay))*140,y,w,h,color);
    const star=(x,y,r,color,delay=.15)=>{
      const k=r*ease(delay,.5)*(seconds==null?1:1+.12*Math.sin(t*4+delay*12));
      transform(c,x,y,.19+1-ease(delay),()=>{
        c.scale(k,k);
        path('M0 -1C.08 -.23 .23 -.08 1 0C.23 .08 .08 .23 0 1C-.08 .23 -.23 .08 -1 0C-.23 -.08 -.08 -.23 0 -1Z',color);
      });
    };
    const orbit=y=>transform(c,194,y,-.23+Math.sin(t*1.5)*.05,()=>{
      c.beginPath();c.ellipse(0,0,244,48,0,0,tau);c.strokeStyle=lime;c.lineWidth=2.2;c.stroke();
      for(const a of [.86,3.92]) {
        const angle=a+(t-2)*.52;
        star(244*Math.cos(angle),48*Math.sin(angle),a<1?24:18,lime,.22);
      }
    });
    function photo(which,x,y,w,h,align=.5) {
      const image=images[which===3?1:0];
      const sw=image.width/2,sh=image.height;
      const s=Math.max(w/sw,h/sh);
      const sx=(which%2)*sw+(sw-w/s)/2,sy=(sh-h/s)*align;
      c.drawImage(image,sx,sy,w/s,h/s,x,y,w,h);
    }
    function banner(color) {
      path('M21 34L29 17H36L28 34ZM31 34L39 17H46L38 34Z',color);
      label('NeoFit',49,26,18,color);
      label((scene===0?'RETROSPECTIVA':monthShort)+'   /   '+year,367,26,12,color,180,'right');
    }
    function symbol(x,y,j,row,index) {
      const color=row%2?'#5f35d5':ink;
      const phase=ease(.15+index*.038,.45);
      transform(c,x,y,(1-phase)*2,()=>{
        c.scale(phase,phase);
        if(j===0)path('M-22 19L-6 -19H7L-9 19ZM-7 19L9 -19H22L6 19Z',color);
        else if(j===3){dot(0,0,21,color);dot(0,0,12,lilac);dot(0,0,7,color);}
        else if(j===1||j===6){
          for(let a=0;a<4;a++){dot(0,-10,12,color);c.rotate(tau/4);}
          star(0,0,8,lilac);
        }else if(j===5){
          for(let a=0;a<4;a++){dot(10,10,9.7,color);c.rotate(tau/4);}
        }else{
          const n=j===2?8:12;
          for(let a=0;a<n;a++){
            fill(-3,-21,6,22,color);if(n===8)dot(0,-17,4,color);
            c.rotate(tau/n);
          }
          if(n===8)dot(0,0,5,lilac);
        }
      });
    }
    function marks(start,step,size,color) {
      m.marks.slice(0,3).forEach((mark,i)=>{
        const y=start+i*step;
        if(step>35)line(y-24,'#47434d');
        label(mark.n,23-(1-ease(.3+i*.12))*60,y,size,paper,207);
        label(`${fmt(mark.kg)} kg × ${mark.reps}`,367,y,size,color,123,'right');
      });
    }
    const count=R.countLabel(m.count);
    if(scene===0){
      photo(0,0,-74,390,844);
      banner(ink);
      word(month.toUpperCase(),18,57,354,69,ink);
      orbit(404);star(334,180,27,lime,.5);star(357,157,11,lime,.7);
      word(user?'FOI SEU,':'FOI SEU!',21,487,250,69,paper,.24);
      const signature=user?user.split(/\s+/)[0]+'!':'NeoFit';
      transform(c,78,578,-.135,()=>{
        c.globalAlpha=ease(.44);
        box(c,signature,0,0,Math.min(278,110+signature.length*27),89,lime,'Mistral,"Brush Script MT",cursive',.05);
      });
    } else if(scene===1){
      fill(0,0,390,694,lime);banner(black);
      label('Você completou',195,87,23,black,344,'center');
      transform(c,195,298,(ease(.02)-1)*.23,()=>{
        const k=.7+.3*ease(.02);c.scale(k,k);c.drawImage(chrome(m.count),-195,-180,390,360);
      });
      star(64,175,30,black,.22);star(324,408,24,black,.45);
      word(m.count===1?'TREINO':'TREINOS',26,488,336,84,black,.18);
      line(599,black);label(R.time(m.duration),24,631,24,black,160);
      const diff=m.count-(previous?.count||0);
      const change=previous?.count?`${diff>0?'+':''}${diff} vs. ${R.name(previous.month)}`:'Sem mês para comparar';
      label(change,366,633,15,black,171,'right');
    } else if(scene===2){
      fill(0,0,390,694,lilac);banner(ink);
      word('SEU RITMO',22,77,344,70,ink);
      label(`${count} em ${m.days.length} ${m.days.length===1?'dia ativo':'dias ativos'}.`,23,182,19);
      [...'STQQSSD'].forEach((d,i)=>label(d,48+i*49,248,13,ink,20,'center'));
      let index=0;
      m.stamps.forEach((week,r)=>week.forEach((hit,j)=>{
        const x=48+j*49,y=297+(4-m.stamps.length)*32+r*64;
        if(hit)symbol(x,y,j,r,index++);else dot(x,y,2.8,'#8769cd');
      }));
      line(555);label('A sua marca no mês.',23,590,21);
      label('Cada símbolo marca um dia de treino',23,623,16,ink,344,'left',400);
      label('nas semanas completas de '+month+'.',23,647,16,ink,344,'left',400);
    } else if(scene===3){
      fill(0,0,390,694,black);banner(paper);
      word(m.marks.length?R.recordLabel(m.marks.length).toUpperCase():'SUAS MARCAS',22,74,344,61,lime);
      photo(3,33,154,324,324);star(59,343,15,lime);star(326,405,25,lilac,.36);
      if(m.marks.length)marks(524,53,17,lime);
      else{
        line(509,'#49454f');label('Sem novos recordes de carga.',23,546,20,lime);
        label('A primeira carga registrada é sua referência',23,591,16,paper,344,'left',400);
        label('para o mesmo exercício e repetições.',23,615,16,paper,344,'left',400);
      }

    } else if(scene===4){
      const plum='#210e2e';
      fill(0,0,390,694,plum);photo(1,0,0,390,602);
      path('M0 66H365L330 142H0ZM0 120H342L309 184H0ZM0 170H316L275 256H0ZM0 562L390 492V694H0Z',plum);
      banner(paper);
      label('SEU EXERCÍCIO MAIS FREQUENTE',22,88,13,lime,275);
      const first=m.ranking[0],text=first.n.toUpperCase();
      const parts=text.split(/\s+/);
      const split=parts.length===1?1:Math.ceil(parts.length/2);
      const a=parts.slice(0,split).join(' '),b=parts.slice(split).join(' ');
      word(a,21,114,Math.min(277,Math.max(117,a.length*42)),61,paper);
      if(b)word(b,21,185,Math.min(218,Math.max(96,b.length*42)),61,paper,.13);
      star(256,216,21,lime,.28);orbit(455);
      word(`${first.count} DE ${m.count}`,23,565,239,54,lime,.2);
      label(`Apareceu em ${fmt(Math.round(100*first.count/m.count))}% dos seus treinos.`,23,649,18,paper);
    } else {
      // A cena final e a prévia compartilham a composição, mas só a primeira recebe a comparação.
      const final=scene===5;
      fill(0,0,390,694,ink);photo(0,0,-75,390,499,.01);
      banner(ink);word('MEU '+month.toUpperCase(),20,65,348,54,ink);
      star(329,179,23,lime,.3);star(352,153,10,lime,.45);
      path('M0 421L390 357V694H0Z',ink);
      transform(c,0,415,-.163,()=>{
        fill(-10,-14,420,32,lime);
        for(let j=0;j<7;j++){
          const x=-54+j*102-(seconds==null?0:t*31%102);
          label('NEOFIT',x,3,14,ink);star(x+77,2,10,ink,0);
        }
      });
      word(count.toUpperCase(),22,455,343,61,paper,.18);
      if(!final && m.marks.length){
        label(R.time(m.duration)+'   /   '+R.recordLabel(m.marks.length),22,546,18,lime);
        marks(590,29,15,paper);
      }else{
        label(R.time(m.duration)+(final?'   /   '+R.recordLabel(m.marks.length):' de treino'),22,551,22,lime);
        const days=Agenda.month(m.month+'-01');
        days.forEach((key,i)=>{
          const active=m.days.includes(key),w=344/days.length;
          const h=(active?31:8)*ease(.1+i*.027,.39);
          fill(23+i*w,620-h,w-3,h,active?lime:'#79628e');
        });
        if(final) {
          const diff=m.duration-(previous?.duration||0);
          const change=previous?.count?
            (diff===0?'Mesmo tempo de treino que em '+R.name(previous.month)+'.':
              R.time(Math.abs(diff))+(diff>0?' a mais':' a menos')+' que em '+R.name(previous.month)+'.'):
            'Sem treinos concluídos no mês anterior.';
          label(change,23,650,16,paper);
        }else{
          label('01 '+monthShort,23,650,12,paper);
          label(days.length+' '+monthShort,367,650,12,paper,120,'right');
        }
      }
    }
  }
  return {ready,draw};
})();
