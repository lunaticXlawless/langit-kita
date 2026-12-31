// All coordinates are CSS pixels. The light is simulated inside a closed, faceted paper shade.
const Sky = (() => {
  const canvas = document.querySelector('#stars'), ctx = canvas.getContext('2d');
  const wish = document.querySelector('#wishLamp'), lamp = wish.getContext('2d');
  const tau = Math.PI * 2, {sin, cos, abs, pow, min, max, random, floor} = Math;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const low = (navigator.hardwareConcurrency || 6) <= 4;
  const cap = n => max(0,min(1,n)), rand = (a,b)=> a+(b-a)*random();
  let W,H,side,small,scale,time=0,prev=0,hidden=false,storm=0,next=0,cycle=0,dirty=true;
  let aimX=0,aimY=0,px=0,py=0,angle=.34,spin=.18,drag=null,launch=-1;
  const stars=Array.from({length:144},()=>[random(),random(),rand(.38,1.45),rand(0,tau),rand(.25,1.15)]);
  const moods=['#ffc786','#ffb6af','#ffdd98','#d6d3ff'];
  const glows={};
  function light(c,x,y,r,color,strength){
    if(strength<.008 || r<.1)return;
    let img=glows[color];
    if(!img){
      img=glows[color]=document.createElement('canvas');img.width=img.height=96;
      const g=img.getContext('2d'), grad=g.createRadialGradient(48,48,0,48,48,48);
      grad.addColorStop(0,color);grad.addColorStop(.17,color+'a5');grad.addColorStop(.45,color+'42');grad.addColorStop(1,color+'00');
      g.fillStyle=grad;g.fillRect(0,0,96,96);
    }
    c.globalAlpha=cap(strength);c.drawImage(img,x-r,y-r,r*2,r*2);c.globalAlpha=1;
  }
  function poly(c,points,color,stroke){
    c.beginPath();c.moveTo(points[0][0],points[0][1]);
    for(let i=1;i<points.length;i++) c.lineTo(points[i][0],points[i][1]);
    c.closePath();c.fillStyle=color;c.fill();
    if(stroke){c.strokeStyle=stroke;c.stroke()}
  }
  // Revolved rings, transformed around all three axes and projected with a finite camera.
  const rings=[[-.57,.285],[-.536,.35],[-.43,.432],[-.16,.45],[.27,.366],[.525,.302],[.556,.302]];
  function lantern(c,x,y,h,yaw,pitch,roll,t,detail=false){
    if(h<3 || y< -2*h || y>H+2*h&&!detail)return;
    c.save();c.translate(x,y);c.rotate(roll);
    const flicker=.95+.045*sin(t*6)+.028*cos(t*12);
    light(c,0,h*.18,detail?h*.8:h*1.6,'#ff872c',.37*flicker);
    light(c,0,h*.31,h*.86,'#ffab44',.56*flicker);
    c.scale(h,h);c.lineWidth=.55/h;
    const N=detail?24:12,co=cos(pitch),si=sin(pitch);
    function xyz(a,b,r){
      const X=sin(a)*r,Z=cos(a)*r,Y=b*co-Z*si,z=b*si+Z*co,p=4/(4-z);
      return [X*p,Y*p,z]
    }
    const vertices=rings.map(([b,r])=>Array.from({length:N},(_,i)=>{
      const a=i*tau/N+yaw;
      return xyz(a,b+.0055*sin(11*a-11*yaw+b*4),r*(1+.019*cos(i*3.14)));
    }));
    const faces=[];
    for(let i=0;i<N;i++){
      const k=(i+1)%N;
      const f=[...vertices.map(row=>row[i]),...vertices.map(row=>row[k]).reverse()];
      const ca=cos((i+.5)*tau/N+yaw);
      if(ca<-.32)continue;
      faces.push([ca,f,i]);
    }
    faces.sort((a,b)=>a[0]-b[0]);
    if(pitch>0)poly(c,vertices[0],'#ed6d38','#ffb75b');
    if(pitch<0)poly(c,vertices[6],'#ffa940');
    const hue=c.createLinearGradient(0,-.59,0,.57);
    hue.addColorStop(0,'#ffb461');hue.addColorStop(.05,'#fa7040');hue.addColorStop(.3,'#ff8a32');hue.addColorStop(.72,'#ffc43c');hue.addColorStop(.96,'#fff1a2');hue.addColorStop(1,'#ffd477');
    for(const [depth,f,i] of faces){
      poly(c,f,hue,hue);
      poly(c,f,'rgba(184,31,10,'+(.095+max(0,1-depth)*.26+.064*sin(i*3.23)+.03*sin(5*i))+')');
      if(detail||h>40){
        c.lineWidth=.004;
        c.strokeStyle=i%(N/4)===0?'#fff7b98c':'#ffebbc38';
        c.beginPath();f.slice(0,7).forEach(v=>c.lineTo(v[0],v[1]));c.stroke();
        for(let j=1;j<6;j++){
          const k=f.length-1-j;
          poly(c,[f[j],f[j-1],f[k]],j%2===0?'#ffffff0a':'#ad19110b');
        }
      }
    }
    light(c,0,.33,.62,'#ffdd55',.9*flicker);light(c,0,.35,.37,'#fff3a1',.75*flicker);
    if(detail){
      for(const [index,col] of [[1,'#ffddab83'],[5,'#b4542350']]){
        c.strokeStyle=col;c.lineWidth=.008;c.beginPath();
        for(let i=-9;i<=9;i++){const [b,r]=rings[index];const p=xyz(i*.175,b,r*1.01);c.lineTo(p[0],p[1])}
        c.stroke();
      }
      // A little heart printed on the paper turns away with the shade.
      for(let j=0;j<2;j++){
        const a=yaw+j*Math.PI;
        if(cos(a)<.59)continue;
        const p=xyz(a,-.035,.39);
        c.save();c.translate(p[0],p[1]);c.scale(.165*cos(a),.165);c.rotate(.09);
        c.fillStyle='#fff0be';c.beginPath();c.moveTo(0,.88);c.bezierCurveTo(-2,-.45,-.52,-1.32,0,-.62);c.bezierCurveTo(.52,-1.32,2,-.45,0,.88);c.fill();c.restore();
      }
    }
    if(pitch>0){
      c.lineWidth=.014;poly(c,vertices[6],'#b4421e','#ffd071');
      c.beginPath();c.moveTo(-.31,.55*co);c.lineTo(.31,.55*co);c.strokeStyle='#f09a37';c.stroke();
      light(c,0,.545,.24,'#fff682',1);
      c.fillStyle='#fffee0';c.beginPath();c.ellipse(0,.53,.047,.09*flicker,0,0,tau);c.fill();
    }
    c.restore();
  }
  // Position in scene as a fraction of view, projected height, depth, individual sway.
  const wideLamps=[[.073,.53,60,.91,2.1],[.206,.66,27,.52,5.65],[.307,.59,15,.27,1.22],[.263,.182,19,.34,4.62],[.775,.555,23,.35,5.3],[.915,.44,51,.81,4.94],[.85,.671,15,.28,5.57],[.694,.15,13,.28,6]];
  const tallLamps=[[.081,.605,36,.68,2.1],[.233,.71,18,.4,5.65],[.86,.645,25,.65,3.3],[.7,.744,11,.3,1.2],[.941,.245,14,.44,5.3],[.085,.244,15,.35,5],[.365,.103,9,.17,1]];
  function floating(t){
    for(const [x,y,h,d,p] of (small?tallLamps:wideLamps)){
      const sx=x*W+sin(t*.25+p)*d*min(W*.035,32)+px*d*16;
      const sy=y*H+cos(t*.49+p)*d*16+py*d*13;
      lantern(ctx,sx,sy,h*scale,p+.27*t,.24+.11*sin(t*.7+p),sin(.57*t+p)*.095+.16*cos(p),t+p)
    }
  }
  let bursts=[];
  // Each spark has a direction on a 3D shell. Drag retards the burst while gravity bends the trails.
  function newBurst(x,y,r,age=0,color=moods[0],pace=1,heart=false,ambient=false){
    const num=heart?108:floor((low?65:96)*min(1.23,r/70+.52));
    const jets=[];
    for(let i=0;i<num;i++){
      const a=tau*i/num+rand(-.021,.021), z=rand(-.95,.95);
      let v=(1-.82*z*z)*rand(.72,1.08),vx=v*cos(a),vy=v*sin(a);
      if(heart){
        vx=pow(sin(a),3);vy=-(13*cos(a)-5*cos(2*a)-2*cos(3*a)-cos(4*a)+2)/16;
        vx+=rand(-.028,.028);vy+=rand(-.022,.022)
      }
      jets.push({vx,vy,z,fade:rand(.71,1),seed:rand(0,tau),width:rand(.5,1.45)});
    }
    return {x,y,r,jets,color,start:time-age*pace,life:pace,ambient,heart};
  }
  function bloom(...args){
    bursts.push(newBurst(...args));
    if(bursts.length>9)bursts.shift();
    dirty=true;
  }
  const distance=u=>(1-Math.exp(-4.35*u))*1.04;
  const main=ctx;
  function drawBurst(b,ctx=main,now=time){
    const u=(now-b.start)/b.life;
    if(u<0 || u>1)return;
    const {x,y,r,color}=b;
    const radius=distance(u)*r;
    const gravity=u*u*r*(b.heart?.11:.39);
    const trail=distance(max(0,u-.105))*r;
    const glow=cap((1-u)*1.5);
    const strength=b.ambient?.9:1;
    light(ctx,x,y,1.38*radius+30,color,.15*glow*strength);
    light(ctx,x,y,5+r*.44,color,.84*Math.exp(-u*12));
    ctx.strokeStyle=color;ctx.fillStyle='#fff6cf';
    const size=min(1.45,max(.68,r/117));
    for(const j of b.jets){
      if(u>j.fade)continue;
      const perspective=1+.16*j.z*(b.heart?.1:1);
      const vx=j.vx*perspective,vy=j.vy*perspective;
      const ex=x+vx*radius,ey=y+vy*radius+gravity;
      const twinkle=sin(j.seed+u*32);
      const alpha=cap((j.fade-u)*3.1)*(.86+.13*twinkle)*strength;
      const w=size*j.width;
      const length=b.heart?.028:.082+.023*j.width;
      const stretch=distance(max(.01,u-length*2.25))*r;
      const tailY=y+vy*stretch+pow(max(0,u-length*2.25),2)*r*.39;
      if(!b.heart && u<.77){
        ctx.globalAlpha=alpha*cap((.75-u)*2.4)*.4;ctx.lineWidth=w*.85;
        ctx.beginPath();ctx.moveTo(x+vx*stretch,tailY);
        ctx.quadraticCurveTo(x+vx*trail,y+vy*trail+gravity*.45,ex,ey);ctx.stroke();
      }
      if(twinkle>.34 || (b.heart&&twinkle>0)){
        light(ctx,ex,ey,5.2*w,color,alpha*.87);
      }
      ctx.globalAlpha=alpha;ctx.lineWidth=w;
      ctx.beginPath();ctx.moveTo(ex,ey);ctx.lineTo(x+vx*trail,y+vy*trail+pow(max(0,u-.105),2)*r*(b.heart?.11:.39));ctx.stroke();
      ctx.fillRect(ex-w*.67,ey-w*.67,w*1.34,w*1.34);
      if(twinkle>-.33 && !b.heart){
        ctx.globalAlpha=alpha*.68;
        for(let k=1;k<4;k++){
          const q=u-(.074+.018*sin(j.seed*k))*k;
          if(q<.035)continue;
          const p=distance(q)*r;
          ctx.fillRect(x+vx*p+sin(j.seed*k),y+vy*p+r*.39*q*q,w,w)
        }
      }
    }
    ctx.globalAlpha=1;
  }
  function initial(){
    bursts=[];
    if(small){
      bloom(.066*W,.16*H,.205*W,.41,moods[0],5.6,false,true);
      bloom(.937*W,.195*H,.195*W,.27,moods[1],5.4,false,true);
      bloom(.16*W,.681*H,.148*W,.36,moods[3],6.1,false,true);
    }else{
      bloom(.158*W,.317*H,side*.177,.36,moods[0],6.2,false,true);
      bloom(.811*W,.275*H,side*.14,.23,moods[1],5.6,false,true);
      bloom(.863*W,.345*H,side*.092,.4,moods[0],5.3,false,true);
    }
    next=time+1.95;
  }
  function ambient(){
    const left=cycle%2===0;cycle++;
    const x=small?rand(.03,.125):rand(.108,.181);
    const y=small?(cycle%3!==0?rand(.145,.19):rand(.637,.703)):rand(.22,.52);
    bloom((left?x:1-x)*W,y*H,small?W*rand(.137,.215):side*rand(.119,.161),0,moods[floor(random()*4)],rand(4.4,5.8),false,true);
    next=time+rand(1.30,1.88);
  }
  let stormNext=0;
  function show(){
    storm=time+(reduced.matches?.9:6.5);stormNext=time+.48;
    bloom(W*.5,H*.32,side*(small?.32:.27),0,'#ff8792',reduced.matches?1.3:3.35,true);
    dirty=true;
  }
  function drawLights(t){
    ctx.globalCompositeOperation='lighter';
    for(let i=0;i<stars.length;i++){
      const [u,v,h,p,s]=stars[i],q=.5+.5*sin(p+t*s);
      const x=(u*W+5*sin(p+t*.26)+px*h*7+W)%W,y=(H*(v+.98-(t*.012*s)%1))%H;
      if(x>W*.29 && x<W*.71 && y<H*.6 && y>H*.19 && i>42)continue;
      const radius=h*(q+.22)*scale;
      if(y>H*.53 || i%6===0)light(ctx,x,y,6*radius,'#ffbd5a',.58*q);
      ctx.globalAlpha=.32+.66*q;ctx.fillStyle=i%3===0?'#d2e1ff':'#ffe9b9';
      ctx.beginPath();ctx.arc(x,y,max(.26,radius),0,tau);ctx.fill()
    }
    ctx.globalAlpha=1;
    if(!reduced.matches){
      let u=(t+2)%14;
      if(u<1.28){
        u/=1.28;
        const x=W*(.49-u*.31),y=H*(.02+.21*u),len=min(W*.14,125);
        const grad=ctx.createLinearGradient(x,y,x+len,y-len*.35);grad.addColorStop(0,'#ffffef');grad.addColorStop(1,'#bbc1ff00');
        ctx.globalAlpha=sin(Math.PI*u)*.8;ctx.strokeStyle=grad;ctx.lineWidth=1.2;
        ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x+len,y-len*.35);ctx.stroke();light(ctx,x,y,9,'#c4dcff',sin(u*Math.PI));
      }
    }
    ctx.globalAlpha=1;
  }
  function resize(){
    W=canvas.clientWidth;H=canvas.clientHeight;
    const dpr=min(devicePixelRatio||1,low?1.6:2,Math.sqrt(3500000/(W*H)));
    canvas.width=W*dpr;canvas.height=H*dpr;
    ctx.setTransform(dpr,0,0,dpr,0,0);ctx.lineCap='round';
    small=W/H<=.8;side=min(W,H);scale=min(1.65,max(.7,(small?W/415:side/820)));
    initial();dirty=true;
  }
  let isWish=false;
  function drawWish(t,dt){
    if(!drag){
      spin+=(.18-spin)*min(1,dt*2.6);
      if(!reduced.matches)angle+=dt*spin;
    }
    const stage=launch<0?0:cap((time-launch)/1.85);
    lamp.clearRect(0,0,480,480);
    lantern(lamp,240+15*sin(t*.46)*stage,231+9*sin(t*1.2)-420*stage*stage,270*(1-.7*stage),angle,.29+.05*sin(t),.092*cos(t*.65),t,true)
  }
  function loop(ms){
    requestAnimationFrame(loop);
    if(document.hidden)return;
    if(ms-prev<1000/(low?28:45)&&!dirty)return;
    const dt=prev?min(.32,(ms-prev)*.001):0;prev=ms;
    const still=reduced.matches;
    const live=bursts.some(b=>!b.ambient);
    if(still&&!live&&!dirty&&launch<0)return;
    if(!still||live||launch>=0)time+=dt;
    const t=still?0:time;
    if(isWish&&!wish.hidden)drawWish(t,dt);
    if(hidden&&!dirty)return;
    dirty=false;
    ctx.clearRect(0,0,W,H);
    px+=(aimX-px)*dt*3;py+=(aimY-py)*dt*3;
    drawLights(t);
    if(time>=next&&!still)ambient();
    if(time<storm-1.4 && time>=stormNext&&!still){
      bloom(W*rand(.08,.92),H*rand(.1,.68),side*rand(.13,.32),0,moods[floor(random()*4)],rand(1.45,2.7));
      stormNext=time+rand(.26,.57)
    }
    bursts=bursts.filter(b=>time<b.start+b.life);
    for(const b of bursts)drawBurst(b);
    ctx.globalCompositeOperation='source-over';
    floating(t);
  }
  window.addEventListener('resize',resize);
  window.addEventListener('pointermove',e=>{
    if(reduced.matches||hidden)return;
    aimX=(e.clientX/W-.5)*2;aimY=(e.clientY/H-.5)*2;
  },{passive:true});
  wish.addEventListener('pointerdown',e=>{
    if(launch>=0)return;
    wish.setPointerCapture(e.pointerId);drag=e.clientX;spin=0;
  });
  wish.addEventListener('pointermove',e=>{
    if(drag===null)return;
    const d=(e.clientX-drag)*.021;
    angle+=d;spin=min(7,max(-7,d*39));drag=e.clientX;dirty=true;
  });
  wish.addEventListener('lostpointercapture',()=>{drag=null});
  resize();requestAnimationFrame(loop);
  return {
    show,lantern,light,newBurst,drawBurst,
    tap(x,y){bloom(x,y,side*(small?.205:.145),0,moods[floor(random()*4)],reduced.matches?.75:2.4,random()<.32)},
    panel(name){hidden=!!name;isWish=name==='wish';if(isWish)angle=.1;dirty=true;launch=-1},
    send(){launch=time;spin=2.7;dirty=true},
    restore(){launch=-1;dirty=true;angle=.34}
  };
})();
