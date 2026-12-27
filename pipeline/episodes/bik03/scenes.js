// ===== Bina iske kaise jeete #3: AC (khas ki tatti, wetted vetiver screens) =====
// Palette: hot amber/ochre outside (warm) vs deep khas-green cool room (cool). Contrasts #2 (turquoise/navy). Red only as accent.
const KHAS='#8C7A3C',KHAS_D='#5C4E22',GREEN='#2F6B55',GREEN_L='#5FA884',OCHRE='#E8A447',SAND='#F3D08C';
function mixc(a,b,k){const p=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));const A=p(a),B=p(b);return 'rgb('+A.map((v,i)=>Math.round(lerp(v,B[i],k))).join(',')+')'}
function heat(x0,y0,w,h,t,a=1){if(a<=0)return;x.save();x.strokeStyle=`rgba(255,120,30,${.5*a})`;x.lineWidth=7;x.lineCap='round';for(let i=0;i<6;i++){const cx=x0+w*(i+.5)/6;x.beginPath();for(let k=0;k<=20;k++){const yy=y0+h-k*h/20-((t*120+i*40)%60);x.lineTo(cx+Math.sin(k*.9+t*5+i)*14,yy)}x.stroke()}x.restore()}
// pointed Mughal arch path
function archPath(cx,top,w){const l=cx-w/2,r=cx+w/2,sp=top+w*.45;x.beginPath();x.moveTo(l,FLR);x.lineTo(l,sp);x.quadraticCurveTo(l,top+w*.08,cx,top);x.quadraticCurveTo(r,top+w*.08,r,sp);x.lineTo(r,FLR);x.closePath()}
function outside(t,cx,top,w,a=1){x.save();archPath(cx,top,w);x.clip();const g=x.createLinearGradient(0,top,0,FLR);g.addColorStop(0,'#F08A24');g.addColorStop(.6,'#F8C15C');g.addColorStop(1,'#F6D69A');x.fillStyle=g;x.fillRect(cx-w,top-50,w*2,FLR-top+60);
 sun(cx+w*.15,top+170,55);x.fillStyle='#D99A4E';x.fillRect(cx-w,FLR-120,w*2,120);heat(cx-w/2,top+200,w,FLR-top-260,t,a);x.restore()}
// room: cool 0 = hot ochre, 1 = cool khas green
function room(t,cool=0,doorW=380){grad([mixc('#F2B45A',GREEN,cool),mixc('#F7CD80',GREEN_L,cool),mixc('#F9DDA4','#9CCDB0',cool)]);
 // wall panels
 x.fillStyle=`rgba(255,255,255,${.12})`;for(const px of[110,970]){x.save();archPath(px,700,160);x.fill();x.restore()}
 x.fillStyle=mixc('#C97F2E','#1F4D3D',cool);x.fillRect(0,440,W,30);
 outside(t,540,560,doorW);x.strokeStyle=mixc('#9E5B1C','#173C30',cool);x.lineWidth=26;archPath(540,560,doorW);x.stroke();
 ground(mixc('#D9934A','#2B5B49',cool),mixc('#B8722E','#1E4436',cool));
 // carpet
 x.fillStyle=mixc('#B5462F','#7A3B2E',cool);x.beginPath();x.ellipse(540,FLR+170,430,90,0,0,7);x.fill();x.strokeStyle=mixc('#F5C46A','#E0C27A',cool);x.lineWidth=8;x.beginPath();x.ellipse(540,FLR+170,380,70,0,0,7);x.stroke();
 if(cool<.5)dust(t,'255,200,120',25,7);if(cool>0){x.fillStyle=`rgba(120,220,200,${.08*cool})`;x.fillRect(0,0,W,H)}}
