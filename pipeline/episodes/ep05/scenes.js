// ===== Ep5: Rani ki Vav (role-play) =====
const STN='#C9A27A',STN_D='#9C7650';
function desert(t,heat=1){grad(['#F2913E','#F8B860','#FCE0A8']);sun(820,260,80);rays(820,260,.12*heat,16,t*.05);
 x.fillStyle='#D9A866';x.fillRect(0,1180,W,FLR-1180);x.fillStyle='#E3B678';x.beginPath();x.moveTo(0,1180);x.quadraticCurveTo(300,1120,600,1180);x.quadraticCurveTo(850,1230,1080,1170);x.lineTo(1080,1200);x.lineTo(0,1200);x.fill();
 ground('#C9935A','#A8743E');x.strokeStyle='rgba(90,50,20,.45)';x.lineWidth=4;const r=rng(9);for(let i=0;i<14;i++){const sx=r()*W,sy=FLR+30+r()*300;x.beginPath();x.moveTo(sx,sy);x.lineTo(sx+30+r()*40,sy+10);x.lineTo(sx+50+r()*40,sy-8);x.stroke()}}
function dryWell(cx){x.fillStyle='#8D6E4C';x.beginPath();x.ellipse(cx,FLR-10,150,40,0,0,7);x.fill();x.fillStyle='#3A2A1C';x.beginPath();x.ellipse(cx,FLR-10,120,28,0,0,7);x.fill();x.fillStyle='#A88A64';x.fillRect(cx-150,FLR-70,300,60)}
function stepwell(cx,top,o={}){// cross-section: 7 levels going down left->right
 const w=900,h=760,lv=7;x.fillStyle='#B68A5C';x.fillRect(cx-w/2,top,w,h);
 const k=o.build==null?1:o.build;for(let i=0;i<lv;i++){if(i/lv>k)break;const sx=cx-w/2+i*(w/lv),sy=top+i*(h/lv);x.fillStyle=i%2?STN:STN_D;x.fillRect(sx,top,w/lv,sy-top+h/lv);
  x.fillStyle='rgba(255,255,255,.12)';x.fillRect(sx,sy+h/lv-12,w/lv,12);if(o.carve){x.fillStyle='rgba(70,40,20,.35)';for(let j=0;j<3;j++)x.fillRect(sx+12+j*38,top+20,22,Math.max(10,sy-top-30))}}
 // groundwater
 x.fillStyle='rgba(70,150,230,.85)';x.fillRect(cx+w/2-w/lv,top+h-90,w/lv,90);x.fillStyle='rgba(255,255,255,.4)';x.fillRect(cx+w/2-w/lv,top+h-90,w/lv,6);
 if(o.temp){const g=x.createLinearGradient(0,top,0,top+h);g.addColorStop(0,'rgba(255,80,40,.35)');g.addColorStop(1,'rgba(40,140,255,.35)');x.fillStyle=g;x.fillRect(cx-w/2,top,w,h)}}
function note100(cx,cy,s){x.save();x.translate(cx,cy);x.scale(s,s);x.fillStyle='#B9A6D9';x.beginPath();x.roundRect(-300,-140,600,280,18);x.fill();x.strokeStyle='#7E6AA8';x.lineWidth=8;x.strokeRect(-280,-120,560,240);
 x.fillStyle='#5E4A8A';x.font='800 90px "Baloo 2"';x.textAlign='left';x.fillText('100',-260,-30);x.font='800 70px "Baloo 2"';x.textAlign='right';x.fillText('₹100',260,100);
 for(let i=0;i<5;i++){x.fillStyle='#7E6AA8';x.fillRect(-40+i*45,-10+i*18,45,80-i*18)}x.restore()}
const SC=[];
SC[0]=SC_role((lt,t)=>desert(t),{});
SC[1]=(lt,d,t)=>{desert(t);dryWell(620);stick(880,FLR,1.1,lt<3.5?pose('hips'):pose('point'),{crown:1,face:'think',flip:-1,blink:blinkAt(lt,.5)});
 you(300,FLR,1,lt>4?pose('shock'):pose('stand'),{face:lt>4?'shock':'sad',t});chip('PATAN, GUJARAT',W/2,320,clamp(lt/.2),'#8E1F2E','#FFD23F',54);
 if(lt>1.4)chip('KUAN SOOKHA!',620,1150,clamp((lt-1.4)/.2),'#fff','#C62828',48);if(lt>3.6)chip('HUKM: PAANI + THANDAK!',W/2,450,clamp((lt-3.6)/.2),'#1d1d1f','#FFD23F',48);vignette(.3)};
SC[2]=(lt,d,t)=>{desert(t,.5);x.fillStyle='rgba(0,0,0,.25)';x.fillRect(0,0,W,H);you(540,FLR,1.2,pose('think'),{face:'think',t,blink:blinkAt(lt,2)});countdown(lt,1.0,'SOCHO... AAP KYA KAROGE?');vignette(.4)};
SC[3]=(lt,d,t)=>{desert(t,1.2);const k=clamp((lt-2.2)/2.6);x.fillStyle='#8D6E4C';x.beginPath();x.ellipse(600,FLR+120,330,70,0,0,7);x.fill();x.fillStyle=`rgba(70,150,230,${.9*(1-k)})`;x.beginPath();x.ellipse(600,FLR+120,300*(1-k*.7),55*(1-k*.7),0,0,7);x.fill();
 for(let i=0;i<6;i++){const ph=(t*.7+i/6)%1;x.strokeStyle=`rgba(255,255,255,${.6*(1-ph)*k})`;x.lineWidth=6;x.beginPath();x.moveTo(450+i*60,FLR+80-ph*260);x.quadraticCurveTo(470+i*60,FLR+40-ph*260,450+i*60,FLR-ph*260);x.stroke()}
 you(220,FLR,1,lt>3?pose('shock'):pose('point'),{face:lt>3?'sad':'happy',t});chip('PEHLA IDEA: TAALAAB',W/2,320,clamp((lt-.3)/.2),'#fff','#1d1d1f',50);if(lt>3)chip('PAANI UD GAYA!',W/2,450,clamp((lt-3)/.2),'#C62828','#fff',54);vignette(.3)};
