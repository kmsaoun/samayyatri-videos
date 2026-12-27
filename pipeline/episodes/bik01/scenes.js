// ===== Bina iske kaise jeete #1: Fridge (Akbar's abdar khana) =====
const SAND='#C0674A',SAND_D='#8E3E2A';
function palace(t,heat=1){grad(['#F08A3A','#F8B35A','#FCDDA0']);sun(820,260,80);rays(820,260,.12*heat,16,t*.05);arches(720,SAND);ground('#D99A6C','#B0744A');
 if(heat>0){x.strokeStyle=`rgba(255,255,255,${.18*heat})`;x.lineWidth=4;for(let i=0;i<6;i++){x.beginPath();for(let k=0;k<30;k++){const yy=1300-k*14,xx=120+i*170+Math.sin(k*.6+t*5+i)*10;k?x.lineTo(xx,yy):x.moveTo(xx,yy)}x.stroke()}}}
function thermo(cx,cy,lvl,h=360){x.fillStyle='#fff';x.strokeStyle='#333';x.lineWidth=8;x.beginPath();x.roundRect(cx-26,cy-h,52,h,26);x.fill();x.stroke();x.beginPath();x.arc(cx,cy+20,46,0,7);x.fill();x.stroke();
 const col=lvl>.5?'#E53935':'#1E88E5';x.fillStyle=col;x.beginPath();x.arc(cx,cy+20,34,0,7);x.fill();x.fillRect(cx-12,cy-(h-30)*lvl,24,(h-30)*lvl+20)}
function matka(cx,base,s,t,drops=0){x.save();x.translate(cx,base);x.scale(s,s);x.fillStyle='#B5653A';x.beginPath();x.ellipse(0,-150,140,150,0,0,7);x.fill();
 x.fillStyle='#9A522C';x.fillRect(-55,-330,110,50);x.fillStyle='#C97A4A';x.fillRect(-70,-345,140,22);x.fillStyle='rgba(255,255,255,.18)';x.beginPath();x.ellipse(-60,-200,30,70,-.3,0,7);x.fill();
 x.strokeStyle='#7A3E20';x.lineWidth=6;for(const y of[-120,-180])x.beginPath(),x.ellipse(0,y,132,16,0,0,Math.PI),x.stroke();
 if(drops>0){const r=rng(5);for(let i=0;i<14*drops;i++){const a=r()*Math.PI*2,ph=(t*.8+r())%1;x.fillStyle=`rgba(140,200,255,${1-ph})`;x.beginPath();x.ellipse(Math.cos(a)*130,-150+Math.sin(a)*140+ph*40,7,10,0,0,7);x.fill()}}x.restore()}
function surahi(cx,cy,s,frost=0,ang=0){x.save();x.translate(cx,cy);x.rotate(ang);x.scale(s,s);const g=x.createLinearGradient(-80,0,80,0);g.addColorStop(0,'#8D99A6');g.addColorStop(.5,'#E6ECF2');g.addColorStop(1,'#7A8694');
 x.fillStyle=g;x.beginPath();x.ellipse(0,40,85,95,0,0,7);x.fill();x.fillRect(-22,-120,44,90);x.fillRect(-36,-130,72,16);
 if(frost>0){x.fillStyle=`rgba(220,245,255,${.75*frost})`;x.beginPath();x.ellipse(0,40,85,95,0,0,7);x.fill();const r=rng(8);x.fillStyle='#fff';for(let i=0;i<20*frost;i++){x.beginPath();x.arc((r()-.5)*140,40+(r()-.5)*160,3+r()*4,0,7);x.fill()}}x.restore()}
function shoraBag(cx,base,s){x.save();x.translate(cx,base);x.scale(s,s);x.fillStyle='#E8D9B0';x.beginPath();x.moveTo(-90,0);x.quadraticCurveTo(-110,-150,-60,-200);x.lineTo(60,-200);x.quadraticCurveTo(110,-150,90,0);x.closePath();x.fill();
 x.fillStyle='#fff';for(let i=0;i<9;i++){x.beginPath();x.arc(-40+i*10,-205-(i%3)*8,8,0,7);x.fill()}x.fillStyle='#5D4037';x.font='800 40px "Baloo 2"';x.textAlign='center';x.fillText('SHORA',0,-90);x.restore()}
