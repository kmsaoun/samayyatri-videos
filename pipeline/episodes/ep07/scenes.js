// ===== Ep7: Aryabhata, Earth rotates (role-play) =====
function night(t,spin=0){grad(['#0B1030','#1B2456','#2E3A6A']);const r=rng(3);x.save();x.translate(540,900);x.rotate(spin);for(let i=0;i<120;i++){const a=r()*7,d=100+r()*1100;x.fillStyle=`rgba(255,255,255,${.4+.6*r()})`;x.beginPath();x.arc(Math.cos(a)*d,Math.sin(a)*d,1.5+r()*2.5,0,7);x.fill()}x.restore()}
function city(){x.fillStyle='#1A1F3A';for(let i=0;i<9;i++){const w=90+(i%3)*30,h=120+(i*53)%140;x.fillRect(i*125-20,FLR-h,w,h)}x.fillStyle='#232A4A';x.fillRect(0,FLR,W,H)}
function trails(t,k){x.save();x.translate(540,1250);for(let i=0;i<14;i++){x.strokeStyle=`rgba(200,220,255,${.35*k})`;x.lineWidth=3;x.beginPath();x.arc(0,0,180+i*60,Math.PI*1.05+t*.1,Math.PI*1.05+t*.1+1.2*k);x.stroke()}x.restore()}
function tree(px,base,s){seg([[px,base],[px,base-160*s]],'#5D4037',16*s);x.fillStyle='#2E7D32';x.beginPath();x.arc(px,base-200*s,70*s,0,7);x.fill();x.fillStyle='#388E3C';x.beginPath();x.arc(px-30*s,base-180*s,50*s,0,7);x.fill()}
function boat(cx,cy,s,t){x.save();x.translate(cx,cy+Math.sin(t*2)*6);x.scale(s,s);x.fillStyle='#7B4A26';x.beginPath();x.moveTo(-260,0);x.lineTo(260,0);x.lineTo(200,80);x.lineTo(-200,80);x.closePath();x.fill();x.fillStyle='#5D3417';x.fillRect(-260,-10,520,16);x.restore()}
function globe(cx,cy,r,rot){earth(cx,cy,r,rot);x.strokeStyle='#FFD23F';x.lineWidth=10;x.beginPath();x.ellipse(cx,cy,r*1.25,r*.35,0,Math.PI*.1,Math.PI*.9);x.stroke();x.fillStyle='#FFD23F';x.beginPath();x.moveTo(cx-r*1.2,cy+r*.12);x.lineTo(cx-r*1.3,cy-r*.05);x.lineTo(cx-r*1.05,cy+r*.02);x.fill()}
const SC=[];
SC[0]=SC_role((lt,t)=>{night(t);city()},{scroll:1});
SC[1]=(lt,d,t)=>{night(t);trails(t,clamp((lt-2)/2));city();for(let i=0;i<3;i++)stick(660+i*140,FLR,.75,pose(i===1?'point':'stand'),{face:'happy',flip:-1,blink:blinkAt(lt,i)});
 you(260,FLR,1,lt>6.2?pose('think'):pose('stand'),{face:lt>6.2?'smirk':'think',t,scroll:1});chip('KUSUMAPUR (AAJ KA PATNA)',W/2,320,clamp(lt/.2),'#0D47A1','#FFD23F',48);
 if(lt>2.4)chip('"TAARE GHOOMTE HAIN"',W/2,450,clamp((lt-2.4)/.2),'#fff','#1d1d1f',48);if(lt>6.4)chip('GALAT?',300,700,clamp((lt-6.4)/.2),'#FFD23F','#1d1d1f',56);vignette(.3)};
SC[2]=(lt,d,t)=>{night(t);city();x.fillStyle='rgba(0,0,0,.25)';x.fillRect(0,0,W,H);you(540,FLR,1.2,pose('think'),{face:'think',t,scroll:1});countdown(lt,1.2,'SOCHO... SAABIT KAISE KAROGE?');vignette(.4)};
SC[3]=(lt,d,t)=>{night(t);city();const laugh=lt>2.6;for(let i=0;i<4;i++){const p=laugh?pose('hips'):pose('stand');const b=laugh?Math.abs(Math.sin(t*10+i))*12:0;stick(560+i*130,FLR-b,.72,p,{face:laugh?'big':'think',flip:-1})}
 you(250,FLR,1,lt<2.6?pose('point'):pose('shock'),{face:lt<2.6?'big':'sad',t,scroll:1});chip('"DHARTI GHOOMTI HAI!"',W/2,320,clamp((lt-.2)/.2),'#fff','#1d1d1f',50);if(lt>2.6)chip('HA HA HA!',760,820,clamp((lt-2.6)/.2),'#FFD23F','#1d1d1f',58);if(lt>4.2)chip('"HUM GIR NAHI JAATE?"',W/2,450,clamp((lt-4.2)/.2),'#C62828','#fff',46);vignette(.3)};
