const cl=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
const ez=x=>{x=cl(x);return x<.5?2*x*x:1-Math.pow(-2*x+2,2)/2};
const eo=x=>{x=cl(x);return 1-Math.pow(1-x,3)};
const seg=(t,a,b)=>cl((t-a)/(b-a));
const flap=(t)=>Math.floor(t*9)%2==0?'talk':'flat';
const DEFS=`<defs>
<filter id="b3"><feGaussianBlur stdDeviation="3"/></filter><filter id="b6"><feGaussianBlur stdDeviation="6"/></filter><filter id="b12"><feGaussianBlur stdDeviation="12"/></filter><filter id="b30"><feGaussianBlur stdDeviation="30"/></filter>
<linearGradient id="cw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6c98e"/><stop offset="1" stop-color="#e49a62"/></linearGradient>
<linearGradient id="shaft" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff4c8" stop-opacity=".75"/><stop offset="1" stop-color="#fff4c8" stop-opacity="0"/></linearGradient>
<linearGradient id="hw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3e3a62"/><stop offset="1" stop-color="#2a2646"/></linearGradient>
<radialGradient id="bulb" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ffd890" stop-opacity=".8"/><stop offset="1" stop-color="#ffd890" stop-opacity="0"/></radialGradient>
<linearGradient id="rw" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#26355e"/><stop offset="1" stop-color="#32204e"/></linearGradient>
<radialGradient id="pglow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#8fe4ff" stop-opacity=".95"/><stop offset=".5" stop-color="#3fa9ff" stop-opacity=".35"/><stop offset="1" stop-color="#3fa9ff" stop-opacity="0"/></radialGradient>
<radialGradient id="vig" cx=".5" cy=".5" r=".75"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".55"/></radialGradient>
<clipPath id="winC"><rect x="640" y="300" width="330" height="460"/></clipPath>
<clipPath id="hwinC"><rect x="80" y="380" width="260" height="360"/></clipPath>
</defs>`;
function rain(t,x0,w,y0,h,n=22,col='#9ab0e0'){let s='';for(let i=0;i<n;i++){const x=x0+((i*53)%w),y=y0+((t*1100+i*97)%h);s+=`<line x1="${x}" y1="${y}" x2="${x-6}" y2="${y+40}"/>`}return `<g stroke="${col}" stroke-width="3" opacity=".6">${s}</g>`}
function corridor(t,{kids=true}={}){
  let k='';
  if(kids){const P=[[150,0],[300,1],[780,0],[930,1]];P.forEach(([x,v],i)=>{const bob=Math.abs(Math.sin(t*7+i))*14;
   k+=`<g transform="translate(${x} ${560-bob}) scale(.62)" style="filter:brightness(.32) saturate(.6) blur(2px)" opacity=".8">${gang({v:i%2})}</g>`});}
  return `<rect width="1080" height="1920" fill="url(#cw)"/>
<g fill="#fff3d6" stroke="#8a4a2a" stroke-width="10"><rect x="60" y="180" width="300" height="380"/><rect x="720" y="180" width="300" height="380"/></g>
<g stroke="#8a4a2a" stroke-width="8"><line x1="210" y1="180" x2="210" y2="560"/><line x1="60" y1="370" x2="360" y2="370"/><line x1="870" y1="180" x2="870" y2="560"/><line x1="720" y1="370" x2="1020" y2="370"/></g>
<rect x="430" y="230" width="220" height="180" fill="#c88a5a" stroke="#6a3a22" stroke-width="8"/>
<g stroke="#6a3a22" stroke-width="3"><rect x="450" y="250" width="70" height="80" fill="#fff"/><rect x="535" y="255" width="90" height="60" fill="#ffe27a"/><rect x="470" y="340" width="110" height="55" fill="#bfe0ff"/></g>
<circle cx="485" cy="252" r="6" fill="#e03030"/><circle cx="580" cy="257" r="6" fill="#2a60e0"/>
<rect y="760" width="1080" height="620" fill="#c97a4a"/><rect y="760" width="1080" height="14" fill="#8a4a2a"/>
${k}
<polygon points="60,180 360,180 1080,1500 640,1500" fill="url(#shaft)" opacity=".55"/>
<rect y="1380" width="1080" height="540" fill="#9a5a3a"/>
<g stroke="#7a4228" stroke-width="4">${[0,1,2,3,4,5].map(i=>`<line x1="0" y1="${1380+i*i*16+i*30}" x2="1080" y2="${1380+i*i*16+i*30}"/>`).join('')}${[-4,-3,-2,-1,0,1,2,3,4].map(i=>`<line x1="${540+i*90}" y1="1380" x2="${540+i*300}" y2="1920"/>`).join('')}</g>
<rect y="1372" width="1080" height="12" fill="#6a3622"/>`;
}
function dustbin(){return `<g stroke="${O}" stroke-width="7" stroke-linejoin="round"><path d="M-95 0 L95 0 L80 260 L-80 260Z" fill="#3a8a4a"/><path d="M30 0 L95 0 L80 260 L40 260Z" fill="#2c7038" stroke="none"/><path d="M-95 0 L95 0 L80 260 L-80 260Z" fill="none"/>
<rect x="-110" y="-24" width="220" height="30" rx="8" fill="#4aa05a"/><g stroke="#2a5a30" stroke-width="5"><line x1="-50" y1="40" x2="-45" y2="220"/><line x1="0" y1="40" x2="0" y2="220"/><line x1="50" y1="40" x2="45" y2="220"/></g></g>`}
function books(){return `<g stroke="${O}" stroke-width="5"><rect x="-260" y="-20" width="110" height="34" rx="4" fill="#e04a4a" transform="rotate(-14 -205 0)"/><rect x="150" y="10" width="120" height="36" rx="4" fill="#3a7ae0" transform="rotate(18 210 28)"/><rect x="-200" y="60" width="90" height="70" rx="4" fill="#fff" transform="rotate(8 -155 95)"/><rect x="200" y="-60" width="100" height="30" rx="4" fill="#f0c030" transform="rotate(-30 250 -45)"/><path d="M-60 110 l80 -10 l6 40 l-80 10z" fill="#fff"/><line x1="-50" y1="120" x2="15" y2="112"/><line x1="-48" y1="132" x2="18" y2="124"/></g>`}
function home(t){
  const sw=Math.sin(t*1.5)*3;
  return `<rect width="1080" height="1920" fill="url(#hw)"/>
<rect x="80" y="380" width="260" height="360" fill="#141a36"/>${`<g clip-path="url(#hwinC)">${rain(t,80,260,330,460,12,'#6a7ab0')}</g>`}
<rect x="80" y="380" width="260" height="360" fill="none" stroke="${O}" stroke-width="12"/><line x1="210" y1="380" x2="210" y2="740" stroke="${O}" stroke-width="8"/>
<g transform="translate(700 330)"><rect x="-130" y="-30" width="260" height="330" fill="#8a5a3a" stroke="${O}" stroke-width="10"/><rect x="-110" y="-10" width="220" height="290" fill="#d8c8a8" stroke="none"/>
<g transform="translate(0 40) scale(.9)">${papaPhoto()}</g></g>
<g transform="translate(940 420)"><rect x="-60" y="0" width="120" height="150" fill="#fff" stroke="${O}" stroke-width="6"/><rect x="-60" y="0" width="120" height="34" fill="#e04a4a" stroke="${O}" stroke-width="6"/>
<g fill="#888">${[0,1,2,3].map(r=>[0,1,2,3].map(c=>`<rect x="${-48+c*26}" y="${46+r*24}" width="16" height="12"/>`).join('')).join('')}</g></g>
<rect y="1300" width="1080" height="620" fill="#3a2a3a"/><rect y="1292" width="1080" height="12" fill="#2a1a2a"/>
<g transform="rotate(${sw} 540 0)"><line x1="540" y1="0" x2="540" y2="180" stroke="#1a1a1a" stroke-width="5"/><circle cx="540" cy="200" r="26" fill="#fff2c0" stroke="${O}" stroke-width="5"/><circle cx="540" cy="200" r="420" fill="url(#bulb)"/></g>`;
}
function room(t){
  return `<rect width="1080" height="1920" fill="url(#rw)"/>
<rect x="640" y="300" width="330" height="460" fill="#141f48"/><circle cx="890" cy="390" r="52" fill="#fff6d0"/><circle cx="890" cy="390" r="110" fill="#fff6d0" opacity=".15" filter="url(#b30)"/>
<g clip-path="url(#winC)">${rain(t,640,330,240,560,20)}</g>
<rect x="640" y="300" width="330" height="460" fill="none" stroke="${O}" stroke-width="12"/><line x1="805" y1="300" x2="805" y2="760" stroke="${O}" stroke-width="8"/>
<rect x="90" y="360" width="230" height="300" fill="#e85a6a" stroke="${O}" stroke-width="8"/><circle cx="205" cy="510" r="60" fill="#ffd25a" stroke="${O}" stroke-width="7"/><path d="M130 600 L280 600" stroke="${O}" stroke-width="6"/>
<path d="M0 1450 L1080 1400 L1080 1920 L0 1920Z" fill="#2a1e44"/>
<rect x="580" y="1340" width="540" height="260" rx="22" fill="#5a3a8a" stroke="${O}" stroke-width="8"/><rect x="580" y="1310" width="540" height="64" rx="22" fill="#f0e8ff" stroke="${O}" stroke-width="8"/>`;
}
function panel(lines,{w=760,h=420,y=520,p=1,red=-1,t=0}={}){
  const s=0.7+0.3*eo(p);
  let tx='';lines.forEach((L,i)=>{const col=i==0?'#5fd0ff':(i==red?((Math.floor(t*4)%2)?'#ff5a5a':'#ffb0b0'):'#fff');tx+=`<text x="${-w/2+46}" y="${-h/2+90+i*78}" fill="${col}" font-size="${i==0?60:46}" font-weight="${i==0?'bold':'normal'}" font-family="Arial">${L}</text>`});
  return `<g transform="translate(540 ${y}) scale(${s})" opacity="${eo(p)}"><rect x="${-w/2}" y="${-h/2}" width="${w}" height="${h}" rx="28" fill="#0e2a4a" stroke="${O}" stroke-width="10"/><rect x="${-w/2+12}" y="${-h/2+12}" width="${w-24}" height="${h-24}" rx="20" fill="none" stroke="#5fd0ff" stroke-width="6"/><rect x="${-w/2}" y="${-h/2}" width="${w}" height="${h}" rx="28" fill="none" stroke="#5fd0ff" stroke-width="30" opacity=".25" filter="url(#b12)"/>${tx}</g>`;
}
function typed(str,p){return str.slice(0,Math.floor(str.length*cl(p)))}
function cam(inner,s,fx,fy,dx=0,dy=0){fx=Math.max(540/s,Math.min(1080-540/s,fx));fy=Math.max(960/s,Math.min(1920-960/s,fy));return `<g transform="translate(${540+dx} ${960+dy}) scale(${s}) translate(${-fx} ${-fy})">${inner}</g>`}
function ting(p){if(p<=0||p>=1)return '';const sc=0.6+0.7*eo(p*3);const op=1-seg(p,.7,1);return `<g transform="translate(540 760) scale(${sc}) rotate(-8)" opacity="${op}"><text text-anchor="middle" font-size="170" font-weight="900" font-family="Impact,Arial Black,Arial" fill="#000" stroke="#000" stroke-width="24">TING!</text><text text-anchor="middle" font-size="170" font-weight="900" font-family="Impact,Arial Black,Arial" fill="#4fd0ff">TING!</text></g>`}
/* CROSSING (Part 3+, Charbagh chauraha at dusk). Road recedes to a vanishing point (540,820); zebra band y 1380..1560.
   roadX(y) = half-width of the road at y. Characters on the zebra: feet ~1520, scale ~.62. Left footpath x<~180 at y 1520. */
