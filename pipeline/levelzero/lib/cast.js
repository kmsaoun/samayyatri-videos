const O='#2a1610';
const SK='#c98b62',SKD='#a86a44';
function eyes(x1,x2,y,{type='open',look=0,glasses=false,r=9,brow='sad',shine=true}={}){
  let s='';
  if(glasses){s+=`<g stroke="${O}" stroke-width="5" fill="#fff"><rect x="${x1-25}" y="${y-18}" width="46" height="36" rx="10"/><rect x="${x2-21}" y="${y-18}" width="46" height="36" rx="10"/><line x1="${x1+21}" y1="${y-4}" x2="${x2-21}" y2="${y-4}"/></g>`}
  if(type=='open'){s+=`<circle cx="${x1+look}" cy="${y}" r="${r}" fill="${O}"/><circle cx="${x2+look}" cy="${y}" r="${r}" fill="${O}"/>`;if(shine)s+=`<circle cx="${x1+look+3}" cy="${y-3}" r="3" fill="#fff"/><circle cx="${x2+look+3}" cy="${y-3}" r="3" fill="#fff"/>`}
  if(type=='wide'){s+=`<circle cx="${x1+look}" cy="${y}" r="${r*0.6}" fill="${O}"/><circle cx="${x2+look}" cy="${y}" r="${r*0.6}" fill="${O}"/>`}
  if(type=='closed'){s+=`<path d="M${x1-12} ${y} Q${x1} ${y+8} ${x1+12} ${y} M${x2-12} ${y} Q${x2} ${y+8} ${x2+12} ${y}" stroke="${O}" stroke-width="5" fill="none" stroke-linecap="round"/>`}
  if(type=='laugh'){s+=`<path d="M${x1-12} ${y+4} Q${x1} ${y-8} ${x1+12} ${y+4} M${x2-12} ${y+4} Q${x2} ${y-8} ${x2+12} ${y+4}" stroke="${O}" stroke-width="6" fill="none" stroke-linecap="round"/>`}
  const by=y-(glasses?30:22);
  const B={sad:`M${x1-22} ${by+2} Q${x1-4} ${by+8} ${x1+14} ${by-4} M${x2-14} ${by-4} Q${x2+4} ${by+8} ${x2+22} ${by+2}`,
   angry:`M${x1-22} ${by-6} L${x1+14} ${by+6} M${x2-14} ${by+6} L${x2+22} ${by-6}`,
   up:`M${x1-20} ${by} Q${x1} ${by-14} ${x1+18} ${by-4} M${x2-18} ${by-4} Q${x2} ${by-14} ${x2+20} ${by}`,
   smug:`M${x1-20} ${by+2} L${x1+16} ${by+2} M${x2-18} ${by} Q${x2} ${by-18} ${x2+22} ${by-8}`,
   flat:`M${x1-20} ${by} L${x1+16} ${by} M${x2-16} ${by} L${x2+20} ${by}`};
  s+=`<path d="${B[brow]}" stroke="${O}" stroke-width="6" fill="none" stroke-linecap="round"/>`;
  return s;
}
function mouth(x,y,type){
  return {sad:`<path d="M${x-14} ${y+4} Q${x} ${y-6} ${x+14} ${y+4}" stroke="#5a2a1a" stroke-width="5" fill="none" stroke-linecap="round"/>`,
   flat:`<path d="M${x-12} ${y} L${x+12} ${y}" stroke="#5a2a1a" stroke-width="5" stroke-linecap="round"/>`,
   o:`<ellipse cx="${x}" cy="${y}" rx="11" ry="14" fill="#4a1414" stroke="${O}" stroke-width="3"/>`,
   smile:`<path d="M${x-16} ${y-2} Q${x} ${y+12} ${x+16} ${y-2}" stroke="#5a2a1a" stroke-width="5" fill="none" stroke-linecap="round"/>`,
   smirk:`<path d="M${x-14} ${y+2} Q${x+6} ${y+6} ${x+20} ${y-8}" stroke="#5a2a1a" stroke-width="5" fill="none" stroke-linecap="round"/>`,
   laugh:`<path d="M${x-22} ${y-6} Q${x} ${y-8} ${x+22} ${y-6} Q${x+16} ${y+24} ${x} ${y+24} Q${x-16} ${y+24} ${x-22} ${y-6}Z" fill="#5a1414" stroke="${O}" stroke-width="4"/><path d="M${x-16} ${y-4} L${x+16} ${y-4} L${x+12} ${y+3} L${x-12} ${y+3}Z" fill="#fff"/>`,
   talk:`<path d="M${x-14} ${y-4} Q${x} ${y-6} ${x+14} ${y-4} Q${x+10} ${y+12} ${x} ${y+12} Q${x-10} ${y+12} ${x-14} ${y-4}Z" fill="#5a1414" stroke="${O}" stroke-width="3"/>`}[type]||'';
}
/* ROHAN standing: feet y=1000, head center y=325 */
function rohan({expr='sad',mouthT='sad',look=0,blush=true,bag=true,armR=0,tint=0}={}){
  return `<g stroke="${O}" stroke-width="6" stroke-linejoin="round" stroke-linecap="round">
<path d="M-62 720 L-72 990 L-12 990 L-4 745 Z" fill="#2c3454"/><path d="M4 745 L12 990 L72 990 L62 720 Z" fill="#232a46"/>
<path d="M-80 988 h70 v18 h-78z" fill="#3a2a22"/><path d="M12 988 h70 l8 18 h-78z" fill="#3a2a22"/>
<path d="M-90 470 Q0 440 90 470 L78 740 L-78 740 Z" fill="#efece4"/>
<path d="M30 455 Q70 462 90 470 L78 740 L30 740 Z" fill="#d2ccbe" stroke="none"/><path d="M-90 470 Q0 440 90 470 L78 740 L-78 740 Z" fill="none"/>
<path d="M-9 466 L0 600 L9 466 Z" fill="#8a1c2a"/>
${bag?`<path d="M-70 470 L70 735" stroke-width="12"/><path d="M-70 470 L70 735" stroke-width="6" stroke="#6a4a32"/>`:''}
<path d="M-90 478 Q-118 590 -105 715" fill="none" stroke-width="40"/><path d="M-90 478 Q-118 590 -105 715" fill="none" stroke-width="28" stroke="#efece4"/>
<g transform="rotate(${armR} 90 478)"><path d="M90 478 Q118 590 105 715" fill="none" stroke-width="40"/><path d="M90 478 Q118 590 105 715" fill="none" stroke-width="28" stroke="#d2ccbe"/><circle cx="105" cy="728" r="20" fill="${SKD}"/></g>
<circle cx="-105" cy="728" r="20" fill="${SK}"/>
<rect x="-22" y="408" width="44" height="56" fill="#b87a52"/>
<ellipse cx="-84" cy="335" rx="14" ry="22" fill="${SK}"/><ellipse cx="84" cy="335" rx="14" ry="22" fill="${SKD}"/>
<ellipse cx="0" cy="325" rx="86" ry="96" fill="${SK}"/>
<path d="M30 250 Q90 290 82 360 Q70 410 25 420 Q70 350 30 250Z" fill="${SKD}" stroke="none"/><ellipse cx="0" cy="325" rx="86" ry="96" fill="none"/>
<ellipse cx="0" cy="325" rx="83" ry="93" fill="#8fe4ff" opacity="${tint}" stroke="none"/>
<path d="M-90 320 Q-100 215 0 220 Q105 215 92 320 Q80 280 60 278 L52 310 L40 272 L18 305 L5 268 L-15 302 L-30 268 L-48 305 L-60 278 Q-80 285 -90 320Z" fill="#1a1412"/>
</g>${eyes(-33,33,342,{glasses:true,brow:expr,look,type:expr=='shock'?'wide':'open'})}
<path d="M2 360 Q-2 374 8 376" stroke="#8a5434" stroke-width="3" fill="none"/>${mouth(0,395,mouthT)}
${blush?`<ellipse cx="52" cy="380" rx="11" ry="7" fill="#7a5a8a" opacity=".55"/>`:''}`;
}
/* ROHAN sitting on floor, pushed. ground y=1000 */
function rohanFloor(){
  return `<g stroke="${O}" stroke-width="6" stroke-linejoin="round" stroke-linecap="round">
<ellipse cx="0" cy="985" rx="190" ry="22" fill="#000" opacity=".2" stroke="none"/>
<path d="M-100 600 Q0 570 100 600 L105 900 L-105 900 Z" fill="#efece4"/><path d="M-9 596 L0 700 L9 596 Z" fill="#8a1c2a"/>
<rect x="-22" y="540" width="44" height="60" fill="#b87a52"/>
<ellipse cx="-84" cy="465" rx="14" ry="22" fill="${SK}"/><ellipse cx="84" cy="465" rx="14" ry="22" fill="${SKD}"/>
<ellipse cx="0" cy="455" rx="86" ry="96" fill="${SK}"/><path d="M30 380 Q90 420 82 490 Q70 540 25 550 Q70 480 30 380Z" fill="${SKD}" stroke="none"/><ellipse cx="0" cy="455" rx="86" ry="96" fill="none"/>
<path d="M-90 450 Q-100 345 0 350 Q105 345 92 450 Q80 410 60 408 L52 440 L40 402 L18 435 L5 398 L-15 432 L-30 398 L-48 435 L-60 408 Q-80 415 -90 450Z" fill="#1a1412"/>
<path d="M-110 905 L-95 720 Q-60 690 -20 720 L-25 985 L-120 985Z" fill="#2c3454"/>
<path d="M110 905 L95 720 Q60 690 20 720 L25 985 L120 985Z" fill="#232a46"/>
<path d="M-130 975 h100 v22 h-104z M30 975 h100 l4 22 h-104z" fill="#3a2a22"/>
<path d="M-100 620 Q-150 720 -40 770 L40 770" fill="none" stroke-width="40"/><path d="M-100 620 Q-150 720 -40 770 L40 770" fill="none" stroke-width="28" stroke="#efece4"/>
<path d="M100 620 Q150 720 40 780" fill="none" stroke-width="40"/><path d="M100 620 Q150 720 40 780" fill="none" stroke-width="28" stroke="#d2ccbe"/>
<circle cx="45" cy="770" r="20" fill="${SK}"/><circle cx="-40" cy="782" r="20" fill="${SKD}"/>
</g>${eyes(-33,33,472,{glasses:true,brow:'sad',look:-4})}${mouth(0,525,'sad')}<ellipse cx="52" cy="508" rx="11" ry="7" fill="#7a5a8a" opacity=".55"/>`;
}
/* ROHAN bust holding phone (bed). head center y=255 local, phone ~535 */
function rohanBust({mouthT='flat',expr='sad',tint=0,screen='#2a4a6a'}={}){
  return `<g stroke="${O}" stroke-width="6" stroke-linejoin="round" stroke-linecap="round">
<path d="M-150 600 Q-160 440 -100 405 Q0 375 100 405 Q160 440 150 600Z" fill="#efece4"/>
<path d="M-9 400 L0 500 L9 400Z" fill="#8a1c2a"/>
<path d="M-100 415 Q-150 480 -60 520" fill="none" stroke-width="44"/><path d="M-100 415 Q-150 480 -60 520" fill="none" stroke-width="32" stroke="#efece4"/>
<path d="M100 415 Q150 480 60 520" fill="none" stroke-width="44"/><path d="M100 415 Q150 480 60 520" fill="none" stroke-width="32" stroke="#d2ccbe"/>
<rect x="-42" y="470" width="84" height="130" rx="12" fill="#111" transform="rotate(-8 0 535)"/>
<rect x="-34" y="480" width="68" height="110" rx="8" fill="${screen}" stroke="none" transform="rotate(-8 0 535)"/>
<path d="M-20 500 L5 530 L-10 560 M5 530 L25 520" stroke="#ffffff" stroke-width="2" opacity=".6" transform="rotate(-8 0 535)"/>
<circle cx="-58" cy="525" r="22" fill="${SK}"/><circle cx="58" cy="525" r="22" fill="${SKD}"/>
<rect x="-22" y="330" width="44" height="60" fill="#b87a52"/>
<ellipse cx="-84" cy="265" rx="14" ry="22" fill="${SK}"/><ellipse cx="84" cy="265" rx="14" ry="22" fill="${SKD}"/>
<ellipse cx="0" cy="255" rx="86" ry="96" fill="${SK}"/>
<path d="M30 180 Q90 220 82 290 Q70 340 25 350 Q70 280 30 180Z" fill="${SKD}" stroke="none"/><ellipse cx="0" cy="255" rx="86" ry="96" fill="none"/>
<ellipse cx="0" cy="255" rx="83" ry="93" fill="#8fe4ff" opacity="${tint}" stroke="none"/>
<path d="M-90 250 Q-100 145 0 150 Q105 145 92 250 Q80 210 60 208 L52 240 L40 202 L18 235 L5 198 L-15 232 L-30 198 L-48 235 L-60 208 Q-80 215 -90 250Z" fill="#1a1412"/>
</g>${eyes(-33,33,272,{glasses:true,brow:expr,type:expr=='up'?'wide':'open',r:9})}
<path d="M2 290 Q-2 304 8 306" stroke="#8a5434" stroke-width="3" fill="none"/>${mouth(0,322,mouthT)}`;
}
/* VICKY: feet 1000, head center 300; holds bag with right arm raised (armA deg) */
function vicky({mouthT='smirk',armA=0,bag=true,eyesT='open',brow='smug',armL=0}={}){
  return `<g stroke="${O}" stroke-width="6" stroke-linejoin="round" stroke-linecap="round">
<path d="M-70 700 L-82 985 L-18 985 L-6 730 Z" fill="#1e1e26"/><path d="M6 730 L18 985 L82 985 L70 700 Z" fill="#16161c"/>
<path d="M-92 982 h78 v22 h-88z" fill="#f4f4f4"/><path d="M18 982 h78 l10 22 h-88z" fill="#e0e0e0"/>
<path d="M-105 440 Q0 405 105 440 L95 730 L-95 730 Z" fill="#7ab4e0"/>
<path d="M35 425 Q80 432 105 440 L95 730 L40 730Z" fill="#5a94c0" stroke="none"/><path d="M-105 440 Q0 405 105 440 L95 730 L-95 730 Z" fill="none"/>
<path d="M-30 425 L0 500 L30 425" fill="#c98b62"/><path d="M-30 425 L-45 470 L-10 465 Z M30 425 L45 470 L10 465Z" fill="#9ac8ec"/>
<path d="M-22 455 Q0 505 22 455" fill="none" stroke="#f2c230" stroke-width="7"/>
<g transform="rotate(${armL} -105 450)"><path d="M-105 450 Q-130 560 -112 690" fill="none" stroke-width="42"/><path d="M-105 450 Q-130 560 -112 690" fill="none" stroke-width="30" stroke="#7ab4e0"/><circle cx="-112" cy="705" r="22" fill="${SK}"/></g>
<g transform="rotate(${armA} 105 450)"><path d="M105 450 Q150 520 140 640" fill="none" stroke-width="42"/><path d="M105 450 Q150 520 140 640" fill="none" stroke-width="30" stroke="#5a94c0"/>
<circle cx="140" cy="655" r="22" fill="${SKD}"/></g>
<rect x="-24" y="370" width="48" height="60" fill="#b87a52"/>
<ellipse cx="-86" cy="305" rx="14" ry="22" fill="${SK}"/><ellipse cx="86" cy="305" rx="14" ry="22" fill="${SKD}"/>
<path d="M-86 290 Q-88 370 -44 405 Q0 425 44 405 Q88 370 86 290 Q84 205 0 200 Q-84 205 -86 290Z" fill="${SK}"/>
<path d="M35 225 Q90 265 84 325 Q72 390 30 412 Q70 330 35 225Z" fill="${SKD}" stroke="none"/><path d="M-86 290 Q-88 370 -44 405 Q0 425 44 405 Q88 370 86 290 Q84 205 0 200 Q-84 205 -86 290Z" fill="none"/>
<path d="M-90 285 Q-100 205 -55 185 Q-40 150 0 160 Q30 120 75 140 Q110 150 98 195 Q108 240 90 285 Q85 240 60 230 Q20 220 -20 232 Q-60 240 -90 285Z" fill="#241812"/>
<path d="M0 160 Q30 120 75 140" stroke="#6a4a3a" stroke-width="5" fill="none"/>
</g>${eyes(-32,32,305,{brow,type:eyesT})}<path d="M2 325 Q-2 340 8 342" stroke="#8a5434" stroke-width="3" fill="none"/>${mouth(0,370,mouthT)}`;
}
function bag(){return `<g stroke="${O}" stroke-width="6" stroke-linejoin="round"><rect x="-60" y="-70" width="120" height="140" rx="22" fill="#2f6f8a"/><rect x="-44" y="-20" width="88" height="56" rx="10" fill="#26586e"/><path d="M-30 -70 Q0 -110 30 -70" fill="none"/><path d="M-60 -30 L60 -30" stroke="#1e4a5c"/></g>`}
function gang({v=0,laugh=true,tired=0}={}){
  const shirt=v?'#4a8a5a':'#e0a040',sh2=v?'#36704a':'#c08830';const w=v?0:20;
  const hair=v?`<path d="M-84 280 Q-90 200 0 198 Q90 200 84 280 Q80 240 0 236 Q-80 240 -84 280Z" fill="#2a2020"/>`:
   `<path d="M-92 270 Q-95 180 0 182 Q95 180 92 270 L120 262 L118 248 L88 246 Q80 222 0 222 Q-80 222 -90 270Z" fill="#c8202a"/>`;
  return `<g stroke="${O}" stroke-width="6" stroke-linejoin="round" stroke-linecap="round">
<path d="M-62 720 L-70 990 L-10 990 L-4 745 Z" fill="#3a3a50"/><path d="M4 745 L10 990 L70 990 L62 720 Z" fill="#30304a"/>
<path d="M-80 988 h72 v18 h-80z" fill="#222"/><path d="M8 988 h72 l8 18 h-80z" fill="#222"/>
<path d="M${-100-w} 450 Q0 418 ${100+w} 450 L${90+w} 740 L${-90-w} 740 Z" fill="${shirt}"/>
<path d="M${40} 435 Q${80+w} 442 ${100+w} 450 L${90+w} 740 L40 740Z" fill="${sh2}" stroke="none"/><path d="M${-100-w} 450 Q0 418 ${100+w} 450 L${90+w} 740 L${-90-w} 740 Z" fill="none"/>
<path d="M${-100-w} 460 Q${-150-w} 520 ${-120-w} 600" fill="none" stroke-width="40"/><path d="M${-100-w} 460 Q${-150-w} 520 ${-120-w} 600" fill="none" stroke-width="28" stroke="${shirt}"/><circle cx="${-115-w}" cy="610" r="20" fill="${SK}"/>
<path d="M${100+w} 460 Q${150+w} 520 ${120+w} 600" fill="none" stroke-width="40"/><path d="M${100+w} 460 Q${150+w} 520 ${120+w} 600" fill="none" stroke-width="28" stroke="${sh2}"/><circle cx="${115+w}" cy="610" r="20" fill="${SKD}"/>
<rect x="-22" y="385" width="44" height="60" fill="#b87a52"/>
<ellipse cx="${-84-w/2}" cy="315" rx="14" ry="22" fill="${SK}"/><ellipse cx="${84+w/2}" cy="315" rx="14" ry="22" fill="${SKD}"/>
<ellipse cx="0" cy="305" rx="${86+w/2}" ry="${94+w/3}" fill="${v?'#b8805a':'#d49a70'}"/>
${hair}</g>${tired?eyes(-32,32,310,{type:'closed',brow:'sad'})+mouth(0,355,'o')+`<path d="M${70+w} 250 q10 22 0 30 q-10 -8 0 -30z" fill="#bfe6ff" stroke="${O}" stroke-width="3"/><path d="M${-80-w} 280 q9 20 0 27 q-9 -7 0 -27z" fill="#bfe6ff" stroke="${O}" stroke-width="3"/>`:eyes(-32,32,310,{type:laugh?'laugh':'open',brow:'up'})+mouth(0,355,laugh?'laugh':'smirk')}`;
}
/* PRINCIPAL: feet 1000, head center 270; legPhase -1..1, look (eyes), cup at chest */
function principal({leg=0,look=0,headTurn=0,steam=0}={}){
  const a=leg*16;
  return `<g stroke="${O}" stroke-width="6" stroke-linejoin="round" stroke-linecap="round">
<g transform="rotate(${-a} 0 700)"><path d="M-62 700 L-66 985 L-8 985 L0 720 Z" fill="#4e525c"/><path d="M-78 982 h70 v20 h-80z" fill="#1a1414"/></g>
<g transform="rotate(${a} 0 700)"><path d="M0 720 L8 985 L66 985 L62 700 Z" fill="#454852"/><path d="M8 982 h70 l8 20 h-80z" fill="#1a1414"/></g>
<path d="M-115 420 Q0 385 115 420 Q125 560 100 720 L-100 720 Q-125 560 -115 420Z" fill="#6a6e78"/>
<path d="M40 400 Q90 410 115 420 Q125 560 100 720 L40 720Z" fill="#585c66" stroke="none"/><path d="M-115 420 Q0 385 115 420 Q125 560 100 720 L-100 720 Q-125 560 -115 420Z" fill="none"/>
<path d="M-35 405 L0 520 L35 405Z" fill="#f4f1ea"/><path d="M-8 410 L0 520 L8 410Z" fill="#2e5a3e"/>
<path d="M-35 405 L-10 560 M35 405 L10 560" fill="none" stroke-width="5"/>
<path d="M-115 430 Q-140 540 -125 660" fill="none" stroke-width="42"/><path d="M-115 430 Q-140 540 -125 660" fill="none" stroke-width="30" stroke="#6a6e78"/><circle cx="-125" cy="675" r="21" fill="${SK}"/>
<path d="M115 430 Q140 520 60 560" fill="none" stroke-width="42"/><path d="M115 430 Q140 520 60 560" fill="none" stroke-width="30" stroke="#585c66"/>
<path d="M10 548 h90 l-12 14 h-66z" fill="#f4f4f4"/><path d="M28 500 h56 l-6 50 h-44z" fill="#fff"/><path d="M84 512 q20 2 14 22 q-4 10 -16 8" fill="none" stroke-width="5"/>
<circle cx="45" cy="555" r="18" fill="${SKD}"/>
<rect x="-24" y="345" width="48" height="58" fill="#b87a52"/>
<g transform="rotate(${headTurn} 0 330)">
<ellipse cx="-84" cy="280" rx="14" ry="22" fill="${SK}"/><ellipse cx="84" cy="280" rx="14" ry="22" fill="${SKD}"/>
<ellipse cx="0" cy="270" rx="84" ry="94" fill="${SK}"/><path d="M28 192 Q88 232 80 300 Q68 350 25 362 Q66 290 28 192Z" fill="${SKD}" stroke="none"/><ellipse cx="0" cy="270" rx="84" ry="94" fill="none"/>
<path d="M-86 270 Q-92 220 -70 200 Q-72 240 -60 262Z M86 270 Q92 220 70 200 Q72 240 60 262Z" fill="#9a9a9a"/>
<path d="M-40 330 Q-20 318 0 326 Q20 318 40 330 Q20 338 0 332 Q-20 338 -40 330Z" fill="#7a7a7a"/>
</g></g><g transform="rotate(${headTurn} 0 330)">${eyes(-30,30,272,{glasses:true,brow:'flat',look,r:7,shine:false})}<path d="M0 290 L-4 306 L6 308" stroke="#8a5434" stroke-width="3" fill="none"/><path d="M-12 350 L12 350" stroke="#5a2a1a" stroke-width="4"/></g>
<g fill="none" stroke="#fff" stroke-width="5" opacity=".7" stroke-linecap="round"><path d="M45 ${490-steam} q-12 -20 0 -40 q12 -20 0 -40"/><path d="M68 ${495-((steam+20)%60)} q-10 -16 0 -32"/></g>`;
}
/* MAA sleeping in chair: seat y~700, feet 1000 */
function maa({breath=0,key=0}={}){
  const b=1+breath*0.015;
  return `<g stroke="${O}" stroke-width="6" stroke-linejoin="round" stroke-linecap="round">
<rect x="-150" y="620" width="300" height="40" rx="8" fill="#8a5a3a"/><rect x="-140" y="660" width="20" height="340" fill="#6a4228"/><rect x="120" y="660" width="20" height="340" fill="#6a4228"/>
<rect x="-150" y="260" width="30" height="400" rx="8" fill="#7a4a2e"/>
<path d="M-125 640 L125 640 L150 985 L-150 985Z" fill="#8a2a3a"/><path d="M40 640 L125 640 L150 985 L60 985Z" fill="#6e1e2c" stroke="none"/><path d="M-125 640 L125 640 L150 985 L-150 985Z" fill="none"/>
<path d="M-140 975 h80 v20 h-84z M60 975 h80 l6 20 h-84z" fill="${SK}"/>
<g transform="translate(0 620) scale(1 ${b}) translate(0 -620)">
<path d="M-110 360 Q0 330 110 360 L130 650 L-130 650Z" fill="#4a7ab8"/>
<path d="M40 345 Q90 352 110 360 L130 650 L40 650Z" fill="#3a66a0" stroke="none"/><path d="M-110 360 Q0 330 110 360 L130 650 L-130 650Z" fill="none"/>
<path d="M-110 365 Q-30 460 120 600" fill="none" stroke="#c84a5a" stroke-width="34"/>
<path d="M-20 360 L-10 470" stroke="#2a2a2a" stroke-width="4"/><rect x="-28" y="470" width="36" height="46" rx="4" fill="#fff"/><rect x="-20" y="478" width="20" height="12" fill="#4a7ab8" stroke="none"/>
<path d="M-110 370 Q-150 470 -40 560" fill="none" stroke-width="40"/><path d="M-110 370 Q-150 470 -40 560" fill="none" stroke-width="28" stroke="#4a7ab8"/>
<path d="M110 370 Q150 470 40 560" fill="none" stroke-width="40"/><path d="M110 370 Q150 470 40 560" fill="none" stroke-width="28" stroke="#3a66a0"/>
<circle cx="-30" cy="565" r="20" fill="${SK}"/><circle cx="30" cy="565" r="20" fill="${SKD}"/>
${key>0?`<path d="M-44 356 Q-30 420 -6 440 Q14 410 24 352" fill="none" stroke="#c8b070" stroke-width="3"/><g transform="translate(-6 452)"><circle r="40" fill="#ffe9a0" opacity="${.35*key}" stroke="none" filter="url(#b12)"/><circle r="11" fill="#e0c050" stroke-width="4"/><rect x="-4" y="8" width="8" height="26" fill="#e0c050" stroke-width="3"/><rect x="2" y="24" width="8" height="5" fill="#e0c050" stroke-width="2"/></g>`:''}</g>
<g transform="rotate(-22 0 340)"><rect x="-20" y="290" width="40" height="55" fill="#b87a52"/>
<ellipse cx="0" cy="230" rx="76" ry="86" fill="${SK}"/><path d="M26 160 Q80 195 74 255 Q62 300 22 312 Q60 250 26 160Z" fill="${SKD}" stroke="none"/><ellipse cx="0" cy="230" rx="76" ry="86" fill="none"/>
<path d="M-80 230 Q-90 140 0 140 Q90 140 80 230 Q70 180 0 178 Q-70 180 -80 230Z" fill="#1a1214"/><circle cx="70" cy="170" r="34" fill="#1a1214"/>
<circle cx="0" cy="205" r="5" fill="#c8202a" stroke="none"/>
</g></g><g transform="rotate(-22 0 340)">${eyes(-28,28,240,{type:'closed',brow:'sad'})}<path d="M-10 285 Q0 280 10 285" stroke="#5a2a1a" stroke-width="4" fill="none"/></g>`;
}
/* PIHU: small. feet 1000, head center 640 */
function pihu({mouthT='o',armUp=0,brow='up',eyesT='open'}={}){
  return `<g stroke="${O}" stroke-width="6" stroke-linejoin="round" stroke-linecap="round">
<path d="M-30 900 L-34 990 L-6 990 L-4 900Z M6 900 L8 990 L36 990 L32 900Z" fill="${SK}"/>
<path d="M-44 986 h40 v16 h-46z M8 986 h40 l6 16 h-46z" fill="#c8202a"/>
<path d="M-60 760 Q0 740 60 760 L95 910 L-95 910Z" fill="#ffd040"/><path d="M20 750 Q50 755 60 760 L95 910 L30 910Z" fill="#e8b020" stroke="none"/><path d="M-60 760 Q0 740 60 760 L95 910 L-95 910Z" fill="none"/>
<path d="M-60 770 Q-90 820 -80 870" fill="none" stroke-width="30"/><path d="M-60 770 Q-90 820 -80 870" fill="none" stroke-width="20" stroke="#ffd040"/><circle cx="-80" cy="878" r="14" fill="${SK}"/>
<g transform="rotate(${-armUp} 60 770)"><path d="M60 770 Q95 820 85 870" fill="none" stroke-width="30"/><path d="M60 770 Q95 820 85 870" fill="none" stroke-width="20" stroke="#e8b020"/><circle cx="85" cy="878" r="14" fill="${SKD}"/></g>
<ellipse cx="-104" cy="600" rx="26" ry="40" fill="#1a1214" transform="rotate(20 -104 600)"/><ellipse cx="104" cy="600" rx="26" ry="40" fill="#1a1214" transform="rotate(-20 104 600)"/>
<circle cx="-84" cy="575" r="10" fill="#e0204a"/><circle cx="84" cy="575" r="10" fill="#e0204a"/>
<ellipse cx="0" cy="640" rx="92" ry="100" fill="${SK}"/><path d="M34 560 Q96 600 88 670 Q76 720 30 735 Q74 660 34 560Z" fill="${SKD}" stroke="none"/><ellipse cx="0" cy="640" rx="92" ry="100" fill="none"/>
<path d="M-94 640 Q-104 535 0 535 Q104 535 94 640 Q84 590 50 585 Q20 600 0 580 Q-20 600 -50 585 Q-84 590 -94 640Z" fill="#1a1214"/>
</g>${eyes(-34,34,655,{r:15,brow,type:eyesT})}<ellipse cx="-58" cy="690" rx="14" ry="8" fill="#ff7a8a" opacity=".55"/><ellipse cx="58" cy="690" rx="14" ry="8" fill="#ff7a8a" opacity=".55"/>${mouth(0,705,mouthT)}`;
}
/* PAPA photo portrait (bust) for frame */
function papaPhoto(){
  return `<g stroke="${O}" stroke-width="5" stroke-linejoin="round"><path d="M-110 300 Q-110 200 -60 180 Q0 165 60 180 Q110 200 110 300Z" fill="#e8e4da"/>
<rect x="-20" y="130" width="40" height="50" fill="#b87a52"/><ellipse cx="0" cy="70" rx="70" ry="80" fill="${SK}"/>
<path d="M-74 70 Q-80 -10 0 -12 Q80 -10 74 70 Q70 20 0 18 Q-70 20 -74 70Z" fill="#1a1412"/>
<path d="M-30 112 Q0 100 30 112 Q0 122 -30 112Z" fill="#1a1412"/></g>
${eyes(-26,26,72,{r:7,brow:'flat'})}<path d="M-14 128 Q0 138 14 128" stroke="#5a2a1a" stroke-width="4" fill="none"/>`;
}
/* ROHAN push-up, side view facing right (Part 2). ground y=0. up 0..1 (arms bent..straight), flat 0..1 (collapsed on floor),
   expr: brow (sad/angry/up/flat), mouthT, tint (app glow), sweat 0..1, bruise 0..1 */