// woven khas mat; wet 0..1
function khasMat(cx,top,w,h,wet=0,t=0,sway=0){x.save();x.translate(cx,top);x.rotate(sway);x.fillStyle='#B08850';x.fillRect(-w/2-30,-14,w+60,26);
 const n=Math.floor(w/14);for(let i=0;i<n;i++){const px=-w/2+i*14+7;x.strokeStyle=i%2?KHAS:mixc('#8C7A3C','#A99A55',.5);x.lineWidth=12;x.beginPath();x.moveTo(px,10);x.lineTo(px+Math.sin(i)*3,h);x.stroke()}
 x.fillStyle=KHAS_D;for(let y=60;y<h;y+=110)x.fillRect(-w/2,y,w,12);
 if(wet>0){x.fillStyle=`rgba(70,170,200,${.35*wet})`;x.fillRect(-w/2,10,w,h-10);x.fillStyle=`rgba(200,245,255,${.8*wet})`;const r=rng(5);for(let i=0;i<14;i++){const px=-w/2+r()*w,py=(r()*h+t*300)%h;x.beginPath();x.ellipse(px,py,5,9,0,0,7);x.fill()}}
 x.restore()}
// arrows of air: col hot/cool
function wind(x0,x1,y,t,col,a=1,n=3){if(a<=0)return;x.save();x.globalAlpha=a;x.strokeStyle=col;x.fillStyle=col;x.lineWidth=12;x.lineCap='round';for(let i=0;i<n;i++){const ph=(t*.7+i/n)%1;const px=lerp(x0,x1,ph),yy=y+i*90-((n-1)*45);const dr=Math.sign(x1-x0);x.beginPath();x.moveTo(px-70*dr,yy);x.quadraticCurveTo(px-35*dr,yy-18,px,yy);x.stroke();x.beginPath();x.moveTo(px+22*dr,yy);x.lineTo(px-6*dr,yy-18);x.lineTo(px-6*dr,yy+18);x.fill()}x.restore()}
function vapor(cx,top,w,h,t,a=1){if(a<=0)return;const r=rng(9);for(let i=0;i<12;i++){const ph=(t*.5+r())%1;const px=cx-w/2+r()*w+Math.sin(t*2+i)*15,py=top+h*(1-ph)-ph*160;x.fillStyle=`rgba(255,255,255,${.55*a*(1-ph)})`;x.beginPath();x.arc(px,py,14+ph*24,0,7);x.fill()}}
function sweat(px,py,s,p,t,a=1){if(a<=0)return;const hx=px+p.head[0]*s,hy=py+p.head[1]*s;x.fillStyle=`rgba(90,190,255,${a})`;for(let i=0;i<3;i++){const ph=(t*1.3+i/3)%1;const sx=hx+(i-1)*48*s,sy=hy-30*s+ph*90*s;x.beginPath();x.moveTo(sx,sy-14);x.quadraticCurveTo(sx+10,sy+4,sx,sy+8);x.quadraticCurveTo(sx-10,sy+4,sx,sy-14);x.fill()}}
function fanAt(px,py,s,p,ang){const hx=px+p.rH[0]*s,hy=py+p.rH[1]*s;x.save();x.translate(hx,hy);x.rotate(ang);x.strokeStyle='#7A5230';x.lineWidth=10;x.beginPath();x.moveTo(0,0);x.lineTo(0,-90);x.stroke();x.fillStyle='#C9A25A';x.beginPath();x.ellipse(0,-180,85,100,0,0,7);x.fill();x.strokeStyle='#8A6A2E';x.lineWidth=4;for(let i=-3;i<=3;i++){x.beginPath();x.moveTo(0,-90);x.lineTo(i*26,-270);x.stroke()}x.restore()}
function acX(cx,cy,k){if(k<=0)return;x.save();x.translate(cx,cy);x.scale(back(k),back(k));x.fillStyle='#F4F6F8';x.strokeStyle='#90A4AE';x.lineWidth=8;x.beginPath();x.roundRect(-170,-60,340,120,24);x.fill();x.stroke();x.fillStyle='#B0BEC5';for(let i=0;i<4;i++)x.fillRect(-140,15+i*9-10,280,4);x.fillStyle='#4CAF50';x.beginPath();x.arc(140,-35,8,0,7);x.fill();
 x.strokeStyle='#E53935';x.lineWidth=22;x.lineCap='round';x.beginPath();x.moveTo(-150,-110);x.lineTo(150,110);x.moveTo(150,-110);x.lineTo(-150,110);x.stroke();x.restore()}
