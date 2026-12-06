// ===== Bina iske kaise jeete #4: Soap (reetha / soapnut saponins) =====
// Palette: purple-dusk palace + violet river ghat (cool) vs saffron-gold garden (warm). Contrasts #3 (amber/khas green). Red only as accent.
const VIO='#3B2A6B',VIO_L='#7A5FB8',LAV='#C9B6EE',SAFF='#F2A93B',SILK='#1E6FD9',GOLDB='#F5C542',REETHA='#A9692B',REETHA_D='#6E4119',FOAM='#F4F7FF';
function mixc(a,b,k){const p=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));const A=p(a),B=p(b);return 'rgb('+A.map((v,i)=>Math.round(lerp(v,B[i],k))).join(',')+')'}
function archP(cx,top,w,bot=FLR){const l=cx-w/2,r=cx+w/2,sp=top+w*.45;x.beginPath();x.moveTo(l,bot);x.lineTo(l,sp);x.quadraticCurveTo(l,top+w*.08,cx,top);x.quadraticCurveTo(r,top+w*.08,r,sp);x.lineTo(r,bot);x.closePath()}
function lamp(cx,cy,t){const f=1+Math.sin(t*9+cx)*.08;const g=x.createRadialGradient(cx,cy,4,cx,cy,120*f);g.addColorStop(0,'rgba(255,200,90,.55)');g.addColorStop(1,'rgba(255,200,90,0)');x.fillStyle=g;x.fillRect(cx-130,cy-130,260,260);
 x.fillStyle='#8A5A2B';x.beginPath();x.ellipse(cx,cy+14,26,10,0,0,7);x.fill();x.fillStyle='#FFD36B';x.beginPath();x.moveTo(cx,cy-26*f);x.quadraticCurveTo(cx+12,cy,cx,cy+6);x.quadraticCurveTo(cx-12,cy,cx,cy-26*f);x.fill()}
// palace hall at dusk
function palace(t,bright=0){grad([mixc('#2A1D52','#6B56B0',bright),mixc('#4A3690','#9C86D6',bright),mixc('#8E7AC8','#D8CCF4',bright)]);
 x.fillStyle='rgba(255,255,255,.08)';for(const px of[150,540,930]){archP(px,560,250,FLR-40);x.fill()}
 x.strokeStyle='rgba(245,197,66,.55)';x.lineWidth=8;for(const px of[150,540,930]){archP(px,560,250,FLR-40);x.stroke()}
 x.fillStyle='#2A1D52';x.fillRect(0,470,W,26);lamp(345,820,t);lamp(735,820,t);
 ground(mixc('#5B4699','#8F7BCB',bright),mixc('#3E2E73','#6E5AAE',bright));x.fillStyle='rgba(255,255,255,.07)';for(let i=0;i<6;i++)x.fillRect(0,FLR+60+i*85,W,5)}
// river ghat at dusk
function ghat(t){grad(['#2B2466','#6A4FA8','#E59AA8']);sun(820,700,70);x.fillStyle='#3A6FB8';x.fillRect(0,900,W,FLR-940);x.fillStyle='rgba(255,255,255,.3)';for(let i=0;i<8;i++)x.fillRect(((i*160+t*50)%1250)-90,950+(i%3)*90,90,6);
 x.fillStyle='#8C80A8';for(let i=0;i<4;i++)x.fillRect(0,FLR-60+i*0,W,60);ground('#9C90B8','#776C96');x.fillStyle='rgba(0,0,0,.12)';for(let i=0;i<5;i++)x.fillRect(0,FLR+70+i*100,W,8)}