function rohanPush({up=1,flat=0,expr='sad',mouthT='flat',tint=0,sweat=0,bruise=0}={}){
  const lr=(a,b,k)=>a+(b-a)*k;
  const h=lr(95+125*up,40,flat);
  const F=[-330,-22],S=[150,-h],H=[F[0]+0.42*(S[0]-F[0]),F[1]+0.42*(S[1]-F[1])-8*(1-flat)];
  const hand=[lr(S[0]+15,S[0]+130,flat),-8];
  const E=[lr(S[0]-75*(1-up),S[0]+60,flat),lr((S[1]+hand[1])/2-12*(1-up),-26,flat)];
  const C=[lr(S[0]+82,S[0]+92,flat),lr(S[1]-38,-80,flat)];
  const tilt=lr(8,-6,flat);
  const thick=(d,w,c)=>`<path d="${d}" fill="none" stroke="${O}" stroke-width="${w+12}"/><path d="${d}" fill="none" stroke="${c}" stroke-width="${w}"/>`;
  const by=-28, B={sad:`M14 ${by+2} Q34 ${by+8} 60 ${by-4}`,angry:`M14 ${by-8} L60 ${by+4}`,up:`M14 ${by} Q36 ${by-16} 62 ${by-6}`,flat:`M14 ${by} L60 ${by}`};
  let sw='';if(sweat>0)[[-40,-70],[-58,-30],[10,-92]].forEach(([x,y],i)=>{sw+=`<path d="M${x} ${y} q8 14 0 22 q-8 -8 0 -22z" fill="#bfe8ff" stroke="${O}" stroke-width="3" opacity="${sweat}"/>`});
  return `<g stroke-linejoin="round" stroke-linecap="round">
<ellipse cx="-60" cy="4" rx="${300}" ry="18" fill="#000" opacity=".25"/>
${thick(`M${F[0]} ${F[1]} L${H[0]} ${H[1]}`,46,'#2c3454')}
<ellipse cx="${F[0]-16}" cy="-12" rx="34" ry="17" fill="#3a2a22" stroke="${O}" stroke-width="6"/>
${thick(`M${H[0]} ${H[1]} L${S[0]} ${S[1]}`,84,'#efece4')}
<path d="M${H[0]+10} ${H[1]+26} L${S[0]-10} ${S[1]+30}" stroke="#d2ccbe" stroke-width="22" fill="none"/>
${thick(`M${S[0]+30} ${S[1]-10} L${C[0]-20} ${C[1]+40}`,36,'#b87a52')}
<g transform="translate(${C[0]} ${C[1]}) rotate(${tilt})" stroke="${O}" stroke-width="6">
<ellipse cx="0" cy="0" rx="72" ry="80" fill="${SK}"/>
<path d="M-40 -60 Q-80 -20 -70 30 Q-50 70 -10 78 Q-60 30 -40 -60Z" fill="${SKD}" stroke="none"/><ellipse cx="0" cy="0" rx="72" ry="80" fill="none"/>
<ellipse cx="0" cy="0" rx="69" ry="77" fill="#8fe4ff" opacity="${tint}" stroke="none"/>
<ellipse cx="-24" cy="6" rx="13" ry="20" fill="${SKD}"/>
<path d="M-74 14 Q-84 -78 6 -82 Q68 -78 70 -30 L48 -46 L34 -22 L16 -50 L0 -24 L-16 -48 L-30 -22 Q-52 -18 -56 10 Q-64 6 -74 14Z" fill="#1a1412"/>
<ellipse cx="22" cy="32" rx="18" ry="12" fill="#6a3a7a" opacity="${bruise*.75}" stroke="none"/>
<path d="M66 4 Q82 18 68 26" fill="${SK}" stroke-width="4"/>
<rect x="12" y="-22" width="48" height="36" rx="10" fill="#fff" stroke-width="5"/><line x1="12" y1="-6" x2="-18" y2="-4" stroke-width="5"/>
<circle cx="${expr=='up'?38:42}" cy="-3" r="${expr=='up'?6:8}" fill="${O}" stroke="none"/>
<path d="${B[expr]||B.sad}" stroke-width="6" fill="none"/>
</g><g transform="translate(${C[0]} ${C[1]}) rotate(${tilt})">${mouth(46,44,mouthT)}${sw}</g>
${thick(`M${S[0]} ${S[1]+6} L${E[0]} ${E[1]} L${hand[0]} ${hand[1]-10}`,30,SK)}
<circle cx="${hand[0]+4}" cy="${hand[1]-4}" r="20" fill="${SKD}" stroke="${O}" stroke-width="6"/>
</g>`;
}
/* PIHU asleep in bed, front view from above (Part 2). head center (0,-30) */
function pihuSleep({breath=0,smile=true}={}){
  const b=breath*4;
  return `<g stroke="${O}" stroke-width="6" stroke-linejoin="round" stroke-linecap="round">
<rect x="-330" y="-150" width="660" height="460" rx="36" fill="#4a3c78"/>
<ellipse cx="0" cy="-40" rx="200" ry="86" fill="#efe6ff"/><path d="M-160 -10 Q0 20 160 -10" fill="none" stroke="#c8bce6" stroke-width="5"/>
<ellipse cx="-108" cy="-50" rx="28" ry="44" fill="#1a1214" transform="rotate(60 -108 -50)"/><ellipse cx="108" cy="-50" rx="28" ry="44" fill="#1a1214" transform="rotate(-60 108 -50)"/>
<circle cx="-86" cy="-66" r="10" fill="#e0204a"/><circle cx="86" cy="-66" r="10" fill="#e0204a"/>
<ellipse cx="0" cy="-30" rx="88" ry="96" fill="${SK}"/><path d="M34 -110 Q92 -70 84 0 Q72 50 30 62 Q72 -10 34 -110Z" fill="${SKD}" stroke="none"/><ellipse cx="0" cy="-30" rx="88" ry="96" fill="none"/>
<path d="M-90 -30 Q-100 -132 0 -132 Q100 -132 90 -30 Q80 -80 48 -84 Q20 -70 0 -90 Q-20 -70 -48 -84 Q-80 -80 -90 -30Z" fill="#1a1214"/>
<path d="M-320 ${60-b} Q0 ${30-b} 320 ${60-b} L330 310 L-330 310Z" fill="#ffd040"/>
<path d="M60 ${45-b} Q200 ${40-b} 320 ${60-b} L330 310 L80 310Z" fill="#e8b020" stroke="none"/><path d="M-320 ${60-b} Q0 ${30-b} 320 ${60-b} L330 310 L-330 310Z" fill="none"/>
<g stroke="#e8902a" stroke-width="5">${[-220,-110,0,110,220].map(x=>`<line x1="${x}" y1="${110-b}" x2="${x+10}" y2="290"/>`).join('')}</g>
<circle cx="-60" cy="${62-b}" r="18" fill="${SK}"/>
</g>${eyes(-32,32,-12,{type:'closed',brow:'up'})}<ellipse cx="-56" cy="22" rx="14" ry="8" fill="#ff7a8a" opacity=".55"/><ellipse cx="56" cy="22" rx="14" ry="8" fill="#ff7a8a" opacity=".55"/>${mouth(0,30,smile?'smile':'flat')}`;
}
/* ANDHE BABA (Part 3+): feet 1000, head center 320. Stick in screen-right hand. glass 0..1 = dark glasses lowered
   (1 = blank white eyes fully visible), phone 0..1 = old phone glowing in chest pocket, armL deg (+ reaches to screen-left),
   mouthT, smile */
