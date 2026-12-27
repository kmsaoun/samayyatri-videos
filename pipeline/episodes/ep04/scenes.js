// ===== Ep4: Konark Sun Temple wheel sundial =====
const STONE='#A87449',STONE_D='#7E5232',STONE_L='#C99868';
function wheel(cx,cy,R,o={}){const t=o.t||0;
 // rim
 x.fillStyle=STONE_D;x.beginPath();x.arc(cx,cy,R,0,7);x.fill();x.fillStyle=STONE;x.beginPath();x.arc(cx,cy,R*.9,0,7);x.fill();x.fillStyle='#2A1A10';x.beginPath();x.arc(cx,cy,R*.8,0,7);x.fill();
 // beads on rim
 for(let i=0;i<60;i++){const a=i/60*Math.PI*2-Math.PI/2;x.fillStyle=o.hiBeads?`rgba(255,210,63,${.6+.4*Math.sin(t*6+i)})`:STONE_L;x.beginPath();x.arc(cx+Math.cos(a)*R*.95,cy+Math.sin(a)*R*.95,R*.022,0,7);x.fill()}
 // spokes: 8 major + 8 minor
 for(let i=0;i<16;i++){const a=i/16*Math.PI*2-Math.PI/2,major=i%2===0;const w=major?R*.11:R*.045;
  x.save();x.translate(cx,cy);x.rotate(a);let col=major?STONE:STONE_L;if(major&&o.hiMajor)col='#FFD23F';if(!major&&o.hiMinor)col='#3BE8FF';
  x.fillStyle=col;x.beginPath();x.roundRect(R*.16,-w/2,R*.66,w,w/2);x.fill();if(major){x.fillStyle='rgba(0,0,0,.18)';x.beginPath();x.arc(R*.5,0,w*.7,0,7);x.fill()}x.restore()}
 // hub + axle
 x.fillStyle=STONE_D;x.beginPath();x.arc(cx,cy,R*.2,0,7);x.fill();x.fillStyle=STONE_L;x.beginPath();x.arc(cx,cy,R*.12,0,7);x.fill();x.fillStyle='#3A2414';x.beginPath();x.arc(cx,cy,R*.05,0,7);x.fill();
 if(o.shadow!=null){x.save();x.translate(cx,cy);x.rotate(o.shadow);x.fillStyle='rgba(20,10,5,.75)';x.beginPath();x.moveTo(0,-R*.03);x.lineTo(R*.8,-R*.012);x.lineTo(R*.8,R*.012);x.lineTo(0,R*.03);x.fill();x.restore()}}
function temple(cx,base,s,col=STONE){x.save();x.translate(cx,base);x.scale(s,s);x.fillStyle=col;
 x.beginPath();x.moveTo(-380,0);x.lineTo(-380,-120);x.lineTo(380,-120);x.lineTo(380,0);x.fill();
 for(let k=0;k<6;k++){const w=300-k*40,y=-120-k*55;x.fillStyle=k%2?col:STONE_D;x.fillRect(-w,y-55,w*2,55)}
 x.fillStyle=STONE_D;x.beginPath();x.moveTo(-90,-450);x.quadraticCurveTo(0,-560,90,-450);x.fill();x.fillStyle=GOLD;x.beginPath();x.arc(0,-545,14,0,7);x.fill();x.restore()}
function horse(hx,base,s,ph){x.save();x.translate(hx,base);x.scale(s,s);x.fillStyle=STONE;x.strokeStyle=STONE;x.lineCap='round';
 x.beginPath();x.ellipse(0,-120,80,38,0,0,7);x.fill();x.lineWidth=16;
 for(const [lx,o] of [[-55,0],[-35,1],[45,1],[60,0]]){const sw=Math.sin(ph+o*Math.PI)*18;x.beginPath();x.moveTo(lx,-100);x.lineTo(lx+sw,0);x.stroke()}
 x.lineWidth=26;x.beginPath();x.moveTo(60,-140);x.lineTo(105,-215);x.stroke();x.beginPath();x.ellipse(122,-215,34,18,.5,0,7);x.fill();x.restore()}
const SC=[];
SC[0]=SC_intro;
SC[1]=(lt,d,t)=>{grad(['#2A2E4A','#454E78','#7A84AA']);ground('#5A5A6E','#44445A');x.globalAlpha=.35;wheel(800,800,260,{t});x.globalAlpha=1;
 const p=pose('watch');you(380,FLR,1.15,lt<3?p:pose('think'),{face:lt<2.2?'happy':(lt<3.4?'sad':'think'),t,blink:blinkAt(lt,1)});
 if(lt>1.6)chip('SIRF SAMAY YATRA!',W/2,330,clamp((lt-1.6)/.2),'#fff','#1d1d1f',56);
 if(lt>4.6)chip('SAMAY = ?',800,1150,clamp((lt-4.6)/.2),'#FFD23F','#1d1d1f',60);vignette(.3)};