function grassClump(cx,base,s,t,roots=0){x.save();x.translate(cx,base);x.scale(s,s);for(let i=-6;i<=6;i++){x.strokeStyle=i%2?'#4E9A47':'#3B7D3A';x.lineWidth=9;x.beginPath();x.moveTo(i*6,0);x.quadraticCurveTo(i*14,-150,i*30+Math.sin(t*2+i)*10,-300+Math.abs(i)*14);x.stroke()}
 if(roots>0){x.globalAlpha=roots;const r=rng(3);for(let i=0;i<16;i++){x.strokeStyle=i%2?'#B08850':'#8C6A30';x.lineWidth=6;x.beginPath();x.moveTo((r()-.5)*40,0);let px=0,py=0;for(let k=0;k<6;k++){px+=(r()-.5)*40;py+=40+r()*20;x.lineTo(px+(i-8)*6,py)}x.stroke()}x.globalAlpha=1}x.restore()}
function scent(cx,cy,t,a=1,col='150,230,170'){if(a<=0)return;x.save();x.strokeStyle=`rgba(${col},${.8*a})`;x.lineWidth=8;x.lineCap='round';for(let i=0;i<3;i++){const ph=(t*.6+i/3)%1;x.globalAlpha=a*(1-ph);x.beginPath();for(let k=0;k<12;k++)x.lineTo(cx+(i-1)*60+Math.sin(k*.8+t*3)*18,cy-ph*120-k*14);x.stroke()}x.restore()}
function flakes(t,a){if(a<=0)return;const r=rng(13);x.fillStyle=`rgba(255,255,255,${.85*a})`;x.font='800 54px "Baloo 2"';x.textAlign='center';for(let i=0;i<14;i++){const px=r()*W,py=((r()*1400+t*90)%1400)+100;x.fillText('❄',px+Math.sin(t+i)*20,py)}}
function cooler(cx,base,k,t){if(k<=0)return;x.save();x.translate(cx,base);x.scale(back(k),back(k));x.fillStyle='#ECEFF1';x.strokeStyle='#78909C';x.lineWidth=8;x.beginPath();x.roundRect(-230,-620,460,620,30);x.fill();x.stroke();
 // khas pad side window
 x.fillStyle=KHAS;x.fillRect(-190,-560,380,250);x.strokeStyle=KHAS_D;x.lineWidth=5;for(let i=0;i<14;i++){x.beginPath();x.moveTo(-190+i*28,-560);x.lineTo(-180+i*28,-310);x.stroke()}x.fillStyle='rgba(70,170,200,.3)';x.fillRect(-190,-560,380,250);
 x.fillStyle='#90A4AE';x.beginPath();x.arc(0,-170,110,0,7);x.fill();x.save();x.translate(0,-170);x.rotate(t*8);x.fillStyle='#CFD8DC';for(let i=0;i<3;i++){x.rotate(2.09);x.beginPath();x.ellipse(0,-55,28,55,0,0,7);x.fill()}x.restore();x.restore()}
function ainBook(k){x.save();x.translate(540,780);x.scale(k,k);x.fillStyle='#1F4D3D';x.beginPath();x.roundRect(-330,-390,660,780,20);x.fill();x.fillStyle='#F1DDAF';x.beginPath();x.roundRect(-300,-360,600,720,14);x.fill();
 x.strokeStyle='#C9A96A';x.lineWidth=8;x.strokeRect(-270,-330,540,660);x.fillStyle='#1F4D3D';x.font='800 64px "Baloo 2"';x.textAlign='center';x.fillText('AIN-I-AKBARI',0,-240);x.font='700 38px "Baloo 2"';x.fillText('Akbar ka darbaar · ~1590s',0,-185);x.restore()}