const roadHW=y=>30+(y-820)*0.42;
function vehicle(kind,col){ // front view, ground y=0, width ~ 300
  if(kind=='auto')return `<g stroke="${O}" stroke-width="6" stroke-linejoin="round"><path d="M-110 -40 L-100 -220 Q0 -270 100 -220 L110 -40Z" fill="#2a8a4a"/><path d="M-80 -200 Q0 -235 80 -200 L86 -120 L-86 -120Z" fill="#9ad0ff"/><rect x="-120" y="-60" width="240" height="40" rx="10" fill="#f0c020"/><circle cx="0" cy="-90" r="16" fill="#fff6c0"/><rect x="-100" y="-24" width="40" height="30" rx="6" fill="#1a1a1a"/><rect x="60" y="-24" width="40" height="30" rx="6" fill="#1a1a1a"/></g>`;
  return `<g stroke="${O}" stroke-width="6" stroke-linejoin="round"><rect x="-140" y="-200" width="280" height="160" rx="24" fill="${col}"/><path d="M-110 -200 L-80 -280 L80 -280 L110 -200Z" fill="#9ad0ff"/><circle cx="-100" cy="-120" r="20" fill="#fff6c0"/><circle cx="100" cy="-120" r="20" fill="#fff6c0"/><rect x="-130" y="-40" width="50" height="40" rx="8" fill="#1a1a1a"/><rect x="80" y="-40" width="50" height="40" rx="8" fill="#1a1a1a"/></g>`;
}
function truckFront(lights=1){ // big Indian truck, front view, ground y=0, ~760 wide
  return `<g stroke="${O}" stroke-width="10" stroke-linejoin="round">
<rect x="-380" y="-1060" width="760" height="320" rx="20" fill="#e85a2a"/><rect x="-380" y="-1060" width="760" height="70" rx="20" fill="#2a6ad0"/>
<text x="0" y="-1008" text-anchor="middle" font-size="54" font-weight="900" font-family="Impact,Arial Black,Arial" fill="#fff" stroke="none">HORN OK PLEASE</text>
<g stroke="none">${[-300,-180,-60,60,180,300].map((x,i)=>`<circle cx="${x}" cy="-880" r="34" fill="${['#ffd84a','#2ac0a0','#ff6a9a'][i%3]}"/>`).join('')}</g>
<rect x="-360" y="-760" width="720" height="300" rx="18" fill="#f0a020"/><rect x="-320" y="-740" width="640" height="200" rx="14" fill="#7ab0d8"/><path d="M-320 -740 L-120 -740 L-320 -560Z" fill="#c8e4ff" stroke="none" opacity=".6"/>
<rect x="-360" y="-460" width="720" height="300" fill="#d0d0d8"/><g stroke-width="8">${[0,1,2,3,4].map(i=>`<line x1="-200" y1="${-430+i*55}" x2="200" y2="${-430+i*55}"/>`).join('')}</g>
<circle cx="-270" cy="-320" r="${60}" fill="#fff6c0"/><circle cx="270" cy="-320" r="60" fill="#fff6c0"/>
<rect x="-400" y="-170" width="800" height="70" rx="12" fill="#3a3a44"/>
<rect x="-360" y="-110" width="120" height="110" rx="16" fill="#151518"/><rect x="240" y="-110" width="120" height="110" rx="16" fill="#151518"/></g>
<circle cx="-270" cy="-320" r="${200*lights}" fill="#fff6c0" opacity="${.45*lights}" filter="url(#b30)"/><circle cx="270" cy="-320" r="${200*lights}" fill="#fff6c0" opacity="${.45*lights}" filter="url(#b30)"/>`;
}
function walker(x,y,s,c,ph){ // simple passer-by silhouette, feet at y
  const b=Math.sin(ph)*8;
  return `<g transform="translate(${x} ${y-Math.abs(b)}) scale(${s})" stroke="${O}" stroke-width="6"><path d="M-30 -10 L-36 -260 L36 -260 L30 -10Z" fill="#2a2638"/><path d="M-70 -270 Q0 -300 70 -270 L60 -560 Q0 -590 -60 -560Z" fill="${c}"/><circle cx="0" cy="-650" r="68" fill="#a86a44"/><path d="M-68 -660 Q-60 -730 0 -728 Q60 -730 68 -660 Q40 -690 0 -690 Q-40 -690 -68 -660Z" fill="#1a1412"/></g>`;
}
function crossing(t,{traffic=1,crowd=0}={}){
  let s=`<linearGradient id="skyX" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a3a7a"/><stop offset=".6" stop-color="#e8785a"/><stop offset="1" stop-color="#ffc07a"/></linearGradient>
<rect width="1080" height="900" fill="url(#skyX)"/><circle cx="540" cy="800" r="150" fill="#ffe0a0" opacity=".9"/><circle cx="540" cy="800" r="420" fill="#ffd090" opacity=".25" filter="url(#b30)"/>`;
  // Charbagh-style domes far away
  s+=`<g fill="#b8586a" stroke="${O}" stroke-width="5" opacity=".85"><rect x="380" y="700" width="320" height="120"/><path d="M420 700 Q450 640 480 700Z M600 700 Q630 640 660 700Z M500 700 Q540 610 580 700Z"/><rect x="530" y="590" width="20" height="30"/></g>`;
  // buildings both sides (perspective)
  const bl=[[0,420,'#5a4a6a'],[150,520,'#6a4a5a'],[260,640,'#4e4466']],br=[[1080,420,'#5a4a6a'],[930,520,'#6a4a5a'],[820,640,'#4e4466']];
  bl.forEach(([x,y,c],i)=>{s+=`<path d="M${x} ${y} L${x+140-i*20} ${y+80} L${x+140-i*20} 1000 L${x} 1000Z" fill="${c}" stroke="${O}" stroke-width="6"/>`;
    for(let r=0;r<4;r++)s+=`<rect x="${x+20}" y="${y+120+r*80}" width="${36-i*6}" height="40" fill="${(r+i)%3?'#ffd890':'#3a3050'}" stroke="${O}" stroke-width="3"/>`});
  br.forEach(([x,y,c],i)=>{s+=`<path d="M${x} ${y} L${x-140+i*20} ${y+80} L${x-140+i*20} 1000 L${x} 1000Z" fill="${c}" stroke="${O}" stroke-width="6"/>`;
    for(let r=0;r<4;r++)s+=`<rect x="${x-56+i*6}" y="${y+120+r*80}" width="${36-i*6}" height="40" fill="${(r+i)%2?'#ffd890':'#3a3050'}" stroke="${O}" stroke-width="3"/>`});
  s+=`<g font-family="Impact,Arial Black,Arial" font-weight="900" stroke="${O}" stroke-width="5"><rect x="10" y="600" width="170" height="70" fill="#e8283c"/><rect x="900" y="600" width="170" height="70" fill="#2a8a4a"/><rect x="170" y="700" width="120" height="50" fill="#f0c020"/></g>
<g font-family="Impact,Arial Black,Arial" font-size="44" fill="#fff" text-anchor="middle"><text x="95" y="652">CHAI</text><text x="985" y="652">MEDICAL</text><text x="230" y="738" font-size="32" fill="#2a1610">PAAN</text></g>`;
  // footpaths + road
  s+=`<rect y="820" width="1080" height="1100" fill="#8a7a7a"/><path d="M540 820 L${540-roadHW(1920)} 1920 L${540+roadHW(1920)} 1920Z" fill="#4a4658" stroke="${O}" stroke-width="8"/>`;
  s+=`<path d="M540 820 L${540-roadHW(1920)} 1920 L${540-roadHW(1920)-40} 1920Z M540 820 L${540+roadHW(1920)} 1920 L${540+roadHW(1920)+40} 1920Z" fill="#d8d0c0"/>`;
  for(let i=0;i<7;i++){const y0=840+i*i*22+i*30,y1=y0+12+i*10;s+=`<path d="M${538} ${y0} L${542} ${y0} L${543+i} ${y1} L${537-i} ${y1}Z" fill="#f0e8c0" opacity=".8"/>`}
  // zebra
  const zy0=1380,zy1=1560;for(let k=-7;k<=7;k++){const a=k/7.6;const x0=540+a*roadHW(zy0),x1=540+a*roadHW(zy1),w0=22,w1=30;
    s+=`<path d="M${x0-w0} ${zy0} L${x0+w0} ${zy0} L${x1+w1} ${zy1} L${x1-w1} ${zy1}Z" fill="#f4f0e4" opacity=".92"/>`}
  // street lamps
  [[300,1000,.5],[780,1000,.5],[110,1500,.95],[970,1500,.95]].forEach(([x,y,sc])=>{s+=`<g transform="translate(${x} ${y}) scale(${sc})"><rect x="-8" y="-640" width="16" height="640" fill="#2a2a34" stroke="${O}" stroke-width="4"/><circle cx="0" cy="-650" r="22" fill="#ffe6a0"/><circle cx="0" cy="-650" r="110" fill="#ffd890" opacity=".3" filter="url(#b30)"/></g>`});
  // traffic: vehicles coming toward camera along lanes, looping
  if(traffic){[[0,.3,'#d04a4a','car'],[.37,-.35,'#f0c020','auto'],[.71,.45,'#4a7ad0','car']].forEach(([o,lane,c,k])=>{
    const q=((t*0.22+o)%1);const y=830+Math.pow(q,2.2)*800;const sc=0.06+Math.pow(q,2.2)*0.75;const x=540+lane*roadHW(y);
    if(y<1360)s+=`<g transform="translate(${x} ${y}) scale(${sc})" opacity="${Math.min(1,q*3)}">${vehicle(k,c)}</g>`;})}
  // pedestrians on footpaths (behind characters)
  for(let i=0;i<5;i++){const q=((t*0.05+i*0.21)%1);const x=i%2?1080-q*260+80:q*260-80;const y=1180+(i%3)*30;s+=walker(x,y,.36,['#7a4a8a','#3a6a8a','#8a6a3a','#5a7a4a','#8a3a4a'][i],t*7+i)}
  s+=`<polygon points="540,760 640,760 1080,1500 860,1920" fill="url(#shaft)" opacity=".22"/>`;
  return s;
}

