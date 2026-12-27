// ===== Bina iske kaise jeete #2: Clock (ghatika sinking-bowl water clock) =====
// Palette: cool turquoise sky + white stone (day), deep navy (night). Copper as accent.
const STONE='#E9EEE8',STONE_D='#B9C6BE',COPPER='#C8743A',COPPER_D='#8E4A1E',WATER='#3FB7C4';
function stars(a){if(a<=0)return;const r=rng(21);x.fillStyle=`rgba(255,255,255,${a})`;for(let i=0;i<70;i++){x.beginPath();x.arc(r()*W,r()*900,1.5+r()*2.5,0,7);x.fill()}}
function moon(cx,cy,a){if(a<=0)return;x.save();x.globalAlpha=a;sunGlow(cx,cy,260,'rgba(200,230,255,.5)');x.fillStyle='#F4F1DE';x.beginPath();x.arc(cx,cy,70,0,7);x.fill();x.fillStyle='rgba(200,200,180,.35)';x.beginPath();x.arc(cx-20,cy-12,14,0,7);x.arc(cx+24,cy+20,10,0,7);x.fill();x.restore()}
function court(t,night=0,sunOn=1){grad(['#6CCAD3','#A8E3E0','#E4F6F1']);if(sunOn&&night<1)sun(830,300,70);
 // stone pillars + lintel
 for(const px of[90,990]){x.fillStyle=STONE;x.fillRect(px-55,520,110,FLR-520);x.fillStyle=STONE_D;x.fillRect(px-70,500,140,40);x.fillRect(px-70,FLR-40,140,40);x.fillStyle='rgba(0,0,0,.06)';x.fillRect(px+20,540,35,FLR-580)}
 x.fillStyle=STONE;x.fillRect(0,440,W,70);x.fillStyle=STONE_D;x.fillRect(0,500,W,14);
 ground('#DCE6DE','#A9BDB1');x.fillStyle='rgba(0,0,0,.05)';for(let i=0;i<6;i++)x.fillRect(0,FLR+60+i*90,W,4);
 if(night>0){x.fillStyle=`rgba(12,22,64,${.78*night})`;x.fillRect(0,0,W,H);stars(night);moon(800,300,night)}}
function gong(cx,cy,s,shake=0){x.save();x.translate(cx,cy);x.scale(s,s);x.fillStyle='#6D4C41';x.fillRect(-170,-210,24,420);x.fillRect(146,-210,24,420);x.fillRect(-190,-230,380,30);
 x.strokeStyle='#4E342E';x.lineWidth=5;x.beginPath();x.moveTo(-60,-200);x.lineTo(-40,-120);x.moveTo(60,-200);x.lineTo(40,-120);x.stroke();
 x.rotate(Math.sin(shake*40)*.06*shake);const g=x.createRadialGradient(-30,-30,10,0,0,120);g.addColorStop(0,'#FFE08A');g.addColorStop(1,'#B8860B');x.fillStyle=g;x.beginPath();x.arc(0,0,120,0,7);x.fill();x.strokeStyle='#8D6E0F';x.lineWidth=8;x.beginPath();x.arc(0,0,105,0,7);x.stroke();x.beginPath();x.arc(0,0,40,0,7);x.stroke();
 if(shake>0){x.strokeStyle=`rgba(255,220,120,${shake})`;x.lineWidth=7;for(let i=1;i<=3;i++){x.beginPath();x.arc(0,0,120+i*28*(1.2-shake),-.6,.6);x.stroke();x.beginPath();x.arc(0,0,120+i*28*(1.2-shake),Math.PI-.6,Math.PI+.6);x.stroke()}}x.restore()}
// copper hemispherical bowl; fill 0..1 = water inside
function bowl(cx,cy,s,fill=0,hole=1){x.save();x.translate(cx,cy);x.scale(s,s);x.fillStyle=COPPER;x.beginPath();x.moveTo(-110,0);x.arc(0,0,110,0,Math.PI);x.closePath();x.fill();
 if(fill>0){x.save();x.beginPath();x.moveTo(-100,0);x.arc(0,0,100,0,Math.PI);x.closePath();x.clip();x.fillStyle=WATER;x.fillRect(-110,110-110*fill,220,110*fill);x.restore()}
 x.fillStyle='#E39A5E';x.beginPath();x.ellipse(0,0,110,18,0,0,7);x.fill();x.fillStyle=COPPER_D;x.beginPath();x.ellipse(0,2,96,12,0,0,7);x.fill();
 x.fillStyle='rgba(255,255,255,.25)';x.beginPath();x.ellipse(-55,45,16,34,-.5,0,7);x.fill();if(hole){x.fillStyle='#2b1a10';x.beginPath();x.arc(0,108,5,0,7);x.fill()}x.restore()}
