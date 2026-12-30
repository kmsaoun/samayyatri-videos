// Bean cast: faces are drawn with antialiased shapes in head units (radius 1).
const vec3 binkc=vec3(.200,.133,.122);
float baa;
float cover(float d,float w){return 1.-smoothstep(w-baa,w+baa,d);}
vec3 beanHead(vec3 q,float code){
    int bits=int(code+.5);
    int md=bits%32,talk=(bits/32)%8;bool stub=bits>=256;
    vec2 p=q.xy;
    baa=max(length(vec2(dFdx(p.x),dFdy(p.x))),length(vec2(dFdx(p.y),dFdy(p.y))))*.75+.0008;
    vec3 c=vec3(.992,.992,.985);
    if(q.z<.02)return c;
    float s=p.x<0.?-1.:1.;
    vec2 a=vec2(abs(p.x),p.y);
    if(stub){
        float g=smoothstep(-.16,-.42,p.y-.25*sq(p.x))*step(.62,hash(floor(p*42.)))*cover(length(fract(p*42.)-.5-.22*vec2(sin(floor(p.y*42.)*7.),cos(floor(p.x*42.)*5.))),.22);
        c=mix(c,vec3(.45,.40,.40),.55*g);
    }
    bool flush=md==15||md==12;
    if(md==15){
        vec2 f=a-vec2(.56,-.24);
        c=mix(c,vec3(1.,.55,.55),.75*exp(-dot(f*vec2(3.6,6.),f*vec2(3.6,6.))));
        float st=abs(mod(f.x-.5*f.y+.03,.075)-.0375);
        if(abs(f.x)<.13)c=mix(c,vec3(.85,.25,.27),cover(st,.012)*cover(abs(f.y),.06));
    }
    // brows
    float tl=0.,by=.31;
    if(md==1)tl=-.10; if(md==2)tl=.30; if(md==3||md==4){tl=-.10;by=.40;} if(md==5){tl=-.12;by=.44;} if(md==6){tl=-.08;by=.36;}
    if(md==7||md==12)tl=-.50; if(md==8)tl=-.62; if(md==9){tl=-.42;by=.43;} if(md==10){tl=-.22;by=.47;} if(md==11)by=.40;
    if(md==14)tl=.55; if(md==19){tl=-.30;by=.40;} if(md==15){tl=.80;by=.26;} if(md==16)tl=-.18;
    if(md==13){tl=s<0.?-.35:.12;by=s<0.?.46:.36;}
    if(md==17){tl=s<0.?0.:-.22;by=s<0.?.30:.44;}
    vec2 b=a-vec2(.33,by);
    c=mix(c,binkc,cover(bar(b,vec2(-.165,-.165*tl),vec2(.165,.165*tl)),.040));
    // eyes
    vec2 e=a-vec2(.33,.03);
    float look=.0;
    if(md==3||md==4){
        c=mix(c,binkc,cover(abs(length(e-vec2(0.,-.07))-.125),.030)*step(-.055,e.y));
    }else if(md==6||md==18||md==19){
        c=mix(c,binkc,cover(abs(length(e-vec2(0.,.08))-.13),.028)*step(e.y,.045));
    }else if(md==8){
        c=mix(c,binkc,cover(abs(length(e-vec2(0.,-.07))-.14),.030)*step(-.03,e.y));
        float tr=cover(abs(e.x-.05-.10*sq(p.y)),.050)*step(p.y,.03);
        c=mix(c,vec3(.42,.76,1.),tr);
        c=mix(c,vec3(.85,.96,1.),cover(abs(e.x-.035-.10*sq(p.y)),.012)*step(p.y,-.02));
    }else if(md==9||md==10){
        float r=md==10?.200:.170,d=length(e);
        c=mix(c,binkc,cover(d,r));
        c=mix(c,vec3(1.),cover(d,r-.036));
        c=mix(c,binkc,cover(d,md==10?.062:.048));
    }else if(md==5||md==13){
        float r=(md==13&&s>0.)?.70:1.;
        c=mix(c,binkc,cover(length(e*vec2(1.35,1.)/r)*r,.150*r));
        c=mix(c,vec3(1.),cover(length(p-vec2(.33*s+.03,.09)),.040*r));
        c=mix(c,vec3(1.),cover(length(p-vec2(.33*s-.035,-.02)),.018*r));
    }else{
        float lt=clamp(tl*.45,-.16,.24);
        float y=e.y-.035-lt*e.x;
        float big=md==11?1.35:1.;
        vec2 pu=vec2((p.x-.33*s-.012),e.y+.045);
        float iris=cover(length(pu*vec2(1.28,1.)),.135*big)*(1.-smoothstep(-baa,baa,y));
        c=mix(c,binkc,iris);
        c=mix(c,vec3(1.),cover(length(pu-vec2(.035,.015)),.022)*(1.-smoothstep(-baa,baa,y)));
        c=mix(c,binkc,cover(bar(vec2(e.x,y),vec2(-.185,0.),vec2(.185,0.)),.030));
        if(md==16)c=mix(c,vec3(.62,.57,.75),cover(abs(length(e-vec2(0.,-.05))-.17),.018)*step(e.y,-.13));
    }
    // mouth
    vec2 u=p-vec2(0.,-.49);
    vec3 red=vec3(.36,.07,.09),tongue=vec3(.93,.45,.45);
    if(talk>0){
        vec2 r=talk==1?vec2(.11,.055):talk==2?vec2(.19,.12):vec2(.09,.12);
        float d=(length(u/r)-1.)*min(r.x,r.y);
        c=mix(c,binkc,cover(d,.030));c=mix(c,red,cover(d,0.));
        c=mix(c,tongue,cover(d,0.)*cover(length((u+vec2(0.,r.y))/r)*r.y,r.y*.75));
        if(talk==2)c=mix(c,vec3(1.),cover(d,0.)*smoothstep(r.y*.45-baa,r.y*.45+baa,u.y));
    }else if(md>=3&&md<=5){
        float w=md==4?.30:.21,h=md==4?.33:.22;
        u.y-=md==4?.13:.07;
        float d=max(u.y,(length(u/vec2(w,h))-1.)*h);
        c=mix(c,binkc,cover(d,.034));c=mix(c,red,cover(d,0.));
        c=mix(c,tongue,cover(d,0.)*cover(length((u+vec2(0.,h))/vec2(w*.62,h*.42)),1.));
        c=mix(c,vec3(1.),cover(d,0.)*smoothstep(-.05*h/.22-baa,-.05*h/.22+baa,u.y));
    }else if(md==8){
        u.y+=.13;float d=max(-u.y,(length(u/vec2(.19,.21))-1.)*.19);
        c=mix(c,binkc,cover(d,.034));c=mix(c,red,cover(d,0.));
    }else if(md==19){
        u.y+=.07;vec2 r=vec2(.17,.25);
        float d=(length(u/r)-1.)*r.x;
        c=mix(c,binkc,cover(d,.032));c=mix(c,red,cover(d,0.));
        c=mix(c,tongue,cover(d,0.)*cover(length((u+vec2(0.,r.y*.72))/vec2(r.x*.72,r.y*.38)),1.));
    }else if(md==10||md==11){
        vec2 r=md==10?vec2(.115,.155):vec2(.080,.105);
        float d=(length(u/r)-1.)*r.x;
        c=mix(c,binkc,cover(d,.028));c=mix(c,red,cover(d,0.));
    }else if(md==15){
        vec2 d=abs(u)-vec2(.25,.095);
        float g=max(d.x,d.y);
        c=mix(c,binkc,cover(g,.034));
        float t=min(abs(mod(u.x+.05,.1)-.05),abs(u.y));
        c=mix(c,vec3(1.),cover(g,0.)*smoothstep(.012-baa,.012+baa,t));
    }else{
        float f=0.,w=.13;
        if(md==1){f=1.7*sq(u.x+.06)-.035+.10*u.x;w=.15;}
        if(md==2){f=1.8*sq(u.x+.07)-.04+.20*u.x;w=.17;}
        if(md==6){f=1.6*sq(u.x)-.05;w=.22;}
        if(md==7||md==14){f=-1.9*sq(u.x)+.04;w=.17;}
        if(md==9){f=.045*(abs(mod(u.x*9.,1.)-.5)*4.-1.);w=.20;}
        if(md==12||md==13||md==16){f=.026*sin(u.x*24.);w=.15;}
        if(md==17){u.x-=.10;f=.12*u.x;w=.11;}
        c=mix(c,binkc,cover(length(vec2(max(abs(u.x)-w,0.),(u.y-f)*.92)),.029));
    }
    return c;
}
vec3 beanShade(vec3 n,float nv,float nl,float sweep,float high,float rim,vec3 edge){
    if(k==83)return binkc*.92;
    if(k==84)return binkc*(.92+.25*sat(nl))+.05*high;
    vec3 c=k==80?beanHead(Q,seedValue):Q;
    float key=smoothstep(-.62,.30,sweep+.05);
    vec3 dark=k==80?mix(vec3(.82,.84,.92),vec3(.85,.80,.88),dawn):mix(vec3(.62,.60,.76),vec3(.66,.55,.70),dawn);
    vec3 lit=mix(vec3(1.04,1.03,1.01),vec3(1.06,1.02,.955),dawn);
    c*=mix(dark,lit,key);
    if(k==80)c+=.05*smoothstep(.75,1.,n.y)*c;
    if(k==81)c*=1.+.022*sin(150.*P.y)*sin(150.*(P.x+P.z))*(1.-smoothstep(4.,11.,length(eye-P)));
    if(k==82){c+=.16*smoothstep(.55,.95,dot(n,normalize(light+vec3(0.,1.1,0.)+(eye-P)/length(eye-P))))*vec3(1.,.92,.84);}
    if(k==85)c+=.75*high+.18*smoothstep(.5,.9,n.y);
    c+=rim*edge*(k==80?.03:.10);
    return c;
}
