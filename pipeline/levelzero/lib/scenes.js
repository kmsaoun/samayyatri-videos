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