// big water vessel cross-section; returns water surface y
function vessel(cx,base,w,h){x.fillStyle='#7E8F99';x.beginPath();x.roundRect(cx-w/2-20,base-h-20,w+40,h+20,30);x.fill();x.fillStyle='#0E5560';x.fillRect(cx-w/2,base-h,w,h-10);
 const top=base-h*.78;const g=x.createLinearGradient(0,top,0,base);g.addColorStop(0,'#5CD0DA');g.addColorStop(1,'#1E8A98');x.fillStyle=g;x.fillRect(cx-w/2,top,w,base-10-top);x.fillStyle='rgba(255,255,255,.5)';x.fillRect(cx-w/2,top,w,6);
 x.fillStyle='#A3B2BA';x.fillRect(cx-w/2-30,base-h-34,w+60,26);return top}
function sundial(cx,base,sh,ang){x.fillStyle='#CFD8D2';x.beginPath();x.ellipse(cx,base-20,200,50,0,0,7);x.fill();x.fillStyle='#9FB0A6';x.fillRect(cx-200,base-20,400,30);x.beginPath();x.ellipse(cx,base+10,200,50,0,0,Math.PI);x.fill();
 x.strokeStyle='#7d8c84';x.lineWidth=4;for(let i=-3;i<=3;i++){x.beginPath();x.moveTo(cx,base-20);x.lineTo(cx+Math.sin(i*.45)*190,base-20-Math.cos(i*.45)*46);x.stroke()}
 if(sh>0){x.save();x.globalAlpha=sh;x.strokeStyle='rgba(30,40,50,.6)';x.lineWidth=16;x.lineCap='round';x.beginPath();x.moveTo(cx,base-20);x.lineTo(cx+Math.sin(ang)*180,base-20-Math.cos(ang)*40);x.stroke();x.restore()}
 x.fillStyle='#5D6B63';x.beginPath();x.moveTo(cx-8,base-20);x.lineTo(cx,base-190);x.lineTo(cx+8,base-20);x.fill()}
function cloud(cx,cy,s){x.save();x.translate(cx,cy);x.scale(s,s);x.fillStyle='#F3F6F8';for(const[a,b,r]of[[-90,10,70],[0,-20,95],[95,10,70],[30,30,80],[-40,30,75]]){x.beginPath();x.arc(a,b,r,0,7);x.fill()}x.fillStyle='rgba(120,140,160,.25)';x.fillRect(-150,40,300,30);x.restore()}
function clockX(cx,cy,k){if(k<=0)return;x.save();x.translate(cx,cy);x.scale(back(k),back(k));x.fillStyle='#fff';x.strokeStyle='#37474F';x.lineWidth=12;x.beginPath();x.arc(0,0,110,0,7);x.fill();x.stroke();x.lineWidth=10;x.lineCap='round';x.beginPath();x.moveTo(0,0);x.lineTo(0,-70);x.moveTo(0,0);x.lineTo(50,20);x.stroke();
 x.strokeStyle='#E53935';x.lineWidth=22;x.beginPath();x.moveTo(-140,-140);x.lineTo(140,140);x.moveTo(140,-140);x.lineTo(-140,140);x.stroke();x.restore()}
const SC=[];
SC[0]=SC_role((lt,t)=>{court(t);gong(820,980,.8,0)},{hammer:1});
SC[1]=(lt,d,t)=>{const nt=clamp((lt-5.2)/.8)*(1-clamp((lt-7.6)/.6));court(t,nt);gong(560,960,.75,lt>2&&lt<3.5?clamp(1-(lt-2)/1.5):0);
 stick(860,FLR,1.15,lt<2?pose('hips'):pose('point'),{beard:1,scroll:1,face:lt>8?'smirk':'think',flip:-1,blink:blinkAt(lt,.5)});
 you(250,FLR,1,lt>7.6?pose('shock'):pose('stand'),{face:lt>7.6?'shock':'sad',t,hammer:1,blink:blinkAt(lt,1)});
 chip('HAR 24 MINUTE: DONG!',W/2,320,clamp((lt-1.2)/.2),'#1d1d1f','#FFD23F',50);if(lt>4.2)chip('DIN + RAAT',W/2,450,clamp((lt-4.2)/.2),'#fff','#1d1d1f',50);
 if(lt>6.6&&lt<8)chip('GALTI = CHHUTTI!',W/2,580,clamp((lt-6.6)/.2),'#E53935','#fff',50);clockX(560,640,clamp((lt-8.2)/.3));if(lt>8.6)chip('SADIYON BAAD',560,820,clamp((lt-8.6)/.2),'#fff','#C62828',44);vignette(.3)};
