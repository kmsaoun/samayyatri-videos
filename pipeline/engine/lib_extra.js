// ---------- props ----------
function crownObj(cx,cy,s,glint=0){x.save();x.translate(cx,cy);x.scale(s,s);x.fillStyle='#F5B700';x.strokeStyle='#a87800';x.lineWidth=5;x.lineJoin='round';
 x.beginPath();x.moveTo(-90,40);x.lineTo(-100,-50);x.lineTo(-50,-10);x.lineTo(0,-70);x.lineTo(50,-10);x.lineTo(100,-50);x.lineTo(90,40);x.closePath();x.fill();x.stroke();
 x.fillStyle='#E8A800';x.fillRect(-92,20,184,22);[[-50,'#E0245E'],[0,'#1E88E5'],[50,'#2E7D32']].forEach(([d,c])=>{x.fillStyle=c;x.beginPath();x.arc(d,31,9,0,7);x.fill()});
 if(glint>0){x.fillStyle=`rgba(255,255,255,${glint})`;x.beginPath();for(let i=0;i<8;i++){const a=i*Math.PI/4,r=i%2?6:30;x.lineTo(60+Math.cos(a)*r,-30+Math.sin(a)*r)}x.fill()}x.restore()}
function goldBar(cx,cy,s){x.save();x.translate(cx,cy);x.scale(s,s);x.fillStyle='#F5B700';x.strokeStyle='#a87800';x.lineWidth=5;x.beginPath();x.moveTo(-70,30);x.lineTo(-50,-20);x.lineTo(50,-20);x.lineTo(70,30);x.closePath();x.fill();x.stroke();x.fillStyle='rgba(255,255,255,.4)';x.fillRect(-40,-14,50,8);x.restore()}
function tank(cx,base,w,h,level,label){x.fillStyle='rgba(120,190,255,.55)';x.fillRect(cx-w/2,base-level,w,level);x.fillStyle='rgba(255,255,255,.5)';x.fillRect(cx-w/2,base-level,w,6);
 x.strokeStyle='#E6E9EF';x.lineWidth=10;x.beginPath();x.moveTo(cx-w/2,base-h);x.lineTo(cx-w/2,base);x.lineTo(cx+w/2,base);x.lineTo(cx+w/2,base-h);x.stroke();
 if(label){x.font='800 34px "Baloo 2"';x.fillStyle='#fff';x.textAlign='center';x.fillText(label,cx,base+50)}}
function sea(){x.fillStyle='#3E86C8';x.fillRect(0,820,W,FLR-820);x.fillStyle='rgba(255,255,255,.25)';for(let i=0;i<8;i++)x.fillRect(80+i*130,860+(i%3)*60,70,6)}

// ---------- common scenes (use these in every episode) ----------
// SC_intro: "Ye aap hain" with YOU waving + arrow. Line 0 of every episode.
function SC_intro(lt,d,t){grad(['#FFE6C2','#F8CFA0']);rays(540,700,.12,12,t*.05);ground('#E6BE8E','#C99B68');
 const k=back(clamp(lt/.45));const p=pose('wave');p.rH=[100+Math.sin(lt*10)*22,-395];you(540,FLR,1.35*k,p,{face:'big',t,blink:blinkAt(lt)});
 const a=clamp((lt-.3)/.3);if(a>0){x.save();x.globalAlpha=a;x.strokeStyle=CORAL;x.lineWidth=12;x.lineCap='round';x.beginPath();x.moveTo(250,620);x.quadraticCurveTo(240,760,360,820);x.stroke();x.beginPath();x.moveTo(360,820);x.lineTo(315,790);x.moveTo(360,820);x.lineTo(330,862);x.stroke();
 x.font='800 92px "Baloo 2"';x.fillStyle=CORAL;x.textAlign='center';x.fillText('YOU',250,590);x.restore()}vignette(.25)}