/* CLASSROOM (Part 4+): blackboard, windows with light shafts on the left, fan. Floor from y 1250.
   Benches: bench(x,yTop,sc) draws a desk whose top edge is at yTop; draw a character first, then the bench to hide legs. */
function classroom(t,{fan=1}={}){
  const a=t*fan*400;
  return `<rect width="1080" height="1920" fill="#d8c79a"/><rect y="0" width="1080" height="120" fill="#c4b282"/>
<rect x="250" y="250" width="700" height="380" rx="10" fill="#2e4a3a" stroke="#6a3a22" stroke-width="14"/>
<g stroke="#e8f0e0" stroke-width="5" fill="none" opacity=".7"><path d="M320 340 h160 M320 400 h240 M320 460 h120"/><path d="M640 330 q40 60 80 0 q40 -60 80 0"/><text x="620" y="520" fill="#e8f0e0" stroke="none" font-size="50" font-family="Arial">5 + 7 = 12</text></g>
<rect x="250" y="630" width="700" height="18" fill="#6a3a22"/>
<g fill="#fff6d8" stroke="#8a4a2a" stroke-width="10"><rect x="20" y="180" width="180" height="520"/></g>
<g stroke="#8a4a2a" stroke-width="7"><line x1="110" y1="180" x2="110" y2="700"/><line x1="20" y1="440" x2="200" y2="440"/></g>
<rect y="1060" width="1080" height="20" fill="#9a8458"/>
<rect y="1250" width="1080" height="670" fill="#8a6a4a"/><rect y="1240" width="1080" height="14" fill="#6a4a30"/>
<g stroke="#7a5a3a" stroke-width="4">${[0,1,2,3,4].map(i=>`<line x1="0" y1="${1250+i*i*22+i*40}" x2="1080" y2="${1250+i*i*22+i*40}"/>`).join('')}</g>
<polygon points="20,180 200,180 1080,1500 700,1700" fill="url(#shaft)" opacity=".45"/>
<g transform="translate(700 70)"><line x1="0" y1="-70" x2="0" y2="0" stroke="${O}" stroke-width="8"/><g transform="scale(1 .25) rotate(${a})"><g fill="#7a6a5a" stroke="${O}" stroke-width="5">${[0,120,240].map(r=>`<rect x="-20" y="0" width="40" height="300" rx="14" transform="rotate(${r})"/>`).join('')}</g></g><circle r="26" fill="#5a4a3a" stroke="${O}" stroke-width="5"/></g>`;
}
function bench(x,y,sc=1,col='#8a5a32'){return `<g transform="translate(${x} ${y}) scale(${sc})" stroke="${O}" stroke-width="7" stroke-linejoin="round"><rect x="-230" y="0" width="460" height="40" rx="6" fill="#a8743e"/><rect x="-215" y="40" width="430" height="260" fill="${col}"/><rect x="60" y="40" width="155" height="260" fill="#6e4424" stroke="none"/><rect x="-215" y="40" width="430" height="260" fill="none"/><line x1="-215" y1="120" x2="215" y2="120" stroke-width="5"/></g>`}
/* LIBRARY (Part 5+): school library, tall shelves left/right, big window centre with light shaft, reading table.
   floor line y=1250. readTable(x,topY,w) draws a table whose top is at topY (put it AFTER seated characters). */
