// ===== Ep6: Kailasa temple, Ellora (role-play) =====
const BAS='#5E5853',BAS_D='#45403C',BAS_L='#7A736C';
function sky(t){grad(['#6FA8D8','#A8CDE8','#F3E3C0']);sun(860,240,55)}
function hill(cx,top,w=900){x.fillStyle=BAS;x.beginPath();x.moveTo(cx-w/2-200,FLR);x.lineTo(cx-w/2,top);x.lineTo(cx+w/2,top);x.lineTo(cx+w/2+200,FLR);x.fill();x.fillStyle='rgba(255,255,255,.08)';x.fillRect(cx-w/2,top,w,16);x.fillStyle='#6E8B4A';x.fillRect(cx-w/2,top-14,w,16)}
function hammerLoop(t,off){const c=((t+off)%0.8)/0.8;const k=c<.6?ease(c/.6):1-ease((c-.6)/.4);return mixP(pose('hamDn'),pose('hamUp'),k)}
function temple16(cx,base,s,k){// k: 0..1 how much is carved (top first)
 x.save();x.translate(cx,base);x.scale(s,s);const H=620;
 // shikhara (top) appears first
 const sh=clamp(k/.35),pl=clamp((k-.35)/.35),bs=clamp((k-.7)/.3);
 if(sh>0){x.globalAlpha=sh;x.fillStyle=BAS_L;x.beginPath();x.moveTo(-170,-H+260);x.lineTo(-110,-H+60);x.quadraticCurveTo(0,-H-40,110,-H+60);x.lineTo(170,-H+260);x.fill();for(let i=0;i<5;i++){x.fillStyle='rgba(0,0,0,.18)';x.fillRect(-160+i*12,-H+90+i*36,320-i*24,8)}x.globalAlpha=1}
 if(pl>0){x.globalAlpha=pl;x.fillStyle=BAS_L;x.fillRect(-260,-H+260,520,40);for(let i=0;i<6;i++){x.fillStyle=BAS_L;x.fillRect(-240+i*90,-H+300,40,200)}x.fillStyle='rgba(0,0,0,.35)';for(let i=0;i<5;i++)x.fillRect(-200+i*90,-H+300,50,200);x.globalAlpha=1}
 if(bs>0){x.globalAlpha=bs;x.fillStyle=BAS_L;x.fillRect(-300,-H+500,600,120);x.fillStyle='rgba(0,0,0,.2)';for(let i=0;i<8;i++)x.fillRect(-290+i*75,-H+530,40,60);
  // elephant hint
  x.fillStyle=BAS;x.beginPath();x.ellipse(-230,-40,60,45,0,0,7);x.fill();x.fillRect(-275,-40,16,50);x.globalAlpha=1}
 x.restore()}
const SC=[];
SC[0]=SC_role((lt,t)=>{sky(t);hill(620,820)},{hammer:1});
SC[1]=(lt,d,t)=>{sky(t);hill(620,820);stick(880,FLR,1.1,lt<4?pose('hips'):pose('point'),{crown:1,face:'proud',flip:-1,blink:blinkAt(lt,.5)});
 you(300,FLR,1,lt>5?pose('shock'):pose('stand'),{face:lt>5?'shock':'think',t,hammer:1});chip('ELLORA, MAHARASHTRA',W/2,320,clamp(lt/.2),'#8E1F2E','#FFD23F',52);
 if(lt>3)chip('EK BHI JOD NAHI!',W/2,450,clamp((lt-3)/.2),'#C62828','#fff',52);if(lt>5.6)chip('EK HI CHATTAAN!',W/2,580,clamp((lt-5.6)/.2),'#1d1d1f','#FFD23F',52);vignette(.3)};
SC[2]=(lt,d,t)=>{sky(t);hill(620,820);x.fillStyle='rgba(0,0,0,.25)';x.fillRect(0,0,W,H);you(540,FLR,1.2,pose('think'),{face:'think',t,hammer:1});countdown(lt,1.0,'SOCHO... AAP KYA KAROGE?');vignette(.4)};
SC[3]=(lt,d,t)=>{sky(t);hill(620,820);const shake=lt>4.2?Math.sin(t*40)*6:0;x.save();x.translate(shake,0);
 x.fillStyle=BAS_D;x.fillRect(420,1180,260,200);for(let i=0;i<5;i++){const ph=clamp((lt-4.4)/1.5);x.fillStyle=BAS_L;x.beginPath();x.arc(480+i*40,820+ph*(300+i*30),18,0,7);x.fill()}x.restore();
 you(330,FLR,1,lt>4.2?pose('shock'):hammerLoop(t,0),{face:lt>4.2?'shock':'think',t,hammer:lt<=4.2});chip('NEECHE SE SHURU?',W/2,320,clamp((lt-.3)/.2),'#fff','#1d1d1f',52);if(lt>4.4)chip('KHATRA!',W/2,450,clamp((lt-4.4)/.2),'#C62828','#fff',60);vignette(.3)};