// SC_portal: watch tap then time portal counting 2026 -> CFG.year (negative = BCE). Uses CFG.tap and CFG.portal (seconds into scene).
function SC_portal(lt,d,t){const tap=CFG.tap,por=CFG.portal;
 if(lt<por){grad(['#F6E3C4','#EBC79A']);ground('#D9B78E','#B8906A');
  const p=lt<tap?mixP(pose('stand'),pose('watch'),ease(lt/tap*1.4)):mixP(pose('watch'),pose('tap'),clamp(Math.sin((lt-tap)*9)*.5+.5));
  const boost=lt>tap?clamp((lt-tap)/1.8):0;you(470,FLR+60,1.55,p,{face:lt<tap?'think':'big',t,boost,blink:blinkAt(lt,3)});
  if(boost>0){const g=x.createRadialGradient(650,1000,10,650,1000,boost*1600);g.addColorStop(0,`rgba(180,250,255,${.9*boost})`);g.addColorStop(1,'rgba(59,232,255,0)');x.fillStyle=g;x.fillRect(0,0,W,H)}vignette(.25)}
 else{const k=(lt-por)/(d-por);x.fillStyle='#0B0820';x.fillRect(0,0,W,H);x.save();x.translate(W/2,900);
  for(let i=0;i<26;i++){const rr=(i*70+lt*900)%1900;x.strokeStyle=i%2?`rgba(59,232,255,${.6*(1-rr/1900)})`:`rgba(170,110,255,${.6*(1-rr/1900)})`;x.lineWidth=14;x.beginPath();x.arc(0,0,rr,lt*3+i,lt*3+i+4.2);x.stroke()}
  x.rotate(lt*8);stick(0,170,.6,pose('shock'),{col:CORAL,face:'shock',you:true,t});x.restore();
  const yr=Math.round(lerp(2026,CFG.year,ease(k*1.15)));const txt=yr>0?(yr<2026&&k>.85?yr+' CE':String(yr)):(yr===0?'0':(-yr)+' BCE');x.font='800 170px "Baloo 2"';x.textAlign='center';x.lineWidth=14;x.strokeStyle='#000';x.strokeText(txt,W/2,420);x.fillStyle='#FFD23F';x.fillText(txt,W/2,420)}}
// SC_cta: question bubble + next-episode chip, YOU taps watch at the end. Last line of every episode.
function SC_cta(lt,d,t){grad(['#FFE6C2','#F8CFA0']);rays(540,500,.1,12,t*.05);ground('#E6BE8E','#C99B68');
 const p=lt<CFG.ctaAt?pose('think'):(lt<d-1.6?pose('point'):pose('tap'));you(480,FLR,1.3,p,{face:lt<CFG.ctaAt?'think':'big',t,boost:lt>d-1.6?clamp((lt-d+1.6)/1.2):0,blink:blinkAt(lt)});
 const k=clamp((lt-1.2)/.3);if(k>0){x.save();x.translate(540,420);x.scale(back(k),back(k));x.fillStyle='#fff';x.beginPath();x.roundRect(-440,-120,880,220,40);x.fill();x.beginPath();x.moveTo(-60,98);x.lineTo(0,170);x.lineTo(40,98);x.fill();
 x.fillStyle='#1d1d1f';let fs=64;x.font=`800 ${fs}px "Baloo 2"`;while(x.measureText(CFG.question).width>820){fs-=2;x.font=`800 ${fs}px "Baloo 2"`}x.textAlign='center';x.textBaseline='middle';x.fillText(CFG.question,0,-10);x.restore()}
 chip('AGLI YATRA: '+CFG.next,W/2,690,clamp((lt-CFG.ctaAt)/.2),'#1d1d1f','#FFD23F',50);vignette(.2)}