const SC=[];
SC[0]=SC_role((lt,t)=>{room(t,0);heat(0,500,W,800,t,.6);stick(800,FLR,1.15,pose('hips'),{crown:1,face:'smirk',flip:-1})},{turban:'#2E8B57'});
SC[1]=(lt,d,t)=>{const p=lt/d;room(t,0);heat(0,500,W,800,t,.8);
 stick(820,FLR,1.15,p<.35?pose('point'):pose('hips'),{crown:1,face:p>.75?'smirk':'think',flip:-1,blink:blinkAt(lt,.5)});
 const yp=p>.78?pose('shock'):pose('stand');you(260,FLR,1,yp,{face:p>.78?'shock':'sad',t,turban:'#2E8B57'});sweat(260,FLR,1,yp,t,1);
 chip('JOON KI LOO!',W/2,330,clamp((lt-.4)/.2),'#E65100','#fff',56);if(p>.25)chip('KAMRA THANDA KARO!',W/2,460,clamp((p-.25)*d/.2),'#1d1d1f','#FFD23F',50);
 if(p>.5&&p<.8)acX(540,700,clamp((p-.5)*d/.3));if(p>.56&&p<.8)chip('NA BIJLI, NA AC',W/2,860,clamp((p-.56)*d/.2),'#fff','#C62828',46);
 if(p>.8)chip('KAL TAK... WARNA!',W/2,640,clamp((p-.8)*d/.2),'#C62828','#fff',52);vignette(.35)};
SC[2]=(lt,d,t)=>{room(t,0);heat(0,500,W,800,t,.6);const yp=pose('think');you(540,FLR,1.2,yp,{face:'think',t,turban:'#2E8B57',blink:blinkAt(lt,2)});sweat(540,FLR,1.2,yp,t,.8);countdown(lt,1.2,'SOCHO... AAP KYA KAROGE?');vignette(.4)};
SC[3]=(lt,d,t)=>{const p=lt/d;room(t,0);heat(0,500,W,800,t,1);
 const yp=p<.22?pose('point'):pose('wave');const fast=p>.2?Math.sin(t*(p>.5?22:12))*.5:0;you(330,FLR,1.05,yp,{face:p<.22?'big':(p>.75?'sad':'shock'),t,turban:'#2E8B57'});fanAt(330,FLR,1.05,yp,fast+.3);
 if(p>.3){x.save();x.translate(700,820);x.rotate(t*3);x.strokeStyle='rgba(255,110,20,.75)';x.lineWidth=12;x.lineCap='round';for(let i=0;i<3;i++){x.rotate(2.09);x.beginPath();x.arc(0,0,110+i*30,0,1.6);x.stroke()}x.restore()}
 sweat(330,FLR,1.05,yp,t*1.6,clamp((p-.55)*5));
 chip('BADA PANKHA!',W/2,330,clamp((lt-.4)/.2),'#2E8B57','#fff',56);if(p>.42)chip('GARAM HAWA HI GARAM!',W/2,460,clamp((p-.42)*d/.2),'#E65100','#fff',50);if(p>.75)chip('PASEENE MEIN TAR!',W/2,590,clamp((p-.75)*d/.2),'#C62828','#fff',50);vignette(.35)};