SC[4]=(lt,d,t)=>{grad(['#F6B867','#FCE2A4']);sun(840,260,55);x.fillStyle='#4A8EC4';x.fillRect(0,1100,W,H);x.fillStyle='#7CB342';x.fillRect(0,960,W,140);
 const sh=(lt*160)%1400;for(let i=0;i<6;i++){const px=((i*260-sh)%1400+1400)%1400-150;tree(px,1080,.9)}
 for(let i=0;i<5;i++){x.fillStyle='rgba(255,255,255,.35)';x.fillRect(((i*240-sh*1.4)%1300+1300)%1300-100,1200+i*40,80,6)}
 boat(540,1300,1,t);you(540,1300,.75,pose('think'),{face:lt>2?'shock':'think',t,scroll:1});
 chip('GANGA MEIN NAAV',W/2,320,clamp(lt/.2),'#0D47A1','#fff',52);if(lt>2.6){chip('PED PEECHE JAA RAHE?!',W/2,450,clamp((lt-2.6)/.2),'#FFD23F','#1d1d1f',48);x.strokeStyle='#FFD23F';x.lineWidth=12;x.lineCap='round';x.beginPath();x.moveTo(700,860);x.lineTo(380,860);x.moveTo(430,820);x.lineTo(380,860);x.lineTo(430,900);x.stroke()}vignette(.25)};
SC[5]=(lt,d,t)=>{grad(['#F6B867','#FCE2A4']);x.fillStyle='#4A8EC4';x.fillRect(0,1100,W,H);x.fillStyle='#7CB342';x.fillRect(0,960,W,140);for(let i=0;i<5;i++)tree(i*260+40,1080,.9);
 const bx=lerp(200,880,ease(clamp(lt/2.2)));boat(bx,1300,1,t);you(bx,1300,.75,pose('point'),{face:'big',t,scroll:1});
 chip('PED RUKE HAIN',W/2,320,1,'#2E9E5B','#fff',52);if(lt>1)chip('NAAV CHAL RAHI HAI!',W/2,450,clamp((lt-1)/.2),'#FFD23F','#1d1d1f',52);vignette(.25)};
SC[6]=(lt,d,t)=>{night(t,lt*.05);globe(540,900,300,lt*.25);you(170,FLR,.8,pose('point'),{face:'big',t,scroll:1});
 chip('TAARE RUKE HAIN',W/2,320,clamp((lt-.3)/.2),'#fff','#1d1d1f',50);if(lt>1.8)chip('DHARTI GHOOMTI HAI!',W/2,1360,clamp((lt-1.8)/.2),'#FFD23F','#1d1d1f',56);vignette(.3)};
SC[7]=(lt,d,t)=>{grad(['#3E2A1C','#6B4A30']);const k=back(clamp(lt/.5));x.save();x.translate(540,820);x.scale(k,k);x.fillStyle='#8D5524';x.beginPath();x.roundRect(-300,-360,600,720,20);x.fill();x.fillStyle='#F1DDAF';x.beginPath();x.roundRect(-270,-330,540,660,14);x.fill();
 x.fillStyle='#5D2F14';x.font='800 64px "Baloo 2"';x.textAlign='center';x.fillText('ARYABHATIYA',0,-200);x.font='700 40px "Baloo 2"';x.fillText('~499 CE',0,-140);
 x.strokeStyle='#5D2F14';x.lineWidth=6;x.beginPath();x.arc(-120,40,70,0,7);x.stroke();x.beginPath();x.moveTo(-50,40);x.lineTo(60,40);x.stroke();x.fillRect(60,20,120,40);x.restore();
 you(170,FLR,.8,pose('hips'),{face:'proud',t,scroll:1});vignette(.3)};
SC[8]=(lt,d,t)=>{night(t);globe(540,880,260,t*.2);chip('SACH MEIN! ~499 CE',W/2,320,clamp((lt-.2)/.2),'#FFD23F','#1d1d1f',54);if(lt>2.4)chip('UMR: SIRF 23 SAAL',W/2,450,clamp((lt-2.4)/.2),'#fff','#1d1d1f',50);
 you(860,FLR+40,.7,pose('salute'),{face:'proud',t,scroll:1});vignette(.3)};
SC[9]=(lt,d,t)=>{grad(['#1B2456','#3A3F7A']);boat(320,1300,.6,t);stick(320,1300,.5,pose('point'),{beard:1,face:'happy'});chip('499: ARYABHATA',320,1500,1,'#FFD23F','#1d1d1f',38);
 if(lt>1.6){boat(780,1300,.6,t);stick(780,1300,.5,pose('point'),{beard:1,scroll:1,face:'happy',flip:-1});chip('~1600s: GALILEO',780,1500,1,'#fff','#1d1d1f',38)}
 chip('WAHI NAAV, ~1000 SAAL BAAD!',W/2,360,clamp((lt-1.8)/.2),'#FFD23F','#1d1d1f',46);you(540,900,.6,pose('shock'),{face:'shock',t});vignette(.3)};
SC[10]=SC_cta;