// introYou: YOU pops in with the "YOU" arrow over ANY background. Use it in SC[0] after drawing the mystery scene:
//   SC[0]=(lt,d,t)=>{ /* draw line-1's problem scene here */ introYou(lt,t); };
function introYou(lt,t,px=540,s=1.2){const k=back(clamp(lt/.4));const p=pose('shock');you(px,FLR,s*k,p,{face:'shock',t,blink:blinkAt(lt)});
 const a=clamp((lt-.2)/.3);if(a>0){x.save();x.globalAlpha=a;x.strokeStyle=CORAL;x.lineWidth=12;x.lineCap='round';const ax=px-290;x.beginPath();x.moveTo(ax,620);x.quadraticCurveTo(ax-10,760,ax+110,820);x.stroke();x.beginPath();x.moveTo(ax+110,820);x.lineTo(ax+65,790);x.moveTo(ax+110,820);x.lineTo(ax+80,862);x.stroke();
 x.font='800 92px "Baloo 2"';x.fillStyle=CORAL;x.textAlign='center';x.lineWidth=12;x.strokeStyle='#fff';x.strokeText('YOU',ax,590);x.fillText('YOU',ax,590);x.restore()}}
// SC_role(drawBg, youOpts): line 0 "Ye aap hain... ghadi dabaate hi aap ban jaate ho <ROLE>".
// 0–1.1 s: YOU on cream with the YOU arrow; tap + cyan flash; then the episode's world (drawBg) with YOU now in the role
// (youOpts = stick props for YOU, e.g. {hammer:1} or {turban:'#E8D9B0'}) and the chip CFG.role (e.g. "AAP = RAJA KE LOHAR · 400 CE").
function SC_role(drawBg,youOpts={}){return (lt,d,t)=>{const T1=CFG.roleAt||1.1;
 if(lt<T1){grad(['#FFE6C2','#F8CFA0']);ground('#E6BE8E','#C99B68');const p=lt<T1*.6?pose('wave'):pose('tap');if(lt<T1*.6)p.rH=[100+Math.sin(lt*10)*22,-395];
  you(540,FLR,1.35*back(clamp(lt/.35)),p,{face:'big',t,boost:lt>T1*.6?clamp((lt-T1*.6)/(T1*.4)):0});
  x.save();x.globalAlpha=clamp((lt-.15)/.25);x.strokeStyle=CORAL;x.lineWidth=12;x.lineCap='round';x.beginPath();x.moveTo(250,620);x.quadraticCurveTo(240,760,360,820);x.stroke();x.font='800 92px "Baloo 2"';x.fillStyle=CORAL;x.textAlign='center';x.fillText('YOU',250,590);x.restore()}
 else{drawBg(lt-T1,t);you(CFG.roleX||400,FLR,1.15,lt-T1<.6?pose('shock'):pose('hips'),Object.assign({face:lt-T1<.6?'shock':'proud',t},youOpts));
  chip(CFG.role||'',W/2,320,clamp((lt-T1-.2)/.2),'#1d1d1f','#FFD23F',50);
  const f=clamp(1-(lt-T1)/.35);if(f>0){x.fillStyle=`rgba(200,250,255,${f})`;x.fillRect(0,0,W,H)}}
 vignette(.25)}}
// countdown(lt,start,label): a 3-2-1 "SOCHO!" timer for the decision beat (draw it on top of the scene).
function countdown(lt,start,label='SOCHO...'){const k=lt-start;if(k<0||k>3.2)return;const n=3-Math.floor(k);if(n<1)return;
 x.save();x.translate(W/2,560);const s=1+.25*(1-(k%1));x.scale(s,s);x.fillStyle='rgba(29,29,31,.85)';x.beginPath();x.arc(0,0,110,0,7);x.fill();x.strokeStyle='#FFD23F';x.lineWidth=10;x.beginPath();x.arc(0,0,110,-Math.PI/2,-Math.PI/2+Math.PI*2*(1-(k%1)));x.stroke();
 x.fillStyle='#FFD23F';x.font='800 130px "Baloo 2"';x.textAlign='center';x.textBaseline='middle';x.fillText(String(n),0,8);x.restore();chip(label,W/2,730,1,'#fff','#1d1d1f',46)}