// washing stone
function stone(cx,base){x.fillStyle='#5E5680';x.beginPath();x.moveTo(cx-190,base);x.lineTo(cx-160,base-130);x.lineTo(cx+170,base-160);x.lineTo(cx+190,base);x.closePath();x.fill();x.fillStyle='rgba(255,255,255,.15)';x.fillRect(cx-150,base-140,300,10)}
// silk saree panel with gold border; stain 0..1; torn 0..1
function saree(cx,cy,w,h,stain=1,t=0,sway=0,torn=0,shine=0){x.save();x.translate(cx,cy);x.rotate(sway);
 x.fillStyle=SILK;x.beginPath();x.moveTo(-w/2,-h/2);for(let i=0;i<=10;i++)x.lineTo(-w/2+w*i/10,-h/2+Math.sin(t*3+i)*6);for(let i=10;i>=0;i--)x.lineTo(-w/2+w*i/10,h/2+Math.sin(t*3+i+1)*8);x.closePath();x.fill();
 x.fillStyle='rgba(255,255,255,.12)';for(let i=0;i<5;i++)x.fillRect(-w/2+20+i*w/5,-h/2,18,h);
 x.fillStyle=GOLDB;x.fillRect(-w/2,h/2-46,w,30);x.fillRect(-w/2,-h/2+16,w,16);x.fillStyle='#B8860B';for(let i=0;i<w/40;i++){x.beginPath();x.arc(-w/2+20+i*40,h/2-31,7,0,7);x.fill()}
 if(stain>0){x.globalAlpha=stain;x.fillStyle='#D9B24A';x.beginPath();x.ellipse(w*.08,-h*.02,w*.2,h*.16,.4,0,7);x.fill();x.fillStyle='#B8922E';x.beginPath();x.ellipse(w*.12,h*.03,w*.11,h*.09,.2,0,7);x.fill();x.fillStyle='rgba(255,255,230,.7)';x.beginPath();x.ellipse(w*.02,-h*.08,w*.05,h*.025,.4,0,7);x.fill();x.globalAlpha=1}
 if(torn>0){x.strokeStyle='#14122a';x.lineWidth=8;x.lineCap='round';x.beginPath();x.moveTo(-w*.3,h*.1);for(let i=1;i<=5;i++)x.lineTo(-w*.3+i*w*.07*torn,h*.1+(i%2?-22:22));x.stroke()}
 if(shine>0){x.fillStyle=`rgba(255,255,255,${shine})`;for(const[sx,sy,r]of[[-w*.25,-h*.2,30],[w*.25,h*.05,22],[0,-h*.32,18]]){x.beginPath();for(let i=0;i<8;i++){const a=i*Math.PI/4+t,rr=i%2?r*.25:r;x.lineTo(sx+Math.cos(a)*rr,sy+Math.sin(a)*rr)}x.fill()}}
 x.restore()}
function reethaFruit(cx,cy,s=1){x.fillStyle=REETHA;x.beginPath();x.ellipse(cx,cy,24*s,22*s,0,0,7);x.fill();x.fillStyle=REETHA_D;x.beginPath();x.ellipse(cx+6*s,cy+6*s,12*s,10*s,0,0,7);x.fill();x.fillStyle='rgba(255,235,190,.6)';x.beginPath();x.ellipse(cx-8*s,cy-8*s,7*s,4*s,-.5,0,7);x.fill()}
function reethaTree(cx,base,t,fruitK=1){x.fillStyle='#6B4423';x.beginPath();x.moveTo(cx-45,base);x.lineTo(cx-28,base-480);x.lineTo(cx+28,base-480);x.lineTo(cx+45,base);x.fill();
 const r=rng(4);for(let i=0;i<9;i++){x.fillStyle=i%2?'#4C8A3E':'#3C7333';x.beginPath();x.arc(cx+(r()-.5)*440,base-560+(r()-.5)*260,120+r()*40,0,7);x.fill()}
 if(fruitK>0){const r2=rng(8);for(let i=0;i<14;i++){const fx=cx+(r2()-.5)*420,fy=base-560+(r2()-.5)*230;reethaFruit(fx,fy+Math.sin(t*2+i)*4,fruitK*(.9+r2()*.3))}}}