function library(t){
  const pal=['#b84a3a','#3a6ab0','#d8a030','#4a8a5a','#7a4a8a','#c86a3a','#2a7a8a','#e0c890'];
  const shelf=(x0,w)=>{let s=`<rect x="${x0}" y="150" width="${w}" height="1100" fill="#5a3420" stroke="${O}" stroke-width="10"/>`;
    for(let r=0;r<6;r++){const y=170+r*175;let x=x0+16;let i=0;
      while(x<x0+w-30){const bw=24+((i*37+r*13+x0)%22),bh=100+((i*29+r*7)%46);const tilt=(i*7+r)%11==0;
        s+=`<rect x="${x}" y="${y+150-bh}" width="${bw}" height="${bh}" fill="${pal[(i*3+r*5+x0)%pal.length]}" stroke="${O}" stroke-width="4"${tilt?` transform="rotate(-8 ${x} ${y+150})"`:''}/>`;x+=bw+(tilt?14:3);i++}
      s+=`<rect x="${x0}" y="${y+150}" width="${w}" height="16" fill="#3e2214" stroke="${O}" stroke-width="5"/>`}
    return s};
  const motes=[0,1,2,3,4,5,6,7,8].map(i=>{const x=420+((i*97+t*14)%330),y=400+((i*173+t*22)%800);return `<circle cx="${x+(y-400)*0.3}" cy="${y}" r="${3+i%3}" fill="#fff6d0" opacity=".55"/>`}).join('');
  return `<rect width="1080" height="1920" fill="#b98a5a"/><rect width="1080" height="130" fill="#9a6a44"/>
<rect x="390" y="230" width="300" height="520" fill="#fff3d6" stroke="#6a3a22" stroke-width="12"/>
<rect x="400" y="240" width="280" height="250" fill="#bfe4ff"/><path d="M400 430 Q470 380 540 420 Q610 370 680 410 L680 490 L400 490Z" fill="#8ac07a"/>
<g stroke="#6a3a22" stroke-width="8"><line x1="540" y1="230" x2="540" y2="750"/><line x1="390" y1="490" x2="690" y2="490"/></g>
<g transform="translate(540 175)"><rect x="-175" y="-38" width="350" height="70" rx="10" fill="#2e4a3a" stroke="#6a3a22" stroke-width="7"/><text y="14" text-anchor="middle" font-size="38" font-weight="bold" font-family="Arial" fill="#f0e8c8">LIBRARY · CHUP RAHEIN</text></g>
${shelf(-20,370)}${shelf(730,370)}
<rect y="1250" width="1080" height="670" fill="#7a4a2e"/><rect y="1240" width="1080" height="14" fill="#5a321e"/>
<g stroke="#643c24" stroke-width="4">${[0,1,2,3,4].map(i=>`<line x1="0" y1="${1250+i*i*22+i*40}" x2="1080" y2="${1250+i*i*22+i*40}"/>`).join('')}</g>
<polygon points="390,230 690,230 1080,1600 260,1700" fill="url(#shaft)" opacity=".5"/>${motes}`;
}
function readTable(x,topY,w=620){return `<g stroke="${O}" stroke-width="8" stroke-linejoin="round"><rect x="${x-w/2}" y="${topY}" width="${w}" height="44" rx="8" fill="#a8743e"/><rect x="${x-w/2+20}" y="${topY+44}" width="${w-40}" height="300" fill="#7a4a26"/><rect x="${x+w/2-140}" y="${topY+44}" width="120" height="300" fill="#5e381c" stroke="none"/><rect x="${x-w/2+20}" y="${topY+44}" width="${w-40}" height="300" fill="none"/>
<g transform="translate(${x-w/2+90} ${topY+4}) rotate(-6)"><rect x="-60" y="-26" width="120" height="26" rx="4" fill="#3a6ab0"/><rect x="-54" y="-48" width="110" height="22" rx="4" fill="#d8a030"/></g></g>`}
/* STEEL TRUNK (Part 6+): ground y=0, ~440 wide. open 0..1 lifts the lid, showing saris + a white cloth bundle (bundle 0..1 visible) */
function trunk({open=0,bundle=1,lock=1}={}){
  const lh=230*open;
  let o=`<g stroke="${O}" stroke-width="7" stroke-linejoin="round">`;
  if(open>0)o+=`<path d="M-190 -250 L190 -250 L205 ${-250-lh} L-205 ${-250-lh}Z" fill="#5a6474"/><path d="M-170 -258 L170 -258 L182 ${-250-lh+16} L-182 ${-250-lh+16}Z" fill="#46505e" stroke-width="4"/>`;
  o+=`<path d="M-220 -200 L220 -200 L190 -250 L-190 -250Z" fill="${open>0?'#1a1420':'#9aa6b8'}"/>`;
  if(open>0){o+=`<g opacity="${cl(open*2)}"><path d="M-196 -212 Q-100 -236 0 -214 Q100 -236 196 -212 L186 -230 L-186 -230Z" fill="#8a2a3a" stroke-width="4"/><path d="M-170 -226 Q-60 -246 60 -228 L40 -240 L-150 -240Z" fill="#e0b040" stroke-width="4"/>`+
    (bundle>0?`<g opacity="${bundle}"><ellipse cx="70" cy="-232" rx="78" ry="20" fill="#f2efe6" stroke-width="5"/><path d="M30 -238 Q70 -226 110 -238" fill="none" stroke-width="3"/></g>`:'')+`</g>`;}
  o+=`<rect x="-220" y="-200" width="440" height="200" rx="10" fill="#8a96a8"/><rect x="60" y="-200" width="160" height="200" fill="#76829a" stroke="none"/><rect x="-220" y="-200" width="440" height="200" rx="10" fill="none"/>
<path d="M-220 -150 L220 -150 M-220 -50 L220 -50" stroke-width="5"/>${[-190,-60,60,190].map(x=>`<circle cx="${x}" cy="-175" r="6" fill="#c8d0dc" stroke-width="3"/><circle cx="${x}" cy="-25" r="6" fill="#c8d0dc" stroke-width="3"/>`).join('')}
<rect x="-30" y="-215" width="60" height="70" rx="6" fill="#c8a040"/>${lock?`<path d="M-18 -215 Q-18 -250 0 -250 Q18 -250 18 -215" fill="none" stroke-width="7"/><path d="M-18 -215 Q-18 -250 0 -250 Q18 -250 18 -215" fill="none" stroke="#c8a040" stroke-width="3"/>`:''}<circle cx="0" cy="-185" r="7" fill="${O}"/></g>`;
  return o;
}
/* KITCHEN COUNTER with gas stove + tawa (for home()): local origin = counter top-left, ~520 wide. burn 0..1 darkens roti + smoke */
function stove(t,{burn=0,smoke=0}={}){
  let sm='';if(smoke>0)for(let i=0;i<4;i++){const ph=(t*0.6+i*0.25)%1;sm+=`<path d="M${330+i*18} ${-40-ph*260} q-20 -30 0 -60 q20 -30 0 -60" fill="none" stroke="#bfb8c8" stroke-width="${14-ph*8}" opacity="${smoke*(1-ph)*.7}" stroke-linecap="round"/>`}
  return `<g stroke="${O}" stroke-width="7" stroke-linejoin="round"><rect x="0" y="0" width="560" height="40" fill="#b8b0a0"/><rect x="10" y="40" width="540" height="360" fill="#7a5a3e"/><rect x="380" y="40" width="170" height="360" fill="#634830" stroke="none"/><rect x="10" y="40" width="540" height="360" fill="none"/>
<rect x="190" y="70" width="150" height="150" rx="8" fill="#5e432c" stroke-width="5"/><rect x="40" y="70" width="120" height="150" rx="8" fill="#5e432c" stroke-width="5"/>
<rect x="230" y="-34" width="230" height="34" rx="6" fill="#2a2a2e"/><circle cx="290" cy="-8" r="8" fill="#555"/><circle cx="410" cy="-8" r="8" fill="#555"/>
<ellipse cx="345" cy="-44" rx="110" ry="20" fill="#26262a"/><ellipse cx="345" cy="-50" rx="70" ry="12" fill="${burn>0.5?'#3a2414':'#e8c890'}"/>
<ellipse cx="345" cy="-50" rx="70" ry="12" fill="#1a0e08" opacity="${cl(burn)*.8}" stroke="none"/>
<path d="M455 -44 L540 -60" stroke-width="12"/><path d="M455 -44 L540 -60" stroke="#6a4228" stroke-width="6"/></g>${sm}`;
}
/* WALL CLOCK: hours h (0..12), minutes m */
function wallClock(h,m){const ha=(h%12+m/60)*30,ma=m*6;return `<g stroke="${O}" stroke-width="6"><circle r="62" fill="#f4ecd8"/><circle r="62" fill="none" stroke="#8a5a3a" stroke-width="10"/>
<line x1="0" y1="0" x2="${30*Math.sin(ha*Math.PI/180)}" y2="${-30*Math.cos(ha*Math.PI/180)}" stroke-width="7" stroke-linecap="round"/><line x1="0" y1="0" x2="${46*Math.sin(ma*Math.PI/180)}" y2="${-46*Math.cos(ma*Math.PI/180)}" stroke-width="4" stroke-linecap="round"/><circle r="5" fill="${O}"/></g>`}
// back lane behind the school (Part 7): two tall brick walls converging, dusk sky strip, the far exit blocked. ground from y~1000
function alley(t,{lamp=1}={}){
  const VX=540,VY=960;const ly=(yo,x)=>yo+(VY-yo)*(x/VX);const ry=(yo,x)=>yo+(VY-yo)*((1080-x)/VX);
  let br='';for(let i=0;i<12;i++){const yo=i*115;br+=`<line x1="0" y1="${yo}" x2="460" y2="${ly(yo,460)}"/>`;}
  let br2='';for(let i=0;i<12;i++){const yo=i*115;br2+=`<line x1="1080" y1="${yo}" x2="620" y2="${ry(yo,620)}"/>`;}
  let vt='';for(let i=1;i<6;i++){const x=i*80;vt+=`<line x1="${x}" y1="${ly(0,x)}" x2="${x}" y2="${ly(1250,x)}"/>`;}
  let vt2='';for(let i=1;i<6;i++){const x=1080-i*80;vt2+=`<line x1="${x}" y1="${ry(0,x)}" x2="${x}" y2="${ry(1250,x)}"/>`;}
  const sw=Math.sin(t*1.3)*6;
  return `<linearGradient id="alsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a3a7a"/><stop offset=".7" stop-color="#e88a5a"/><stop offset="1" stop-color="#ffc27a"/></linearGradient>
<rect width="1080" height="1920" fill="url(#alsky)"/>
<rect x="470" y="760" width="140" height="240" fill="#3a2a40"/><rect x="490" y="800" width="40" height="60" fill="#ffd890" opacity=".7"/>
<polygon points="0,0 380,0 460,1000 0,1250" fill="#a8584a"/><g stroke="#7a3a30" stroke-width="5">${br}${vt}</g>
<polygon points="1080,0 700,0 620,1000 1080,1250" fill="#5a4668"/><g stroke="#3e3050" stroke-width="5">${br2}${vt2}</g>
<polygon points="0,0 380,0 460,1000 0,1250" fill="none" stroke="${O}" stroke-width="8"/><polygon points="1080,0 700,0 620,1000 1080,1250" fill="none" stroke="${O}" stroke-width="8"/>
<g transform="translate(150 520) rotate(4)"><rect x="-90" y="-120" width="180" height="240" fill="#e8dcb0" stroke="${O}" stroke-width="6"/><rect x="-70" y="-100" width="140" height="70" fill="#3a7ae0"/><g stroke="#8a7a5a" stroke-width="6"><line x1="-70" y1="0" x2="70" y2="0"/><line x1="-70" y1="30" x2="50" y2="30"/><line x1="-70" y1="60" x2="60" y2="60"/></g></g>
<path d="M380 120 Q540 ${200+sw} 700 140" stroke="#1a1414" stroke-width="5" fill="none"/><path d="M380 230 Q540 ${300-sw} 700 260" stroke="#1a1414" stroke-width="4" fill="none"/>
<polygon points="380,0 700,0 1080,1700 300,1700" fill="url(#shaft)" opacity="${.35*lamp}"/>
<polygon points="0,1250 460,1000 620,1000 1080,1250 1080,1920 0,1920" fill="#5a5260"/>
<polygon points="620,1000 1080,1250 1080,1920 760,1920" fill="#4a4252" opacity=".8"/>
<g stroke="#463e4e" stroke-width="4">${[0,1,2,3,4,5,6].map(i=>{const y=1000+i*i*22+i*20;return `<line x1="0" y1="${y+250-i*20}" x2="1080" y2="${y+250-i*20}" opacity=".5"/>`}).join('')}</g>
<ellipse cx="760" cy="1560" rx="170" ry="34" fill="#8a9ac8" opacity=".45"/><ellipse cx="300" cy="1820" rx="120" ry="22" fill="#8a9ac8" opacity=".35"/>
<g transform="translate(70 1250) scale(.7)">${dustbin()}</g>
<path d="M940 1210 l60 -8 l20 30 l-50 20z M880 1240 l30 -6 l8 18 l-30 6z" fill="#7a6a5a" stroke="${O}" stroke-width="4"/>`;
}
// HOSPITAL (Part 8+): heart monitor screen, ward at night, corridor outside the ward with a glass window
function monitor(t,period=0.9,hr=52){
  let pts=[];for(let i=0;i<70;i++){const tau=t-(1-i/69)*2.4;const ph=((tau%period)+period)%period/period;
    let v=0;if(ph<.03)v=-.25;else if(ph<.06)v=1;else if(ph<.09)v=-.45;else if(ph>.3&&ph<.42)v=.18*Math.sin((ph-.3)/.12*Math.PI);
    pts.push(`${-110+i*220/69},${10-v*60}`)}
  return `<g stroke="${O}" stroke-width="7"><rect x="-140" y="-110" width="280" height="210" rx="16" fill="#3a4450"/><rect x="-124" y="-94" width="248" height="160" rx="8" fill="#06140e"/></g>
<polyline points="${pts.join(' ')}" fill="none" stroke="#4aff8a" stroke-width="5" stroke-linejoin="round"/><polyline points="${pts.join(' ')}" fill="none" stroke="#4aff8a" stroke-width="14" opacity=".25" filter="url(#b3)"/>
<text x="110" y="-60" text-anchor="end" font-size="34" font-weight="bold" font-family="Arial" fill="#4aff8a">${hr}</text><circle cx="-100" cy="-66" r="7" fill="#ff5a5a" opacity="${(((t%period)+period)%period)/period<.15?1:.25}"/>
<rect x="-130" y="100" width="20" height="90" fill="#5a6470" stroke="${O}" stroke-width="5"/>`;
}
function ward(t,{period=0.9,hr=52}={}){
  return `<linearGradient id="wardW" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3e6670"/><stop offset="1" stop-color="#264048"/></linearGradient>
<rect width="1080" height="1920" fill="url(#wardW)"/><rect y="1040" width="1080" height="320" fill="#2a464e"/><line x1="0" y1="1040" x2="1080" y2="1040" stroke="${O}" stroke-width="8"/>
<rect x="80" y="300" width="340" height="460" fill="#101a3a"/><circle cx="330" cy="390" r="46" fill="#fff6d0"/><circle cx="330" cy="390" r="110" fill="#fff6d0" opacity=".15" filter="url(#b30)"/>
${[0,1,2,3,4,5,6].map(i=>`<rect x="${95+i*46}" y="${640-((i*37)%90)}" width="34" height="${130+((i*37)%90)}" fill="#1c2850"/><rect x="${103+i*46}" y="${660-((i*37)%90)}" width="8" height="10" fill="#ffd070" opacity=".8"/>`).join('')}
<rect x="80" y="300" width="340" height="460" fill="none" stroke="${O}" stroke-width="12"/><line x1="250" y1="300" x2="250" y2="760" stroke="${O}" stroke-width="8"/>
<polygon points="250,300 420,300 1000,1500 520,1500" fill="url(#shaft)" opacity=".18"/>
<line x1="640" y1="200" x2="1080" y2="200" stroke="#8a96a0" stroke-width="10"/><path d="M960 200 Q990 600 950 1340 L1080 1340 L1080 200Z" fill="#4a8a7a" stroke="${O}" stroke-width="7"/><path d="M1010 210 Q1030 700 1000 1330" stroke="#2e6a5a" stroke-width="8" fill="none"/>
<g transform="translate(780 640)">${monitor(t,period,hr)}</g>
<g stroke="${O}" stroke-width="6"><line x1="190" y1="820" x2="190" y2="1360" stroke="#9aa4ae" stroke-width="10"/><line x1="140" y1="820" x2="240" y2="820" stroke="#9aa4ae" stroke-width="8"/><path d="M200 830 h50 v110 q-25 22 -50 0z" fill="#d8f0ff" opacity=".85"/><path d="M225 950 Q260 1120 330 1180" fill="none" stroke="#d8f0ff" stroke-width="4"/><path d="M150 1360 h80" stroke="#9aa4ae" stroke-width="10"/></g>
<rect y="1360" width="1080" height="560" fill="#24343a"/><line x1="0" y1="1360" x2="1080" y2="1360" stroke="${O}" stroke-width="8"/>
${[0,1,2,3].map(i=>`<line x1="0" y1="${1440+i*i*40+i*60}" x2="1080" y2="${1440+i*i*40+i*60}" stroke="#1c2a30" stroke-width="4"/>`).join('')}<ellipse cx="540" cy="1600" rx="380" ry="50" fill="#6a9aa8" opacity=".2"/>`;
}
// corridor outside the ward: glass window shows `inside` (svg drawn in ward coords, scaled into the window), steel bench, tube light
function hospHall(t,inside='',{flick=1}={}){
  const fl=flick&&(Math.floor(t*7)%23==0)?.4:1;
  return `<clipPath id="hhC"><rect x="110" y="360" width="860" height="640" rx="6"/></clipPath>
<rect width="1080" height="1920" fill="#405e62"/><rect y="1080" width="1080" height="380" fill="#2c4a4e"/><line x1="0" y1="1080" x2="1080" y2="1080" stroke="${O}" stroke-width="8"/>
<g clip-path="url(#hhC)"><g transform="translate(110 210) scale(.8)">${inside}</g><rect x="110" y="360" width="860" height="640" fill="#0a1a2a" opacity=".35"/><path d="M180 360 L330 360 L180 700Z M420 360 L470 360 L240 1000 L190 1000Z" fill="#fff" opacity=".08"/></g>
<rect x="110" y="360" width="860" height="640" rx="6" fill="none" stroke="#b8c4cc" stroke-width="18"/><rect x="110" y="360" width="860" height="640" rx="6" fill="none" stroke="${O}" stroke-width="6"/>
<g transform="translate(540 290)"><rect x="-120" y="-36" width="240" height="64" rx="10" fill="#e8eef0" stroke="${O}" stroke-width="6"/><text y="14" text-anchor="middle" font-size="36" font-weight="bold" font-family="Arial" fill="#2a5a8a">WARD 3</text></g>
<rect x="300" y="110" width="480" height="30" rx="14" fill="#f0fff8" stroke="${O}" stroke-width="6" opacity="${fl}"/><ellipse cx="540" cy="140" rx="520" ry="160" fill="#e8fff4" opacity="${.18*fl}" filter="url(#b30)"/>
<rect y="1460" width="1080" height="460" fill="#323c42"/><line x1="0" y1="1460" x2="1080" y2="1460" stroke="${O}" stroke-width="8"/>
${[0,1,2,3].map(i=>`<line x1="0" y1="${1530+i*i*36+i*50}" x2="1080" y2="${1530+i*i*36+i*50}" stroke="#262e34" stroke-width="4"/>`).join('')}
<g stroke="${O}" stroke-width="7"><rect x="200" y="1500" width="680" height="34" rx="8" fill="#9aa8b4"/><rect x="200" y="1500" width="680" height="12" rx="6" fill="#c8d4dc" stroke="none"/><path d="M240 1534 L230 1700 M840 1534 L850 1700" stroke-width="12"/><path d="M240 1534 L230 1700 M840 1534 L850 1700" stroke="#7a8894" stroke-width="5"/></g>`;
}