SC[4]=(lt,d,t)=>{grad(['#F2913E','#F8B860']);sun(860,200,60);x.fillStyle='#B68A5C';x.fillRect(0,700,W,H);x.fillStyle='rgba(70,150,230,.85)';x.fillRect(0,1500,W,200);
 x.fillStyle='rgba(255,230,150,.35)';x.beginPath();x.moveTo(700,200);x.lineTo(1080,700);x.lineTo(300,700);x.fill();x.fillStyle='#8B6A44';x.fillRect(0,690,W,14);
 const dy=lerp(0,500,ease(clamp((lt-.8)/2.5)));you(540,700+dy-60+380*0,1,pose('point'),{face:'big',t});
 chip('NEECHE JAAO!',W/2,330,clamp((lt-.3)/.2),'#FFD23F','#1d1d1f',60);if(lt>2.6)chip('DHOOP NAHI PAHUNCHTI',W/2,1650-180,clamp((lt-2.6)/.2),'#1d1d1f','#fff',44);vignette(.3)};
SC[5]=(lt,d,t)=>{grad(['#F8B860','#FCE0A8']);stepwell(540,640,{build:clamp(lt/2.6),temp:lt>3.4});
 for(let i=0;i<7;i++){const a=clamp((lt-i*.35)/.3);if(a>0){x.globalAlpha=a;x.fillStyle='#fff';x.font='800 34px "Baloo 2"';x.textAlign='center';x.fillText(String(i+1),540-450+i*(900/7)+64,640+i*(760/7)+60);x.globalAlpha=1}}
 chip('7 MANZIL NEECHE',W/2,330,clamp((lt-.3)/.2),'#1d1d1f','#FFD23F',56);if(lt>3.4){chip('GARAM',200,600,1,'#E53935','#fff',40);chip('THANDA',880,1470,1,'#1E88E5','#fff',40)}vignette(.3)};
SC[6]=(lt,d,t)=>{grad(['#F8B860','#FCE0A8']);stepwell(540,640,{carve:true});const n=Math.floor(clamp(lt/3)*24);const r=rng(4);
 for(let i=0;i<n;i++){const px=120+r()*840,py=700+r()*600;x.fillStyle='#6B4A2C';x.beginPath();x.arc(px,py-22,9,0,7);x.fill();x.fillRect(px-6,py-14,12,26)}
 chip('500+ MOORTIYAAN',W/2,330,clamp((lt-.3)/.2),'#FFD23F','#1d1d1f',56);if(lt>2.4)chip('ULTA MANDIR!',W/2,460,clamp((lt-2.4)/.2),'#fff','#1d1d1f',52);vignette(.3)};
SC[7]=(lt,d,t)=>{grad(['#F8B860','#FCE0A8']);stepwell(540,640,{carve:true});for(let i=0;i<3;i++){const p=walkP(pose('stand'),lt*8+i);stick(260+i*200,640+(i+2)*(760/7),.45,p,{face:'happy',blink:blinkAt(lt,i)})}
 stick(860,600,.7,pose('wave'),{crown:1,face:'big',flip:-1});you(150,600,.65,pose('hips'),{face:'proud',t});chip('RANI KHUSH!',W/2,330,clamp((lt-.2)/.2),'#2E9E5B','#fff',56);vignette(.25)};
SC[8]=(lt,d,t)=>{const k=clamp((lt-5.5)/3);grad(['#8A6A44','#C9A27A']);stepwell(540,640,{carve:true});x.fillStyle=`rgba(140,105,70,${k})`;x.fillRect(540-450,640+760*(1-k),900,760*k+2);
 if(lt>5.5){for(let i=0;i<8;i++){const ph=(t*.8+i/8)%1;x.fillStyle=`rgba(100,170,230,${.6*(1-ph)})`;x.fillRect(0,560+ph*120,W,10)}}
 chip('~1063 CE',W/2,320,clamp((lt-.3)/.2),'#fff','#1d1d1f',50);chip('SACH MEIN!',W/2,440,clamp((lt-1.2)/.2),'#FFD23F','#1d1d1f',54);if(lt>6)chip('SADIYON TAK DABI RAHI',W/2,1500,clamp((lt-6)/.2),'#1d1d1f','#fff',44);vignette(.35)};
SC[9]=(lt,d,t)=>{if(lt<3.6){grad(['#8A6A44','#C9A27A']);stepwell(540,640,{carve:true});chip('1980s: KHUDAAI',W/2,330,clamp((lt-.3)/.2),'#fff','#1d1d1f',52);you(150,600,.6,pose('shock'),{face:'big',t})}
 else{grad(['#3A2A6A','#6A4A9A']);rays(540,900,.08,14,t*.1);note100(540,900,1.4*back(clamp((lt-3.6)/.4)));chip('UNESCO DHAROHAR',W/2,330,clamp((lt-3.8)/.2),'#FFD23F','#1d1d1f',52);if(lt>5)chip('₹100 KE NOTE PAR!',W/2,1350,clamp((lt-5)/.2),'#fff','#1d1d1f',54)}vignette(.3)};
SC[10]=SC_cta;