function baba({mouthT='flat',glass=0,phone=0,armL=0,brow='flat'}={}){
  const gy=330+44*glass;
  const ph=phone>0?`<ellipse cx="-52" cy="500" rx="${90+90*phone}" ry="${80+70*phone}" fill="url(#pglow)" opacity="${phone}" stroke="none"/><g stroke="#aef0ff" stroke-width="6" opacity="${.7*phone}">${[0,1,2,3,4,5].map(i=>{const a=i*Math.PI/3+.3;return `<line x1="${-52+50*Math.cos(a)}" y1="${480+50*Math.sin(a)}" x2="${-52+(60+90*phone)*Math.cos(a)}" y2="${480+(60+90*phone)*Math.sin(a)}"/>`}).join('')}</g>`:'';
  return `<g stroke="${O}" stroke-width="6" stroke-linejoin="round" stroke-linecap="round">
<path d="M-60 800 L-70 985 L-14 985 L-6 800 Z" fill="#e6e1d4"/><path d="M6 800 L14 985 L70 985 L60 800 Z" fill="#cfc8b6"/>
<path d="M-82 982 h70 v14 h-74z" fill="#6a3a22"/><path d="M14 982 h70 l6 14 h-74z" fill="#5a2e1a"/>
<path d="M-92 470 Q0 440 92 470 L105 830 L-105 830 Z" fill="#f2ecdc"/>
<path d="M30 455 Q72 462 92 470 L105 830 L40 830 Z" fill="#d6ceb8" stroke="none"/><path d="M-92 470 Q0 440 92 470 L105 830 L-105 830 Z" fill="none"/>
<path d="M-10 466 L0 560 L10 466" fill="none" stroke-width="4"/>
<rect x="-80" y="505" width="56" height="62" rx="6" fill="#e2dac6"/>
${ph}<rect x="-72" y="${488-14*phone}" width="40" height="40" rx="6" fill="#222" stroke-width="5"/><rect x="-66" y="${494-14*phone}" width="28" height="22" rx="3" fill="${phone>0?'#aef0ff':'#3a4a5a'}" stroke="none" opacity="${.5+.5*phone}"/>
<rect x="-80" y="520" width="56" height="48" rx="6" fill="#e2dac6"/>
<path d="M-96 468 Q-20 520 70 700 L104 690 Q40 540 -40 455 Z" fill="#8a5a3a"/><path d="M20 560 Q50 620 70 700 L104 690 Q80 610 40 545Z" fill="#6e4428" stroke="none"/>
<g transform="rotate(${armL} -92 478)"><path d="M-92 478 Q-120 590 -108 715" fill="none" stroke-width="40"/><path d="M-92 478 Q-120 590 -108 715" fill="none" stroke-width="28" stroke="#f2ecdc"/><circle cx="-108" cy="730" r="20" fill="${SK}"/></g>
<line x1="128" y1="640" x2="150" y2="1000" stroke-width="18"/><line x1="128" y1="640" x2="150" y2="1000" stroke-width="9" stroke="#8a5a2e"/>
<path d="M92 478 Q122 560 122 660" fill="none" stroke-width="40"/><path d="M92 478 Q122 560 122 660" fill="none" stroke-width="28" stroke="#d6ceb8"/><circle cx="126" cy="668" r="20" fill="${SKD}"/>
<rect x="-22" y="408" width="44" height="50" fill="#b87a52"/>
<ellipse cx="-84" cy="330" rx="14" ry="22" fill="${SK}"/><ellipse cx="84" cy="330" rx="14" ry="22" fill="${SKD}"/>
<ellipse cx="0" cy="320" rx="84" ry="94" fill="${SK}"/>
<path d="M30 245 Q90 285 82 355 Q70 405 25 415 Q70 345 30 245Z" fill="${SKD}" stroke="none"/><ellipse cx="0" cy="320" rx="84" ry="94" fill="none"/>
<path d="M-84 330 Q-96 250 -66 236 Q-60 280 -70 318Z M84 330 Q96 250 66 236 Q60 280 70 318Z" fill="#f0f0ea"/>
<ellipse cx="-22" cy="250" rx="18" ry="8" fill="#e8b48a" stroke="none" opacity=".7"/>
<path d="M-80 345 Q-84 440 -40 480 Q0 505 40 480 Q84 440 80 345 Q66 380 40 388 Q0 372 -40 388 Q-66 380 -80 345Z" fill="#f4f2ea"/>
<path d="M20 385 Q60 380 76 360 Q76 440 40 480 Q30 440 20 385Z" fill="#d8d4c8" stroke="none"/>
</g>
<path d="M-48 296 Q-30 284 -14 294 M14 294 Q30 284 48 296" stroke="#f4f2ea" stroke-width="9" fill="none" stroke-linecap="round"/>
<g stroke="${O}" stroke-width="3"><ellipse cx="-32" cy="328" rx="19" ry="14" fill="#f4f6f8"/><ellipse cx="32" cy="328" rx="19" ry="14" fill="#f4f6f8"/></g>
<ellipse cx="-32" cy="332" rx="8" ry="6" fill="#dfe6ec" opacity=".8"/><ellipse cx="32" cy="332" rx="8" ry="6" fill="#dfe6ec" opacity=".8"/>
<path d="M2 345 Q-4 362 8 366" stroke="#8a5434" stroke-width="3" fill="none"/>
<path d="M-34 384 Q-16 370 0 378 Q16 370 34 384 Q16 392 0 386 Q-16 392 -34 384Z" fill="#f4f2ea" stroke="${O}" stroke-width="3"/>
${mouth(0,404,mouthT)}
<g stroke="${O}" stroke-width="5"><line x1="-84" y1="${gy-6}" x2="-56" y2="${gy-2}"/><line x1="84" y1="${gy-6}" x2="56" y2="${gy-2}"/>
<circle cx="-32" cy="${gy}" r="27" fill="#141418"/><circle cx="32" cy="${gy}" r="27" fill="#141418"/><path d="M-6 ${gy-4} Q0 ${gy-10} 6 ${gy-4}" fill="none"/></g>
<path d="M-44 ${gy-12} Q-38 ${gy-18} -28 ${gy-16} M20 ${gy-12} Q26 ${gy-18} 36 ${gy-16}" stroke="#8aa0c0" stroke-width="5" fill="none" stroke-linecap="round" opacity=".8"/>`;
}