function fridgeX(cx,cy,k){if(k<=0)return;x.save();x.translate(cx,cy);x.scale(back(k),back(k));x.fillStyle='#F2F4F7';x.strokeStyle='#9AA5B1';x.lineWidth=6;x.beginPath();x.roundRect(-80,-130,160,260,16);x.fill();x.stroke();x.beginPath();x.moveTo(-80,-30);x.lineTo(80,-30);x.stroke();x.fillStyle='#9AA5B1';x.fillRect(50,-100,8,50);x.fillRect(50,0,8,70);
 x.strokeStyle='#E53935';x.lineWidth=22;x.lineCap='round';x.beginPath();x.moveTo(-110,-150);x.lineTo(110,150);x.moveTo(110,-150);x.lineTo(-110,150);x.stroke();x.restore()}
const SC=[];
SC[0]=SC_role((lt,t)=>palace(t),{});
SC[1]=(lt,d,t)=>{palace(t);stick(820,FLR,1.15,lt<2.5?pose('hips'):pose('point'),{crown:1,face:'think',flip:-1,blink:blinkAt(lt,.5)});
 you(330,FLR,1,lt>5?pose('shock'):pose('stand'),{face:lt>5?'shock':'sad',t,blink:blinkAt(lt,1)});thermo(560,900,.9);chip('45°C',560,560,clamp((lt-.3)/.2),'#E53935','#fff',56);
 chip('HUKM: THANDA PAANI!',W/2,320,clamp((lt-2.2)/.2),'#1d1d1f','#FFD23F',52);fridgeX(560,760,clamp((lt-5.2)/.3));if(lt>6.2)chip('300+ SAAL BAAD',560,1000,clamp((lt-6.2)/.2),'#fff','#C62828',44);vignette(.3)};
SC[2]=(lt,d,t)=>{palace(t,.5);x.fillStyle='rgba(0,0,0,.25)';x.fillRect(0,0,W,H);you(540,FLR,1.2,pose('think'),{face:'think',t,blink:blinkAt(lt,2)});countdown(lt,1.2,'SOCHO... AAP KYA KAROGE?');vignette(.4)};
SC[3]=(lt,d,t)=>{palace(t);x.fillStyle='rgba(60,30,10,.35)';x.beginPath();x.moveTo(380,700);x.lineTo(1000,700);x.lineTo(1080,FLR);x.lineTo(300,FLR);x.fill();x.fillStyle=SAND_D;x.fillRect(360,680,660,30);
 x.fillStyle='#B0BEC5';x.beginPath();x.ellipse(700,FLR-60,120,60,0,0,7);x.fill();x.fillStyle='#64B5F6';x.beginPath();x.ellipse(700,FLR-90,100,22,0,0,7);x.fill();
 thermo(900,1000,.88);you(240,FLR,1,lt>3?pose('hips'):pose('point'),{face:lt>3?'sad':'happy',t,blink:blinkAt(lt,1.3)});
 if(lt>1.8)chip('1 GHANTA BAAD...',W/2,330,clamp((lt-1.8)/.2),'#fff','#1d1d1f',54);if(lt>3.3)chip('ABHI BHI GARAM!',W/2,460,clamp((lt-3.3)/.2),'#E53935','#fff',54);vignette(.3)};
SC[4]=(lt,d,t)=>{palace(t,.4);matka(620,FLR,1.6,t,clamp((lt-2.5)/2));
 if(lt>2.4){const k=clamp((lt-2.4)/.4);x.save();x.globalAlpha=k;x.fillStyle='#fff';x.strokeStyle='#1d1d1f';x.lineWidth=10;x.beginPath();x.arc(820,620,190,0,7);x.fill();x.stroke();
  x.fillStyle='#B5653A';x.fillRect(640,560,360,120);const r=rng(3);for(let i=0;i<10;i++){x.fillStyle='#5A2E14';x.beginPath();x.arc(660+r()*320,570+r()*100,9,0,7);x.fill()}for(let i=0;i<6;i++){const ph=(t*.9+i/6)%1;x.fillStyle='#64B5F6';x.beginPath();x.ellipse(680+i*55,690+ph*90,9,13,0,0,7);x.fill()}x.restore()}
 you(220,FLR,1,pose('point'),{face:'big',t,blink:blinkAt(lt,.7)});chip('MITTI KA MATKA',W/2,330,clamp((lt-.4)/.2),'#B5653A','#fff',54);if(lt>3.4)chip('CHHOTE CHHED',820,870,clamp((lt-3.4)/.2),'#1d1d1f','#fff',40);vignette(.3)};