SC[4]=(lt,d,t)=>{sky(t);hill(620,820);const k=ease(clamp(lt/1.5));you(lerp(200,560,k),lerp(FLR,820,k),.8,hammerLoop(t,0),{face:'big',t,hammer:1});
 chip('UPAR SE NEECHE!',W/2,320,clamp((lt-.3)/.2),'#FFD23F','#1d1d1f',64);
 x.strokeStyle='#FFD23F';x.lineWidth=14;x.lineCap='round';x.beginPath();x.moveTo(900,560);x.lineTo(900,780);x.moveTo(860,730);x.lineTo(900,780);x.lineTo(940,730);x.stroke();vignette(.3)};
SC[5]=(lt,d,t)=>{sky(t);hill(620,820);const k=ease(clamp(lt/3.5));x.fillStyle='#2A2522';
 x.fillRect(260,820,80,560*k);x.fillRect(900,820,80,560*k);x.fillRect(260,820,720,40*Math.min(1,k*3));
 for(let i=0;i<3;i++)stick(300+i*300,820,.42,hammerLoop(t,i*.3),{hammer:1,face:'think',flip:i===2?-1:1});
 chip('3 TARAF KHAAIYAAN',W/2,320,clamp((lt-.3)/.2),'#1d1d1f','#FFD23F',52);if(lt>3)chip('BEECH MEIN EK CHATTAAN',W/2,450,clamp((lt-3)/.2),'#fff','#1d1d1f',46);vignette(.3)};
SC[6]=(lt,d,t)=>{sky(t);x.fillStyle=BAS;x.fillRect(0,820,W,FLR-820);x.fillStyle='#2A2522';x.fillRect(200,820,680,FLR-820);
 const k=clamp(lt/(d-.6));temple16(540,FLR,1.05,k);x.fillStyle=BAS;x.fillRect(260,820,560,(1-k)*(FLR-820)*0);
 const lab=k<.35?'PEHLE CHHAT':(k<.7?'PHIR KHAMBE':'PHIR NEENV');chip(lab,W/2,320,1,'#FFD23F','#1d1d1f',56);if(lt>4.8)chip('EK GALTI = SAB BARBAAD!',W/2,450,clamp((lt-4.8)/.2),'#C62828','#fff',46);vignette(.3)};
SC[7]=(lt,d,t)=>{sky(t);x.fillStyle=BAS;x.fillRect(0,820,W,FLR-820);x.fillStyle='#2A2522';x.fillRect(200,820,680,FLR-820);temple16(540,FLR,1.05,1);
 for(let i=0;i<4;i++)stick(170+i*250,FLR,.5,hammerLoop(t,i*.2),{hammer:1,face:'think',flip:i%2?-1:1});stick(960,780,.65,pose('shock'),{crown:1,face:'shock',flip:-1});
 chip('SAALON TAK...',W/2,320,clamp((lt-.3)/.2),'#fff','#1d1d1f',54);vignette(.3)};
SC[8]=(lt,d,t)=>{sky(t);rays(540,700,.1,14,t*.08);x.fillStyle=BAS;x.fillRect(0,820,W,FLR-820);x.fillStyle='#2A2522';x.fillRect(200,820,680,FLR-820);temple16(540,FLR,1.05,1);
 you(140,780,.6,pose('salute'),{face:'proud',t});chip('SACH MEIN! ~8VI SADI',W/2,320,clamp((lt-.3)/.2),'#FFD23F','#1d1d1f',52);if(lt>2.6)chip('ELLORA GUFA 16: KAILASA',W/2,450,clamp((lt-2.6)/.2),'#fff','#1d1d1f',44);vignette(.3)};
SC[9]=(lt,d,t)=>{grad(['#2A2522','#45403C']);rays(540,900,.06,14,t*.08);
 const n=Math.floor(clamp(lt/4)*40);for(let i=0;i<n;i++){const r=rng(i+3);x.fillStyle=BAS_L;x.save();x.translate(180+(i%8)*100,1350-Math.floor(i/8)*80);x.rotate(r()-.5);x.fillRect(-36,-28,72,56);x.restore()}
 bigText('~2,00,000 TON',560,120,'#FFD23F',0);chip('HAATHON SE HATAAYA!',W/2,720,clamp((lt-1.2)/.2),'#fff','#1d1d1f',50);if(lt>4.6)chip('EK HI CHATTAAN SE BANA',W/2,330,clamp((lt-4.6)/.2),'#2E9E5B','#fff',48);vignette(.3)};
SC[10]=SC_cta;