/* MEERA (Part 4+): class topper. feet y=1000, head center y=320. Long plait over her right shoulder (viewer's left),
   specs pushed up on her head, books hugged in left arm, phone in right hand (phone 0..1 = blue glow). */
function meera({mouthT='flat',look=0,brow='flat',phone=0,eyesT='open',books=true}={}){
  const ph=phone>0?`<ellipse cx="96" cy="600" rx="${80+90*phone}" ry="${80+90*phone}" fill="url(#pglow)" opacity="${phone}" stroke="none"/>`:'';
  return `<g stroke="${O}" stroke-width="6" stroke-linejoin="round" stroke-linecap="round">
<path d="M-48 800 L-54 985 L-12 985 L-8 800 Z" fill="#f4f2ec"/><path d="M8 800 L12 985 L54 985 L48 800 Z" fill="#dedad0"/>
<path d="M-66 978 h56 v20 h-62z" fill="#1a1414"/><path d="M12 978 h56 l6 20 h-62z" fill="#1a1414"/>
<path d="M-96 690 L96 690 L118 830 L-118 830 Z" fill="#26305a"/><path d="M40 690 L96 690 L118 830 L60 830Z" fill="#1c2448" stroke="none"/><path d="M-96 690 L96 690 L118 830 L-118 830 Z" fill="none"/>
<g stroke="#1c2448" stroke-width="4"><line x1="-50" y1="700" x2="-60" y2="826"/><line x1="0" y1="700" x2="0" y2="826"/><line x1="50" y1="700" x2="60" y2="826"/></g>
<path d="M-84 470 Q0 444 84 470 L94 700 L-94 700 Z" fill="#efece4"/>
<path d="M28 456 Q66 462 84 470 L94 700 L34 700 Z" fill="#d2ccbe" stroke="none"/><path d="M-84 470 Q0 444 84 470 L94 700 L-94 700 Z" fill="none"/>
<path d="M-8 466 L0 590 L8 466 Z" fill="#8a1c2a"/>
<path d="M-58 300 Q-104 420 -84 520 Q-72 600 -92 680" fill="none" stroke-width="44"/><path d="M-58 300 Q-104 420 -84 520 Q-72 600 -92 680" fill="none" stroke-width="32" stroke="#1a1412"/>
<g stroke="#3a2a24" stroke-width="4" fill="none">${[0,1,2,3,4,5,6].map(i=>{const y=420+i*38;return `<path d="M${-100+(i%2)*6} ${y} Q-84 ${y+14} ${-70-(i%2)*6} ${y+4}"/>`}).join('')}</g>
<circle cx="-92" cy="690" r="11" fill="#e8283c" stroke-width="4"/><path d="M-98 700 Q-96 730 -88 744 M-90 700 Q-84 722 -80 734" stroke="#1a1412" stroke-width="7" fill="none"/>
${books?`<g transform="rotate(-6 -40 600)"><rect x="-120" y="560" width="150" height="40" rx="5" fill="#3a7ae0"/><rect x="-112" y="600" width="140" height="36" rx="5" fill="#e0a030"/><rect x="-118" y="636" width="150" height="34" rx="5" fill="#4aa05a"/><line x1="-104" y1="572" x2="14" y2="572" stroke="#fff" stroke-width="3"/></g>`:''}
<path d="M-84 478 Q-112 560 -70 620 L0 630" fill="none" stroke-width="40"/><path d="M-84 478 Q-112 560 -70 620 L0 630" fill="none" stroke-width="28" stroke="#efece4"/><circle cx="4" cy="628" r="19" fill="${SK}"/>
${ph}<path d="M84 478 Q120 560 100 620" fill="none" stroke-width="40"/><path d="M84 478 Q120 560 100 620" fill="none" stroke-width="28" stroke="#d2ccbe"/>
<rect x="72" y="560" width="50" height="86" rx="8" fill="#111" stroke-width="5"/><rect x="78" y="567" width="38" height="70" rx="4" fill="${phone>0?'#aef0ff':'#2a3a5a'}" stroke="none" opacity="${.6+.4*phone}"/>
<circle cx="100" cy="628" r="19" fill="${SKD}"/>
<rect x="-20" y="404" width="40" height="56" fill="#b87a52"/>
<ellipse cx="-78" cy="330" rx="12" ry="20" fill="${SK}"/><ellipse cx="78" cy="330" rx="12" ry="20" fill="${SKD}"/>
<path d="M-80 310 Q-82 380 -40 412 Q0 430 40 412 Q82 380 80 310 Q78 230 0 226 Q-78 230 -80 310Z" fill="${SK}"/>
<path d="M32 246 Q86 284 78 340 Q68 395 30 416 Q66 340 32 246Z" fill="${SKD}" stroke="none"/><path d="M-80 310 Q-82 380 -40 412 Q0 430 40 412 Q82 380 80 310 Q78 230 0 226 Q-78 230 -80 310Z" fill="none"/>
<path d="M-86 318 Q-100 210 0 206 Q100 210 86 318 Q82 270 56 254 Q30 244 4 252 L0 232 L-4 252 Q-30 244 -56 254 Q-82 270 -86 318Z" fill="#1a1412"/>
<path d="M-60 300 Q-80 290 -86 318" fill="#1a1412"/>
<g stroke-width="5" fill="#cfe8ff" fill-opacity=".55"><rect x="-58" y="214" width="46" height="30" rx="9"/><rect x="12" y="214" width="46" height="30" rx="9"/><line x1="-12" y1="226" x2="12" y2="226"/></g>
</g>${eyes(-30,30,326,{brow,look,type:eyesT,r:10})}
<path d="M-44 312 l-8 -6 M-40 310 l-6 -9 M44 312 l8 -6 M40 310 l6 -9" stroke="${O}" stroke-width="4" stroke-linecap="round"/>
<path d="M2 346 Q-2 360 8 362" stroke="#8a5434" stroke-width="3" fill="none"/>${mouth(0,384,mouthT)}
<ellipse cx="-48" cy="366" rx="12" ry="7" fill="#e07a7a" opacity=".35"/><ellipse cx="48" cy="366" rx="12" ry="7" fill="#e07a7a" opacity=".35"/>`;
}
/* MAA standing (Part 6+): blue work uniform + maroon saree drape, hair bun, bindi. feet y=1000, head center y=300.
   armUp 0..1 = right hand raised (holding a belan / gesturing), look = pupils x, turn = head turned away (0..1) */