function bowl(cx,base,foam=0,t=0){x.fillStyle='#B87333';x.beginPath();x.moveTo(cx-200,base-150);x.quadraticCurveTo(cx,base+60,cx+200,base-150);x.closePath();x.fill();x.fillStyle='#7FB8E8';x.beginPath();x.ellipse(cx,base-150,200,34,0,0,7);x.fill();
 if(foam>0){const r=rng(21);for(let i=0;i<Math.floor(34*foam);i++){const bx=cx+(r()-.5)*360,by=base-160-r()*200*foam+Math.sin(t*3+i)*5,br=14+r()*26;x.fillStyle=FOAM;x.beginPath();x.arc(bx,by,br,0,7);x.fill();x.strokeStyle='rgba(150,170,230,.6)';x.lineWidth=3;x.stroke();x.fillStyle='rgba(255,255,255,.9)';x.beginPath();x.arc(bx-br*.35,by-br*.35,br*.2,0,7);x.fill()}}
 x.strokeStyle='#8A5424';x.lineWidth=8;x.beginPath();x.ellipse(cx,base-150,200,34,0,0,7);x.stroke()}
function bubbles(t,a=1){if(a<=0)return;const r=rng(31);for(let i=0;i<18;i++){const ph=(t*.25+r())%1;const bx=r()*W+Math.sin(t+i)*30,by=FLR-ph*1200,br=12+r()*22;x.globalAlpha=a*(1-ph);x.strokeStyle='rgba(255,255,255,.9)';x.lineWidth=4;x.beginPath();x.arc(bx,by,br,0,7);x.stroke();x.fillStyle='rgba(200,180,255,.25)';x.fill()}x.globalAlpha=1}
// saponin molecule: blue head (loves water) + orange tail (loves oil). ang = direction of the tail
function mol(cx,cy,s,ang,t=0){x.save();x.translate(cx,cy);x.rotate(ang);x.strokeStyle='#F2A93B';x.lineWidth=10*s;x.lineCap='round';x.lineJoin='round';x.beginPath();x.moveTo(0,0);for(let i=1;i<=6;i++)x.lineTo(i*22*s,(i%2?-12:12)*s+Math.sin(t*4+i)*2);x.stroke();
 x.fillStyle='#3FA9F5';x.beginPath();x.arc(0,0,26*s,0,7);x.fill();x.strokeStyle='#fff';x.lineWidth=4*s;x.stroke();x.restore()}
function gheeDrop(cx,cy,r){x.fillStyle='#E8C24F';x.beginPath();x.arc(cx,cy,r,0,7);x.fill();x.fillStyle='rgba(255,255,220,.6)';x.beginPath();x.ellipse(cx-r*.3,cy-r*.35,r*.3,r*.15,-.5,0,7);x.fill()}
function necklace(cx,cy,k,t){if(k<=0)return;x.save();x.translate(cx,cy);x.scale(back(k),back(k));x.strokeStyle=GOLDB;x.lineWidth=14;x.beginPath();x.arc(0,-40,170,.15*Math.PI,.85*Math.PI);x.stroke();
 for(let i=0;i<9;i++){const a=(.18+i*.08)*Math.PI;x.fillStyle=i%2?'#E0245E':'#2E7D32';x.beginPath();x.arc(Math.cos(a)*170,-40+Math.sin(a)*170,16,0,7);x.fill()}x.fillStyle='#E0245E';x.beginPath();x.arc(0,150,30,0,7);x.fill();
 x.fillStyle='rgba(255,255,255,.95)';for(const[sx,sy]of[[-120,40],[90,90],[0,150]]){x.beginPath();for(let i=0;i<8;i++){const a=i*Math.PI/4+t*2,rr=i%2?6:24;x.lineTo(sx+Math.cos(a)*rr,sy+Math.sin(a)*rr)}x.fill()}x.restore()}