SC[4]=(lt,d,t)=>{const p=lt/d;const z=clamp((p-.55)/.15);
 grad(['#A7DDB8','#D7F0C8','#F2EBC2']);sun(860,280,60);x.fillStyle='#3E9BC4';x.fillRect(0,FLR-170,W,100);x.fillStyle='rgba(255,255,255,.4)';for(let i=0;i<7;i++)x.fillRect(((i*170+t*60)%1200)-80,FLR-140+(i%2)*40,80,6);
 ground('#8A6A3A','#6E522B');x.fillStyle='rgba(0,0,0,.08)';for(let i=0;i<5;i++)x.fillRect(0,FLR+80+i*90,W,6);
 for(const[gx,gs]of[[560,1.1],[760,.9],[900,1]])grassClump(gx,FLR,gs,t,z);scent(700,FLR+260,t,z,'120,220,150');
 you(220,FLR,1,p<.12?pose('think'):pose('point'),{face:p<.12?'think':'big',t,turban:'#2E8B57',blink:blinkAt(lt,.7)});
 chip('NADI KINAARE: KHAS',W/2,330,clamp((p-.2)*d/.2),'#2E8B57','#fff',54);if(z>0)chip('JADON MEIN KHUSHBOO',W/2,460,z,'#fff','#2E6B4F',50);vignette(.3)};
SC[5]=(lt,d,t)=>{const p=lt/d;room(t,.15);const drop=ease(clamp((p-.35)/.12));const mt=lerp(-900,555,drop);
 if(p<.35){const k=back(clamp(lt/.5));khasMat(600,700,320*k,300*k,0,t)} else khasMat(540,mt,380,FLR-560,0,t,Math.sin(t*3)*.01*(1-drop));
 const laugh=p>.72;you(200,FLR,1,laugh?pose('hips'):pose('point'),{face:laugh?'big':'happy',t,turban:'#2E8B57'});
 stick(890,FLR,1.05,laugh?pose('shock'):pose('stand'),{turban:'#1565C0',face:laugh?'shock':'think',flip:-1});
 chip('KHAS KI CHATAAI',W/2,330,clamp((lt-.3)/.2),KHAS_D,'#fff',54);if(p>.55)chip('KHAS KI TATTI!',W/2,460,clamp((p-.55)*d/.2),'#FFD23F','#1d1d1f',60);if(p>.74)chip('HAAN, YAHI NAAM HAI!',W/2,600,clamp((p-.74)*d/.2),'#fff','#1d1d1f',48);vignette(.3)};
// cross-section: left = outside, mat in the middle, right = inside
function cross(t,cool,wet){const g=x.createLinearGradient(0,0,0,FLR);g.addColorStop(0,'#F08A24');g.addColorStop(1,'#F8D08A');x.fillStyle=g;x.fillRect(0,0,540,FLR);sun(200,300,60);heat(0,500,520,800,t,1-cool*.3);
 const g2=x.createLinearGradient(0,0,0,FLR);g2.addColorStop(0,mixc('#F2B45A',GREEN,cool));g2.addColorStop(1,mixc('#F9DDA4','#9CCDB0',cool));x.fillStyle=g2;x.fillRect(540,0,540,FLR);
 x.fillStyle='#D99A4E';x.fillRect(0,FLR,540,H);x.fillStyle=mixc('#D9934A','#2B5B49',cool);x.fillRect(540,FLR,540,H);
 x.fillStyle='#9E5B1C';x.fillRect(500,380,80,140);khasMat(540,520,90,FLR-520,wet,t);
 x.font='800 44px "Baloo 2"';x.textAlign='center';x.fillStyle='rgba(0,0,0,.35)';x.fillText('BAAHAR',270,FLR+90);x.fillText('ANDAR',810,FLR+90)}