function maaStand({mouthT='flat',brow='sad',look=0,eyesT='open',armUp=0,turn=0,key=false,pale=0}={}){
  const ht=-14*turn;
  return `<g stroke="${O}" stroke-width="6" stroke-linejoin="round" stroke-linecap="round">
<path d="M-118 640 L118 640 L150 985 L-150 985Z" fill="#8a2a3a"/><path d="M40 640 L118 640 L150 985 L64 985Z" fill="#6e1e2c" stroke="none"/><path d="M-118 640 L118 640 L150 985 L-150 985Z" fill="none"/>
<g stroke="#5a1420" stroke-width="4"><path d="M-60 660 L-80 980 M0 660 L0 980 M60 660 L84 980" fill="none"/></g>
<path d="M-150 960 L150 960" stroke="#e0b040" stroke-width="10"/>
<path d="M-132 976 h70 v22 h-76z M62 976 h70 l6 22 h-76z" fill="${SK}"/>
<path d="M-108 420 Q0 392 108 420 L122 650 L-122 650Z" fill="#4a7ab8"/>
<path d="M40 404 Q86 412 108 420 L122 650 L40 650Z" fill="#3a66a0" stroke="none"/><path d="M-108 420 Q0 392 108 420 L122 650 L-122 650Z" fill="none"/>
<path d="M-104 424 Q-20 520 118 640" fill="none" stroke="#c84a5a" stroke-width="38"/><path d="M-104 424 Q-20 520 118 640" fill="none" stroke="#a83444" stroke-width="10" opacity=".6"/>
<path d="M-24 420 L-12 520" stroke="#2a2a2a" stroke-width="4"/><rect x="-32" y="520" width="38" height="48" rx="4" fill="#fff"/><rect x="-24" y="528" width="22" height="12" fill="#4a7ab8" stroke="none"/>
${key?`<path d="M-22 404 Q0 470 22 404" fill="none" stroke="#c8b070" stroke-width="3"/><g transform="translate(0 470)"><circle r="11" fill="#e0c050" stroke-width="4"/><rect x="-4" y="8" width="8" height="26" fill="#e0c050" stroke-width="3"/></g>`:''}
<path d="M-108 430 Q-132 540 -116 650" fill="none" stroke-width="40"/><path d="M-108 430 Q-132 540 -116 650" fill="none" stroke-width="28" stroke="#4a7ab8"/><circle cx="-116" cy="664" r="20" fill="${SK}"/>
<g transform="rotate(${-70*armUp} 108 430)"><path d="M108 430 Q136 540 118 650" fill="none" stroke-width="40"/><path d="M108 430 Q136 540 118 650" fill="none" stroke-width="28" stroke="#3a66a0"/><circle cx="118" cy="664" r="20" fill="${SKD}"/></g>
<rect x="-20" y="350" width="40" height="56" fill="#b87a52"/>
<g transform="rotate(${ht} 0 380)">
<circle cx="${50-110*turn}" cy="215" r="44" fill="#1a1214"/>
<ellipse cx="-78" cy="305" rx="13" ry="20" fill="${SK}"/><ellipse cx="78" cy="305" rx="13" ry="20" fill="${SKD}"/>
<ellipse cx="0" cy="300" rx="78" ry="88" fill="${SK}"/><path d="M26 228 Q82 264 76 326 Q64 372 22 384 Q60 320 26 228Z" fill="${SKD}" stroke="none"/><ellipse cx="0" cy="300" rx="78" ry="88" fill="none"/>
<path d="M-82 300 Q-92 206 0 206 Q92 206 82 300 Q72 248 0 246 Q-72 248 -82 300Z" fill="#1a1214"/>
<path d="M0 206 L0 246" stroke="#c8202a" stroke-width="5"/>
<circle cx="0" cy="268" r="6" fill="#c8202a" stroke="none"/>
<ellipse cx="-46" cy="346" rx="11" ry="6" fill="#7a5a8a" opacity=".4" stroke="none"/><ellipse cx="46" cy="346" rx="11" ry="6" fill="#7a5a8a" opacity=".4" stroke="none"/>
<ellipse cx="0" cy="318" rx="70" ry="66" fill="#eef2f6" opacity="${.55*pale}" stroke="none"/>
</g></g><g transform="rotate(${ht} 0 380)">${eyes(-28,28,308,{brow,look,type:eyesT,r:9})}<path d="M2 324 Q-2 338 8 340" stroke="#8a5434" stroke-width="3" fill="none"/>${mouth(0,360,mouthT)}</g>`;
}
/* VICKY lying in a hospital bed (Part 8+). bed local: mattress top y=0, bed spans x -460..460, legs to y=300. pale 0..1 */
function vickyBed({eyesT='closed',pale=1,mouthT='flat'}={}){
  const face=`<ellipse cx="0" cy="300" rx="84" ry="108" fill="#a8c0c4" opacity="${.38*pale}"/><path d="M-50 322 Q-32 334 -14 322 M14 322 Q32 334 50 322" stroke="#6a5a7a" stroke-width="5" fill="none" opacity="${.7*pale}"/>`;
  return `<g stroke="${O}" stroke-width="7" stroke-linejoin="round" stroke-linecap="round">
<path d="M-470 -240 Q-470 -270 -440 -270 L-430 -270 Q-405 -270 -405 -240 L-405 300 L-470 300Z" fill="#b8c4cc"/>
<path d="M-440 40 L-440 300 M430 40 L430 300" stroke="#8a96a0" stroke-width="14"/><circle cx="-440" cy="300" r="16" fill="#3a3a44"/><circle cx="430" cy="300" r="16" fill="#3a3a44"/>
<rect x="-450" y="20" width="900" height="36" rx="8" fill="#9aa8b4"/>
<rect x="-410" y="-40" width="860" height="70" rx="16" fill="#eef4f6"/>
<path d="M-400 -40 Q-390 -120 -300 -110 L-210 -100 Q-190 -60 -200 -30Z" fill="#fff"/></g>
<g transform="translate(-480 -70) scale(.6) rotate(-90)">${vicky({bag:false,eyesT,brow:'sad',mouthT})}${face}</g>
<g stroke="${O}" stroke-width="7" stroke-linejoin="round"><path d="M-215 -110 Q-160 -150 0 -140 Q250 -150 440 -100 Q470 -60 450 40 L-220 40 Q-240 -40 -215 -110Z" fill="#9fc8e0"/>
<path d="M-200 -100 Q-150 -128 0 -120 L-10 30 L-210 30Z" fill="#c4e0f0" stroke="none"/><path d="M-215 -110 Q-160 -150 0 -140 Q250 -150 440 -100 Q470 -60 450 40 L-220 40 Q-240 -40 -215 -110Z" fill="none"/>
<path d="M-205 -96 Q-120 -118 20 -112" fill="none" stroke="#fff" stroke-width="10"/></g>`;
}
/* ROHAN sitting (bench), holding phone: rohanBust + legs. seat at local y~640, feet at y~960 */
function rohanSit(o={}){
  return `<g stroke="${O}" stroke-width="6" stroke-linejoin="round" stroke-linecap="round">
<path d="M-150 560 L150 560 L160 690 L-160 690Z" fill="#2c3454"/><path d="M30 560 L150 560 L160 690 L40 690Z" fill="#232a46" stroke="none"/><path d="M-150 560 L150 560 L160 690 L-160 690Z" fill="none"/>
<path d="M-150 680 L-140 935 L-70 935 L-60 680Z" fill="#2c3454"/><path d="M60 680 L70 935 L140 935 L150 680Z" fill="#232a46"/>
<path d="M-160 930 h96 v26 h-104z M64 930 h96 l8 26 h-104z" fill="#3a2a22"/></g>${rohanBust(o)}`;
}