const DH='#7B4FD6'; // YOU's dhobi turban (violet)
const SC=[];
SC[0]=SC_role((lt,t)=>{ghat(t);stone(780,FLR+10);saree(780,820,330,260,0,t,.05)},{turban:DH});
SC[1]=(lt,d,t)=>{const p=lt/d;palace(t);
 const sk=back(clamp((p-.18)/.1));if(sk>0){x.save();x.translate(560,820);x.scale(sk,sk);saree(0,0,440,360,clamp((p-.22)*6),t);x.restore()}
 stick(860,FLR,1.15,p<.4?pose('point'):pose('hips'),{crown:1,face:p>.75?'smirk':'shock',flip:-1,blink:blinkAt(lt,.5)});
 you(220,FLR,1,p>.78?pose('shock'):pose('stand'),{face:p>.78?'shock':(p>.3?'sad':'think'),t,turban:DH});
 chip('KAL MAHAL MEIN UTSAV!',W/2,330,clamp((lt-.3)/.2),VIO,'#FFD23F',52);if(p>.3)chip('RESHAM PAR GHEE KA DAAG!',W/2,460,clamp((p-.3)*d/.2),'#E65100','#fff',46);
 if(p>.56&&p<.8)chip('NA SAABUN, NA SURF',W/2,1100,clamp((p-.56)*d/.2),'#fff','#C62828',46);if(p>.8)chip('SUBAH TAK... WARNA!',W/2,1100,clamp((p-.8)*d/.2),'#C62828','#fff',52);vignette(.35)};
SC[2]=(lt,d,t)=>{palace(t);saree(830,1060,260,180,1,t,.05);const yp=pose('think');you(540,FLR,1.2,yp,{face:'think',t,turban:DH,blink:blinkAt(lt,2)});countdown(lt,1.2,'SOCHO... AAP KYA KAROGE?');vignette(.4)};
SC[3]=(lt,d,t)=>{const p=lt/d;ghat(t);stone(640,FLR+10);
 const beat=p>.15&&p<.7;const ph=beat?(Math.sin(t*10)*.5+.5):0;const yp=beat?mixP(pose('hamUp'),pose('hamDn'),ph):(p>.7?pose('shock'):pose('point'));
 const torn=clamp((p-.72)/.15);if(beat){saree(560+ph*40,lerp(820,FLR-200,ph),260,120,1,t,lerp(-1.1,-.15,ph),0)} else saree(640,FLR-200,320,140,1,t,-.05,torn);
 you(300,FLR,1.05,yp,{face:p>.7?'shock':(beat?'big':'happy'),t,turban:DH});
 if(beat&&ph>.85){x.fillStyle='rgba(150,210,255,.85)';const r=rng(Math.floor(t*10));for(let i=0;i<10;i++){x.beginPath();x.arc(640+(r()-.5)*300,FLR-220-r()*140,8,0,7);x.fill()}}
 chip('PATTHAR PAR PATKO!',W/2,330,clamp((lt-.3)/.2),VIO,'#fff',54);if(p>.42)chip('DAAG: JAISE KA TAISA!',W/2,460,clamp((p-.42)*d/.2),'#E65100','#fff',48);if(p>.72)chip('RESHAM PHAT RAHA HAI!',W/2,590,clamp((p-.72)*d/.2),'#C62828','#fff',48);vignette(.35)};
SC[4]=(lt,d,t)=>{const p=lt/d;const z=clamp((p-.62)/.12);
 grad(['#F6B24E','#F9D38A','#FBE9C0']);sun(880,300,70);rays(880,300,.12,12,t*.05);ground('#B98A4A','#9A6E36');
 reethaTree(620,FLR-20,t,1);if(z>0){x.save();x.translate(620,680);x.scale(back(z)*3,back(z)*3);reethaFruit(0,0,1);x.restore()}
 you(220,FLR,1,p<.15?pose('think'):pose('point'),{face:p<.15?'think':'big',t,turban:DH,blink:blinkAt(lt,.7)});
 chip('MAHAL KA BAAGH',W/2,330,clamp((p-.2)*d/.2),'#8A5A1E','#fff',54);if(z>0)chip('REETHA!',W/2,460,z,'#FFD23F','#1d1d1f',64);vignette(.3)};