SC[6]=(lt,d,t)=>{const p=lt/d;const wet=clamp((lt-1.2)/.6);cross(t,0,wet);
 const np=lt>1.0&&lt<2?pose('point'):pose('stand');stick(300,FLR,1,np,{turban:'#6D4C41',face:'happy'});
 // water pot + splash arc
 const hx=300+np.rH[0],hy=FLR+np.rH[1];x.fillStyle='#A0522D';x.beginPath();x.arc(hx,hy,34,0,7);x.fill();
 if(lt>1.1){const k=clamp((lt-1.1)/.6);x.fillStyle='rgba(120,210,255,.85)';for(let i=0;i<10;i++){const q=(k+i*.08)%1;x.beginPath();x.arc(lerp(hx,520,q),hy-Math.sin(q*Math.PI)*120+i*14,8,0,7);x.fill()}}
 wind(40,500,900,t,'#E65100',clamp((p-.45)*4),3);you(830,FLR,.95,pose('think'),{face:'think',t,turban:'#2E8B57'});
 chip('PAANI CHHIDKO!',W/2,330,clamp((lt-.8)/.2),'#1565C0','#fff',54);if(p>.5)chip('GARAM LOO →',270,460,clamp((p-.5)*d/.2),'#E65100','#fff',48);vignette(.3)};
SC[7]=(lt,d,t)=>{const p=lt/d;const cool=clamp((p-.4)/.4);cross(t,cool,1);wind(40,500,900,t,'#E65100',1,3);vapor(540,520,140,500,t,clamp(p*4));
 wind(600,1040,900,t,'#29B6F6',clamp((p-.45)*4),3);scent(860,760,t,cool);
 const yp=cool>.5?pose('hips'):pose('think');you(860,FLR,.95,yp,{face:cool>.5?'proud':'think',t,turban:'#2E8B57'});
 chip('PAANI = BHAAP',W/2,330,clamp((lt-.3)/.2),'#fff','#1d1d1f',52);if(p>.25)chip('GARMI SAATH LE GAYI',W/2,460,clamp((p-.25)*d/.2),'#E65100','#fff',48);if(p>.6)chip('THANDI + KHUSHBOO!',W/2,590,clamp((p-.6)*d/.2),'#2E8B57','#fff',52);vignette(.3)};
SC[8]=(lt,d,t)=>{room(t,1);khasMat(540,555,380,FLR-560,1,t);flakes(t,clamp((lt-1.2)/.6));
 const wk=clamp(lt/1.2);const dp=lt<1.2?walkP(pose('stand'),lt*3):(lt<2?pose('shock'):pose('wave'));stick(lerp(1150,820,wk),FLR,1.1,dp,{turban:'#1565C0',face:lt<2?'shock':'big',flip:-1});
 you(260,FLR,1.05,pose('hips'),{face:'proud',t,turban:'#2E8B57'});chip('WAAH!',820,700,clamp((lt-1.4)/.2),'#FFD23F','#1d1d1f',60);if(lt>2.4)chip('GARMI MEIN SARDI!',W/2,330,clamp((lt-2.4)/.2),'#2E8B57','#fff',56);vignette(.25)};
SC[9]=(lt,d,t)=>{const sw=d*.62;if(lt<sw){grad(['#123F33','#1E5C4A']);const k=back(clamp(lt/.5));ainBook(k);khasMat(540,640,300*k,380*k,clamp((lt-2.5)/.5),t);
  if(lt>sw*.55)chip('HAWA THANDI + KHUSHBOODAAR',W/2,1330,clamp((lt-sw*.55)/.2),'#FFD23F','#1d1d1f',46)}
 else{grad(['#1E5C4A','#5FA884','#BFE3C8']);ground('#3C7A5E','#2B5B49');const k=clamp((lt-sw)/.5);cooler(640,FLR+40,k,t);wind(380,80,900,t,'#29B6F6',k,3);you(170,FLR,.8,pose('point'),{face:'big',t});
  chip('AAJ KA DESERT COOLER',W/2,330,clamp((lt-sw-.3)/.2),'#1d1d1f','#FFD23F',50);if(lt>sw+2.2)chip('ANDAR AAJ BHI KHAS!',W/2,460,clamp((lt-sw-2.2)/.2),'#2E8B57','#fff',50)}vignette(.3)};
SC[10]=SC_cta;