SC[2]=SC_portal;
SC[3]=(lt,d,t)=>{grad(['#E8894A','#F6B867','#FCE2A4']);sun(860,330,60);rays(860,330,.1,14,t*.04);
 x.fillStyle='#4A8EC4';x.fillRect(0,1060,W,140);temple(560,FLR-110,1.05);ground('#D8A66C','#B07C46');
 stick(760,FLR,1.05,pose('hips'),{crown:1,face:'proud',flip:-1,blink:blinkAt(lt,.4)});
 const wp=pose('wave');wp.rH=[100+Math.sin(lt*9)*20,-395];you(300,FLR,1,lt<2.2?wp:pose('stand'),{face:'big',t,look:.5,blink:blinkAt(lt,1.3)});
 chip('KONARK, ODISHA',W/2,300,clamp(lt/.2),'#8E1F2E','#FFD23F',60);chip('~1250 CE',W/2,420,clamp((lt-.4)/.2),'#fff','#1d1d1f',50);
 if(lt>1.6)chip('RAJA NARASIMHADEVA I',760,FLR-560,clamp((lt-1.6)/.2),'#F5B700','#1d1d1f',38);dust(t);vignette(.3)};
SC[4]=(lt,d,t)=>{grad(['#F6B867','#FCE2A4']);ground('#D8A66C','#B07C46');
 x.fillStyle=STONE;x.fillRect(40,1000,640,230);for(let k=0;k<4;k++){x.fillStyle=k%2?STONE:STONE_D;x.fillRect(80+k*30,1000-k*60-60,560-k*60,60)}
 for(let i=0;i<3;i++)wheel(150+i*220,1260,105,{t});
 x.globalAlpha=.7;for(let i=0;i<4;i++)horse(760+i*95,FLR-50,.55,lt*8+i*1.3);x.globalAlpha=1;for(let i=0;i<3;i++)horse(730+i*120,FLR,.65,lt*8+i);
 if(lt>2.2)chip('24 PAHIYE',W/2,330,clamp((lt-2.2)/.2),'#FFD23F','#1d1d1f',64);if(lt>4.0)chip('7 GHODE',W/2,470,clamp((lt-4.0)/.2),'#fff','#1d1d1f',58);
 you(110,FLR+100,.5,pose('shock'),{face:'shock',t});vignette(.3)};
SC[5]=(lt,d,t)=>{grad(['#2A1A10','#4A2E1C']);const z=lerp(.6,1,ease(clamp(lt/1.5)));wheel(540,860,420*z,{t});
 if(lt>2.8){x.globalAlpha=clamp((lt-2.8)/.4);sunGlow(540,860,700,'rgba(255,220,120,.35)');x.globalAlpha=1;chip('DHOOP GHADI!',W/2,300,clamp((lt-2.8)/.2),'#FFD23F','#1d1d1f',72)}
 you(160,FLR+160,.6,lt>2.8?pose('shock'):pose('think'),{face:lt>2.8?'big':'think',t});vignette(.35)};
SC[6]=(lt,d,t)=>{grad(['#2A1A10','#4A2E1C']);wheel(540,860,420,{t,hiMajor:lt>.8});
 if(lt>2.4){x.fillStyle='rgba(255,210,63,.35)';x.beginPath();x.moveTo(540,860);x.arc(540,860,330,-Math.PI/2,-Math.PI/2+Math.PI/4);x.closePath();x.fill();chip('= 3 GHANTE',760,470,clamp((lt-2.4)/.2),'#FFD23F','#1d1d1f',54)}
 chip('8 BADI TEELIYAAN',W/2,1380,clamp((lt-.8)/.2),'#fff','#1d1d1f',54);vignette(.35)};
SC[7]=(lt,d,t)=>{grad(['#2A1A10','#4A2E1C']);wheel(540,860,420,{t,hiMinor:lt<3.2,hiBeads:lt>3.0});
 chip(lt<3.0?'CHHOTI TEELI = 1.5 GHANTE':'MOTI = MINUTE',W/2,330,1,lt<3?'#3BE8FF':'#FFD23F','#1d1d1f',50);vignette(.35)};
SC[8]=(lt,d,t)=>{grad(['#F6B867','#FCE2A4']);sun(140,220,70);
 for(let i=0;i<5;i++){x.strokeStyle='rgba(255,240,180,.35)';x.lineWidth=18;x.beginPath();x.moveTo(140+i*30,220);x.lineTo(540+i*60,860);x.stroke()}
 const target=Math.PI/4;const ang=lerp(-Math.PI/2,target,ease(clamp((lt-1.0)/2.4)));wheel(540,860,400,{t,shadow:ang});
 ground('#D8A66C','#B07C46');you(170,FLR,.8,lt>4.4?pose('point'):pose('think'),{face:lt>4.4?'big':'think',t,blink:blinkAt(lt,2)});
 if(lt>4.4)chip('SUBAH 9 BAJE!',W/2,1450,clamp((lt-4.4)/.2),'#2E9E5B','#fff',64);vignette(.25)};
SC[9]=(lt,d,t)=>{grad(['#3A2A6A','#8A4A8A','#E8705A','#FFB070']);sunGlow(800,1050,700,'rgba(255,200,140,.7)');x.fillStyle='#3E6E9C';x.fillRect(0,1060,W,140);temple(600,FLR-110,1.05,'#6A4430');ground('#5A3A3A','#3E2828');
 const sk=clamp((lt-1.2)/.4);you(260,FLR,.85,mixP(pose('stand'),pose('salute'),ease(sk)),{face:'proud',t});chip('800 SAAL PEHLE',W/2,300,clamp((lt-.3)/.2),'#FFD23F','#1d1d1f',60);
 if(lt>2.6)chip('PATTHAR KI GHADI',W/2,420,clamp((lt-2.6)/.2),'#fff','#1d1d1f',52);vignette(.3)};
SC[10]=SC_cta;