SC[5]=(lt,d,t)=>{const p=lt/d;const foam=clamp((p-.35)/.3);grad(['#4A3690','#7A5FB8','#C9B6EE']);ground('#5B4699','#3E2E73');
 bowl(560,FLR-40,foam,t);bubbles(t,clamp((p-.55)*3));
 const yp=p<.35?mixP(pose('stand'),pose('point'),clamp(Math.sin(t*12)*.5+.5)):(p>.55?pose('hips'):pose('shock'));you(220,FLR,1,yp,{face:p<.35?'happy':(p>.55?'proud':'shock'),t,turban:DH});
 if(p<.4)for(let i=0;i<4;i++)reethaFruit(470+i*60,FLR-210+Math.sin(t*6+i)*8,.9);
 chip('REETHA + PAANI',W/2,330,clamp((lt-.3)/.2),REETHA_D,'#fff',54);if(p>.45)chip('JHAAG HI JHAAG!',W/2,460,clamp((p-.45)*d/.2),'#fff','#3B2A6B',60);if(p>.72)chip('BINA SAABUN KE!',W/2,600,clamp((p-.72)*d/.2),'#FFD23F','#1d1d1f',50);vignette(.3)};
// science close-up: one molecule, then labels
SC[6]=(lt,d,t)=>{const p=lt/d;grad(['#1B2350','#2D3A7A','#4E5FA8']);
 x.fillStyle='rgba(120,180,255,.18)';x.fillRect(0,1000,W,H-1000);const k=back(clamp((lt-.2)/.5));
 x.save();x.translate(540,860);x.scale(k*3.2,k*3.2);mol(-70,0,1,0,t);x.restore();
 const a1=clamp((p-.35)/.12),a2=clamp((p-.62)/.12);
 if(a1>0){chip('PAANI SE DOSTI',300,1120,a1,'#3FA9F5','#fff',44);x.globalAlpha=a1;x.fillStyle='rgba(63,169,245,.6)';for(let i=0;i<5;i++){x.beginPath();x.arc(150+i*35,1230+Math.sin(t*3+i)*8,12,0,7);x.fill()}x.globalAlpha=1}
 if(a2>0){chip('TEL SE DOSTI',790,1120,a2,SAFF,'#1d1d1f',44);x.globalAlpha=a2;gheeDrop(800,1250,40);x.globalAlpha=1}
 chip('SAPONIN',W/2,330,clamp((lt-.3)/.2),'#FFD23F','#1d1d1f',64);
 you(150,FLR+180,.7,pose('point'),{face:'big',t,turban:DH});vignette(.3)};
// micelle: molecules surround the ghee drop, then water carries it away
SC[7]=(lt,d,t)=>{const p=lt/d;grad(['#1B2350','#2D3A7A','#4E5FA8']);
 const gather=ease(clamp((p-.05)/.35)),away=ease(clamp((p-.45)/.25));const cx=lerp(540,1300,away),cy=820-away*120;
 if(p<.72){gheeDrop(cx,cy,95);const n=14;for(let i=0;i<n;i++){const a=i/n*Math.PI*2+t*.3;const far=lerp(420+(i%3)*60,230,gather);mol(cx+Math.cos(a)*far,cy+Math.sin(a)*far,1.2,a+Math.PI,t)}
  if(away>0)for(let i=0;i<4;i++){x.strokeStyle='rgba(120,200,255,.8)';x.lineWidth=10;x.lineCap='round';const yy=700+i*80,ph=(t*1.5+i*.25)%1;x.beginPath();x.moveTo(ph*W-160,yy);x.lineTo(ph*W,yy);x.stroke()}}
 else{const k=clamp((p-.72)/.1);palace(t,.5);saree(540,820,520,400,0,t,0,0,k);you(200,FLR,1,pose('hips'),{face:'proud',t,turban:DH})}
 chip('GHEE KO PAKAD LIYA!',W/2,330,clamp((lt-.4)/.2),SAFF,'#1d1d1f',52);if(p>.45&&p<.72)chip('PAANI NE BAHA DIYA',W/2,460,clamp((p-.45)*d/.2),'#3FA9F5','#fff',48);if(p>.75)chip('DAAG GAAYAB!',W/2,460,clamp((p-.75)*d/.2),'#FFD23F','#1d1d1f',60);vignette(.3)};