SC[2]=(lt,d,t)=>{court(t,.6);you(540,FLR,1.2,pose('think'),{face:'think',t,hammer:1,blink:blinkAt(lt,2)});countdown(lt,1.2,'SOCHO... AAP KYA KAROGE?');vignette(.4)};
SC[3]=(lt,d,t)=>{const cl=clamp((lt-3.6)/1.2),nt=clamp((lt-6.0)/.8);
 // warm sunny start, then clouds, then night
 grad(['#F7C65C','#FBE3A0','#FFF6DC']);if(cl<1){x.globalAlpha=1-cl;sun(820,300,80);rays(820,300,.15,14,t*.05);x.globalAlpha=1}
 if(cl>0){x.fillStyle=`rgba(120,140,160,${.45*cl})`;x.fillRect(0,0,W,H);cloud(lerp(1300,780,ease(cl)),300,1.1);cloud(lerp(-300,260,ease(cl)),420,.9)}
 ground('#E8D9B0','#C9B784');if(nt>0){x.fillStyle=`rgba(12,22,64,${.8*nt})`;x.fillRect(0,0,W,H);stars(nt);moon(800,260,nt)}
 sundial(620,FLR-40,(1-cl)*(1-nt),.6+lt*.05);you(220,FLR,1,lt>4?pose('shock'):pose('point'),{face:lt>6.2?'sad':lt>4?'shock':'happy',t,blink:blinkAt(lt,1.3)});
 chip('DHOOP GHADI!',W/2,330,clamp((lt-.5)/.2),'#F57C00','#fff',56);if(lt>3.8&&lt<6)chip('BAADAL!',W/2,470,clamp((lt-3.8)/.2),'#546E7A','#fff',56);if(lt>6.3)chip('RAAT = NO CHHAAYA!',W/2,470,clamp((lt-6.3)/.2),'#E53935','#fff',52);vignette(.3)};
SC[4]=(lt,d,t)=>{court(t,0,0);const k=back(clamp((lt-2.2)/.5));if(k>0)bowl(600,760,1.9*k,0,lt>5.6);
 if(lt>5.6){const z=clamp((lt-5.6)/.4);x.save();x.globalAlpha=z;x.fillStyle='#fff';x.strokeStyle='#1d1d1f';x.lineWidth=10;x.beginPath();x.arc(820,1120,140,0,7);x.fill();x.stroke();x.fillStyle=COPPER;x.fillRect(690,1040,260,90);x.fillStyle='#2b1a10';x.beginPath();x.arc(820,1085,10,0,7);x.fill();x.restore();chip('BAAREEK CHHED',820,1310,z,'#1d1d1f','#fff',40)}
 you(220,FLR,1,lt>1?pose('point'):pose('think'),{face:lt>1?'big':'think',t,blink:blinkAt(lt,.7)});chip('TAAMBE KA KATORA',W/2,330,clamp((lt-2.4)/.2),COPPER,'#fff',54);vignette(.3)};
SC[5]=(lt,d,t)=>{court(t,0,0);const top=vessel(600,FLR-20,620,560);const p=ease(clamp((lt-2.5)/(d-3)));const sink=p*p;
 const by=top+lerp(-5,60,p)+sink*120;x.save();x.beginPath();x.rect(0,0,W,H);x.clip();bowl(600,by,1.1,p,1);x.restore();
 x.fillStyle='rgba(30,138,152,.35)';x.fillRect(290,top+8,620,(FLR-30)-top-8); // water tint over bowl part
 if(lt>2.5){for(let i=0;i<5;i++){const ph=(t*1.5+i/5)%1;x.fillStyle='#BFF3F7';x.beginPath();x.arc(600,by+120-ph*80,6,0,7);x.fill()}}
 you(160,FLR,.9,pose('point'),{face:p>.6?'big':'think',t});chip('PAANI ANDAR...',W/2,330,clamp((lt-2.2)/.2),'#1d1d1f','#fff',52);if(lt>4.8)chip('DHEERE DHEERE DOOBA',W/2,460,clamp((lt-4.8)/.2),WATER,'#fff',50);vignette(.3)};
SC[6]=(lt,d,t)=>{court(t,0,0);const top=vessel(380,FLR-20,420,480);const sunk=lt>1.6;const by=sunk?FLR-150:top+40+lt*40;bowl(380,by,.85,sunk?1:.6,1);x.fillStyle='rgba(30,138,152,.35)';x.fillRect(170,top+8,420,(FLR-30)-top-8);
 const hit=lt>3.1&&lt<3.7;const sh=lt>3.2?clamp(1-(lt-3.2)/1.5):0;gong(840,900,.7,sh);
 you(720,FLR,1,hit?pose('hamDn'):(lt>2.4?pose('hamUp'):pose('point')),{face:lt>3.2?'big':'think',t,hammer:1});
 chip('1 GHATI ≈ 24 MINUTE',W/2,330,clamp((lt-.4)/.2),'#1d1d1f','#FFD23F',50);if(lt>3.2)chip('DONG!',840,620,clamp((lt-3.2)/.2),'#FFD23F','#1d1d1f',60);if(lt>4.6)chip('KHAALI KARO, PHIR SE!',W/2,460,clamp((lt-4.6)/.2),'#fff','#1d1d1f',46);vignette(.3)};