SC[5]=(lt,d,t)=>{palace(t,.3);matka(560,FLR,1.6,t,1);const lv=lerp(.85,.35,ease(clamp((lt-1.6)/2.6)));thermo(900,980,lv);
 for(let i=0;i<5;i++){const ph=(t*.6+i/5)%1;x.strokeStyle=`rgba(255,120,40,${.8*(1-ph)})`;x.lineWidth=8;x.beginPath();for(let k=0;k<12;k++){const yy=880-ph*300-k*12,xx=380+i*90+Math.sin(k*.8+t*4)*12;k?x.lineTo(xx,yy):x.moveTo(xx,yy)}x.stroke()}
 chip('PAANI UDTA HAI = GARMI JAATI HAI',W/2,330,clamp((lt-.6)/.2),'#fff','#1d1d1f',44);if(lt>4.4)chip('THANDA!',900,560,clamp((lt-4.4)/.2),'#1E88E5','#fff',58);
 you(180,FLR,.9,lt>4.4?pose('hips'):pose('think'),{face:lt>4.4?'proud':'think',t});vignette(.3)};
SC[6]=(lt,d,t)=>{palace(t);stick(820,FLR,1.1,lt<2?pose('shock'):pose('hips'),{crown:1,face:lt<2?'sad':'think',flip:-1});
 if(lt>2.4)shoraBag(470,FLR,1.4*back(clamp((lt-2.4)/.35)));you(230,FLR,1,lt>2.4?pose('point'):pose('shock'),{face:lt>2.4?'smirk':'shock',t});
 chip('AUR THANDA!',W/2,330,clamp((lt-.3)/.2),'#E53935','#fff',56);if(lt>2.8)chip('SECRET HATHIYAAR: SHORA',W/2,460,clamp((lt-2.8)/.2),'#1d1d1f','#FFD23F',48);vignette(.3)};
SC[7]=(lt,d,t)=>{palace(t,.2);const frost=clamp((lt-5.0)/3.5);
 x.fillStyle='#795548';x.beginPath();x.moveTo(300,1060);x.lineTo(820,1060);x.lineTo(770,FLR);x.lineTo(350,FLR);x.fill();x.fillStyle=`rgb(${lerp(100,170,frost)},${lerp(170,220,frost)},255)`;x.fillRect(320,1080,480,40);
 surahi(560,1010,1.05,frost,Math.sin(t*6)*.12*(lt>2?1:0));if(lt<3.2)shoraBag(950,FLR,.8);
 thermo(950,900,lerp(.8,.15,frost),300);you(170,FLR,.85,pose('point'),{face:frost>.6?'big':'think',t});
 chip('PAANI + SHORA',W/2,330,clamp((lt-.8)/.2),'#1d1d1f','#FFD23F',52);if(lt>3.2)chip('15 MINUTE GHUMAO',W/2,460,clamp((lt-3.2)/.2),'#fff','#1d1d1f',48);if(frost>.9)chip('EKDAM THANDA!',560,700,1,'#1E88E5','#fff',56);vignette(.3)};
SC[8]=(lt,d,t)=>{palace(t,.3);rays(540,700,.15,14,t*.2);const p=pose('wave');p.rH=[100+Math.sin(lt*9)*20,-395];stick(780,FLR,1.15,p,{crown:1,face:'big',flip:-1});
 you(330,FLR,1.05,pose('hips'),{face:'proud',t});surahi(560,760,.55,1,0);chip('NAUKRI BACH GAYI!',W/2,330,clamp((lt-.5)/.2),'#2E9E5B','#fff',56);vignette(.25)};
SC[9]=(lt,d,t)=>{if(lt<5.2){grad(['#3E2A1C','#6B4A30']);const k=back(clamp(lt/.5));x.save();x.translate(540,800);x.scale(k,k);x.fillStyle='#7B1F2A';x.beginPath();x.roundRect(-300,-380,600,760,20);x.fill();x.fillStyle='#F1DDAF';x.beginPath();x.roundRect(-270,-350,540,700,14);x.fill();
  x.fillStyle='#7B1F2A';x.font='800 64px "Baloo 2"';x.textAlign='center';x.fillText('AIN-I-AKBARI',0,-220);x.font='700 40px "Baloo 2"';x.fillText('~1590s',0,-160);x.fillStyle='#5D4037';for(let i=0;i<8;i++)x.fillRect(-200,-90+i*50,400-(i%3)*60,10);x.restore();
  chip('SACH MEIN LIKHA HAI!',W/2,1350,clamp((lt-1.5)/.2),'#FFD23F','#1d1d1f',52)}
 else{grad(['#E3F2FD','#FFFFFF']);x.fillStyle='#CFD8DC';x.fillRect(0,1060,W,40);x.fillStyle='#ECEFF1';x.fillRect(0,1100,W,H);matka(540,1080,1.2,t,.5);you(220,FLR,.9,pose('point'),{face:'big',t});chip('AAJ KA DESI FRIDGE',W/2,330,clamp((lt-5.4)/.2),'#B5653A','#fff',54)}vignette(.3)};
SC[10]=SC_cta;