SC[8]=(lt,d,t)=>{palace(t,.7);const sh=clamp((lt-1.3)/.4);saree(560,780,440,340,0,t,0,0,.9);
 const wk=clamp(lt/1.2);const qp=lt<1.2?walkP(pose('stand'),lt*3):(lt<2?pose('shock'):pose('wave'));stick(lerp(1150,850,wk),FLR,1.1,qp,{crown:1,face:lt<2?'shock':'big',flip:-1});
 you(220,FLR,1.05,pose('hips'),{face:'proud',t,turban:DH});chip('WAAH!',850,580,clamp((lt-1.4)/.2),'#FFD23F','#1d1d1f',60);if(lt>2.4)chip('NAYI JAISI CHAMAK!',W/2,330,clamp((lt-2.4)/.2),VIO,'#fff',56);vignette(.25)};
SC[9]=(lt,d,t)=>{const s1=d*.26,s2=d*.55;
 if(lt<s1){grad(['#4A3690','#7A5FB8']);ground('#5B4699','#3E2E73');const k=back(clamp(lt/.5));x.save();x.translate(540,820);x.scale(k*4,k*4);reethaFruit(0,0,1);x.restore();
  chip('REETHA KA CHHILKA',W/2,330,clamp((lt-.3)/.2),REETHA_D,'#fff',50);if(lt>1.2)chip('~10% SAPONIN',W/2,1150,clamp((lt-1.2)/.2),'#FFD23F','#1d1d1f',60)}
 else if(lt<s2){grad(['#2A1D52','#4A3690','#8E7AC8']);ground('#5B4699','#3E2E73');const k=clamp((lt-s1)/.5);
  saree(330,700,300,230,0,t,-.05,0,.6*k);x.save();x.globalAlpha=k;x.fillStyle='#E8E0D0';x.beginPath();x.roundRect(620,560,280,260,30);x.fill();x.strokeStyle='#C8BBA0';x.lineWidth=6;for(let i=0;i<5;i++){x.beginPath();x.moveTo(640,590+i*50);x.quadraticCurveTo(760,570+i*50,880,590+i*50);x.stroke()}x.restore();
  chip('RESHAM + OON',W/2,330,clamp((lt-s1-.2)/.2),'#fff','#3B2A6B',52);const nk=clamp((lt-s1-(s2-s1)*.5)/.4);necklace(540,1080,nk,t);if(nk>0)chip('SUNAAR: GEHNE CHAMKAAO',W/2,1350,nk,'#FFD23F','#1d1d1f',44)}
 else{grad(['#1B2350','#3B2A6B','#7A5FB8']);rays(540,760,.12,14,t*.05);const k=back(clamp((lt-s2)/.5));
  x.save();x.translate(540,700);x.scale(k,k);x.font='800 150px "Baloo 2"';x.textAlign='center';x.lineWidth=16;x.strokeStyle='#000';x.strokeText('SHAMPOO',0,0);x.fillStyle='#fff';x.fillText('SHAMPOO',0,0);
  x.font='800 90px "Baloo 2"';x.fillStyle='#FFD23F';x.strokeText('=',0,130);x.fillText('=',0,130);x.strokeText('"CHAAMPO"',0,260);x.fillText('"CHAAMPO"',0,260);x.restore();
  if(lt>s2+2.2)chip('HINDI: DABAANA / MAALISH',W/2,330,clamp((lt-s2-2.2)/.2),'#FFD23F','#1d1d1f',48);
  you(200,FLR,.9,pose('shock'),{face:'shock',t,turban:DH})}
 vignette(.3)};
SC[10]=SC_cta;