SC[7]=(lt,d,t)=>{court(t,1);const top=vessel(700,FLR-20,420,480);const gu=lt>3.6;bowl(700,gu?FLR-150:top+70,.85,gu?1:.8,1);x.fillStyle='rgba(30,138,152,.35)';x.fillRect(490,top+8,420,(FLR-30)-top-8);
 if(lt<3.6){x.fillStyle='#fff';x.font='800 70px "Baloo 2"';x.textAlign='center';for(let i=0;i<3;i++){const ph=(lt*.8+i/3)%1;x.globalAlpha=1-ph;x.fillText('z',260+ph*120,700-ph*160);x.globalAlpha=1}}
 if(gu&&lt<4.4){const k=clamp((lt-3.6)/.8);x.strokeStyle=`rgba(190,240,255,${1-k})`;x.lineWidth=8;x.beginPath();x.ellipse(700,top,80+k*160,14+k*20,0,0,7);x.stroke()}
 const p=lt<3.6?pose('stand'):pose('shock');p.head=[p.head[0]+(lt<3.6?18:0),p.head[1]+(lt<3.6?14:0)];you(240,FLR,1,p,{face:lt<3.6?'sad':'shock',t,hammer:1,blink:lt<3.6});
 if(lt>3.6)chip('GUDUP!',700,520,clamp((lt-3.6)/.2),WATER,'#fff',64);if(lt>6.5)chip('60 BAAR = 1 DIN-RAAT',W/2,330,clamp((lt-6.5)/.2),'#FFD23F','#1d1d1f',52);vignette(.35)};
SC[8]=(lt,d,t)=>{const nt=.5+.5*Math.sin(lt*1.4);court(t,nt*.8);gong(560,900,.7,clamp(1-lt/1.5));
 stick(860,FLR,1.15,pose('shock'),{beard:1,scroll:1,face:'shock',flip:-1});you(240,FLR,1.05,pose('hips'),{face:'proud',t,hammer:1});
 chip('KABHI LATE NAHI!',W/2,330,clamp((lt-.5)/.2),'#2E9E5B','#fff',56);vignette(.25)};
SC[9]=(lt,d,t)=>{const sw=7.0;if(lt<sw){grad(['#123A4A','#1E5B6E']);const k=back(clamp(lt/.5));x.save();x.translate(540,780);x.scale(k,k);x.fillStyle='#7B4A1F';x.beginPath();x.roundRect(-320,-380,640,760,20);x.fill();x.fillStyle='#F1DDAF';x.beginPath();x.roundRect(-290,-350,580,700,14);x.fill();
  x.fillStyle='#7B4A1F';x.font='800 60px "Baloo 2"';x.textAlign='center';x.fillText('SURYA SIDDHANTA',0,-250);x.font='700 38px "Baloo 2"';x.fillText('~5th century CE',0,-195);x.restore();
  bowl(540,800,1.1*k,0,1);if(lt>3)chip('60 BAAR / DIN-RAAT',W/2,1330,clamp((lt-3)/.2),'#FFD23F','#1d1d1f',50)}
 else{grad(['#2E4756','#4F6B78']);const k=back(clamp((lt-sw)/.5));x.save();x.translate(540,820);x.scale(k,k);x.fillStyle='#8A8F86';x.beginPath();x.roundRect(-260,-420,520,840,[200,200,20,20]);x.fill();x.fillStyle='#A3A89E';x.beginPath();x.roundRect(-230,-390,460,780,[180,180,14,14]);x.fill();
  x.fillStyle='#5F645C';for(let i=0;i<11;i++)x.fillRect(-170,-220+i*48,340-(i%3)*50,9);x.fillStyle='#2F3A33';x.font='800 54px "Baloo 2"';x.textAlign='center';x.fillText('NAGAI · 1058 CE',0,-290);x.restore();
  chip('GHANTA WAALE KI TANKHWAAH!',W/2,1330,clamp((lt-sw-2.5)/.2),'#FFD23F','#1d1d1f',46);you(170,FLR+40,.75,pose('point'),{face:'big',t})}vignette(.3)};
SC[10]=SC_cta;
