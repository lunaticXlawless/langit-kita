// The user's 3D world is loaded on demand. A second renderer projects the same coastlines
// and city coordinates onto a sphere in software when a WebGL2 context is not available.
const Orrery=(()=>{
  const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s));
  const mount=$('#threeMount'),canvas=$('#atlas'),c=canvas.getContext('2d');
  const tau=Math.PI*2,rad=Math.PI/180,{sin,cos,min,max,abs,sqrt,random}=Math;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const box=MusicBox.audioEngine;
  let W=0,H=0,center=0,R=0,cam='hero',active=false,controller=null,attempted=false;
  let time=0,prev=0,frame=0,lon=108.3*rad,lat=-.085,drag=null,drift=0,manual=0,celebrating=false,closing=0;
  let particles=[],lamps=[],next=0,side=0,view=[1,0,0],target=view;
  const presets={hero:[1,0,0],globe:[1.28,0,0],fireworks:[.57,0,.76],lanterns:[.72,-.52,.18]};
  const stars=Array.from({length:175},()=>[random(),random(),.4+1.15*random(),random()*tau]);
  const colors=['#ffd383','#ff9caa','#b7c7ff','#ffedbc'];
  const shiny=['#9a632c','#ffd89b','#fff8dc','#cb8d4f','#fff1c8','#daa067','#995727'];
  const vec=(x,y)=>[cos(y)*sin(x),sin(y),cos(y)*cos(x)];
  const cities=[gifts.a,gifts.b].map(p=>vec(p.lng*rad,p.lat*rad));
  let land;
  function makeLand(){
    const mask=document.createElement('canvas');mask.width=1440;mask.height=720;
    const m=mask.getContext('2d',{willReadFrequently:true});
    for(const ring of window.coastlines){
      m.beginPath();
      ring.forEach(([x,y])=>m.lineTo((x+180)*4,(90-y)*4));m.closePath();m.fill();
    }
    const pixels=m.getImageData(0,0,1440,720).data;
    const data=[];
    for(let y=-84;y<88;y+=1.06){
      const step=1.06/cos(y*rad);
      for(let x=-179.99;x<180;x+=step){
        if(pixels[((Math.floor(90*4-y*4))*1440+Math.floor((x+180)*4))*4+3]>85)
          data.push(...vec(x*rad,y*rad),.74+.26*random());
      }
    }
    land=new Float32Array(data)
  }
  function resize(){
    if(!active)return;
    W=canvas.clientWidth;H=canvas.clientHeight;
    const dpr=min(devicePixelRatio||1,2,Math.sqrt(2900000/(W*H)));
    canvas.width=W*dpr;canvas.height=H*dpr;
    c.setTransform(dpr,0,0,dpr,0,0);c.lineCap='round';
    const top=$('.roomTitle').getBoundingClientRect().bottom;
    const bot=$('.tools').getBoundingClientRect().top;
    const wide=H<620&&innerWidth>H;
    const h=wide?H-95:max(90,bot-top);
    center=wide?(H-55)*.5:top+.435*h;
    R=min(W*.288,h*.305,247);
  }
  function oval(x,y,rx,ry,paint,lw=0,angle=0,start=0,end=tau){
    c.beginPath();c.ellipse(x,y,max(.001,rx),max(.001,ry),angle,start,end);
    if(lw){c.lineWidth=lw;c.strokeStyle=paint;c.stroke()}else{c.fillStyle=paint;c.fill()}
  }
  function grad(x,y,x2,y2,stops){
    const g=c.createLinearGradient(x,y,x2,y2);
    stops.forEach((s,i)=>g.addColorStop(i/(stops.length-1),s));return g;
  }
  function arcGrid(r,sl,cl){
    c.strokeStyle='#f5d18944';c.lineWidth=max(.46,r*.004);
    const trace=(a,b)=>{
      const X=sin(a)*cos(b),Y=sin(b),Z=cos(a)*cos(b);
      const y=Y*cl-Z*sl,z=Y*sl+Z*cl;
      if(z>0)c.lineTo(X*r,-y*r);else c.moveTo(X*r,-y*r);
    };
    c.beginPath();
    for(let j=0;j<18;j++){
      const a=j*tau/18-lon;c.moveTo(0,cl*r);
      for(let t=-90;t<=90;t+=3)trace(a,t*rad)
    }
    c.stroke();
    for(let j=-75;j<=75;j+=15){
      c.beginPath();for(let t=-180;t<=180;t+=3)trace(t*rad,j*rad);c.stroke()
    }
  }
  function base(r,metal){
    const plate=grad(-r*1.4,0,r*1.4,0,['#100e26','#20294d','#0d1232','#283257','#121332']);
    oval(0,1.43*r,1.63*r,.257*r,'#0e1127');
    oval(0,1.45*r,1.6*r,.225*r,metal,.025*r);
    oval(0,1.39*r,1.63*r,.24*r,plate);
    oval(0,1.39*r,1.61*r,.24*r,metal,.019*r);
    oval(0,1.39*r,1.46*r,.195*r,'#daa66a',.006*r);
    for(let j=0;j<80;j++){
      const a=tau*j/80;
      c.beginPath();c.moveTo(1.49*r*sin(a),1.39*r+.205*r*cos(a));c.lineTo(1.57*r*sin(a),1.39*r+.229*r*cos(a));c.strokeStyle=j%5?'#eda767a8':'#fff1c8';c.lineWidth=j%5?.65:1.7;c.stroke()
    }
    oval(0,1.39*r,.52*r,.084*r,'#0a1023');
    oval(0,1.39*r,.51*r,.076*r,metal,.016*r);
    c.beginPath();c.moveTo(-.105*r,1.01*r);c.quadraticCurveTo(-.075*r,1.36*r,-.49*r,1.39*r);c.lineTo(.49*r,1.39*r);c.quadraticCurveTo(.075*r,1.36*r,.105*r,1.01*r);c.fillStyle=grad(-r*.27,0,r*.27,0,['#020929','#272d49','#171a30','#33354a','#0a0c20']);c.fill();
    oval(0,1.18*r,.15*r,.026*r,metal,.016*r);
  }
  function planet(t){
    const r=R*view[0],x=W*.5+R*view[1],y=center+R*view[2];
    c.save();c.translate(x,y);
    const metal=grad(-r*1.25,r*.4,r*1.25,-r*.4,shiny);
    Sky.light(c,0,-r*.1,r*2.1,'#676fff',.54);
    if(cam!=='globe')base(r,metal);
    const orbit=-.28+.12*sin(t*.31);
    oval(0,0,1.42*r,.38*r,metal,.016*r,orbit,Math.PI,tau);
    oval(0,0,1.126*r,1.126*r,metal,.031*r,0,1.25,5.92);
    c.rotate(.17);
    const night=c.createRadialGradient(-r*.32,-r*.57,.01*r,0,0,r*1.04);
    night.addColorStop(0,'#617094');night.addColorStop(.36,'#23386b');night.addColorStop(.76,'#06123a');night.addColorStop(.96,'#132357');night.addColorStop(1,'#bba0a1');
    oval(0,0,r,r,night);
    const sl=sin(lat),cl=cos(lat),sa=sin(lon),ca=cos(lon);
    arcGrid(r,sl,cl);
    const gold=grad(-r*.55,-r,r*.45,r,['#f4bd68','#fff5c6','#f1bd6c','#ab6f3f','#ffdfa1']);
    c.fillStyle=gold;
    for(let i=0;i<land.length;i+=4){
      const a=land[i],b=land[i+1],d=land[i+2],z0=a*sa+d*ca,z=z0*cl+b*sl;
      if(z<=0)continue;
      const dx=(a*ca-d*sa)*r,dy=(sl*z0-cl*b)*r;
      const size=r*.0155*land[i+3]*(.41+.66*sqrt(z));
      c.fillRect(dx-size*.5,dy-size*.5,size,size)
    }
    const sheen=c.createRadialGradient(-r*.4,-r*.55,0,-r*.4,-r*.55,.54*r);
    sheen.addColorStop(0,'#fff1d846');sheen.addColorStop(1,'#fdc37b00');oval(0,0,r,r,sheen);
    oval(0,0,r,r,metal,.01*r);
    const pins=cities.map(([a,b,d])=>{
      const z0=a*sa+d*ca;return [(a*ca-d*sa)*r,(sl*z0-cl*b)*r,z0*cl+b*sl]
    });
    if(pins.every(p=>p[2]>0)){
      const [u,v]=pins,dx=(u[0]+v[0])/2,dy=(u[1]+v[1])/2;
      c.beginPath();c.moveTo(...u.slice(0,2));c.quadraticCurveTo(dx-r*.16,dy-r*.35,v[0],v[1]);c.lineWidth=max(1,r*.011);c.strokeStyle='#fff3a2';c.stroke();
      const k=(t*.47)%1,f=1-k;
      const xx=u[0]*f*f+2*k*f*(dx-r*.16)+v[0]*k*k,yy=u[1]*f*f+2*k*f*(dy-r*.35)+v[1]*k*k;
      Sky.light(c,xx,yy,.1*r,'#ffe4a2',1);oval(xx,yy,.02*r,.02*r,'#fff');
      pins.forEach(([x,y],i)=>{const color=i?'#ff8089':'#ffe479';Sky.light(c,x,y,r*.11,color,.9);oval(x,y,.023*r,.023*r,color);oval(x,y,.013*r,.013*r,'#fffbea')});
      oval(dx,dy,r*(.09+.017*cos(t*2.2)),r*(.09+.017*cos(t*2.2)),'#ffe6bbcc',1)
    }
    c.rotate(-.17);oval(0,0,1.42*r,.38*r,metal,.016*r,orbit,0,Math.PI);
    c.restore();
  }
  function bang(x=rand(.14,.86)*W,y=rand(.19,.51)*H,big=false){
    const b=Sky.newBurst(x,y,min(W,H)*(big?.245:.152),0,colors[Math.floor(random()*4)],big?3:2.24,big,false);
    b.start=time;
    particles.push(b);if(particles.length>7)particles.shift();
    if(!controller)box.playFireworkBurst();
  }
  const rand=(a,b)=>a+(b-a)*random();
  function wave(){
    if(controller)controller.releaseLanternWave();
    lamps=Array.from({length:16},(_,i)=>[rand(.04,.96),rand(0,.35),rand(19,44),rand(0,tau),time+rand(0,1.5)]);
  }
  function finale(){
    if(!celebrating)controller?.launchGrandFinale();
    bang(W*.22,center*.68);bang(W*.78,center*.63);wave();
  }
  function scene(ms){
    if(!active)return;
    frame=requestAnimationFrame(scene);
    if(document.hidden||ms-prev<(reduced.matches?64:30))return;
    const dt=prev?min(.18,(ms-prev)/1000):0;prev=ms;
    time+=dt;const t=reduced.matches?1.7:time;
    c.clearRect(0,0,W,H);
    if(!controller){
      for(let j=0;j<3;j++)view[j]+=(target[j]-view[j])*(reduced.matches?1:min(1,dt*5));
      if(!drag&&!reduced.matches){
        lon+=drift*dt;drift*=Math.exp(-4*dt);
        if(time>manual){lon+=dt*.028*cos(t*.18);lat+=(.02*sin(t*.5)-.1-lat)*dt}
      }
      for(const [x,y,h,p] of stars){
        const a=.58+.4*sin(p+t*.84);
        if(h>1.37)Sky.light(c,x*W,y*H,h*6,'#ffbe58',a*.5);
        c.fillStyle='rgba(255,237,199,'+a+')';c.fillRect(x*W,y*H,h,h)
      }
      if(time>next&&!reduced.matches){
        bang(W*(side%2?.09:.91),center+rand(-.81,.1)*R);
        side++;next=time+((cam==='fireworks'||celebrating) ? .88 : 2.9);
      }
    }
    c.globalCompositeOperation='lighter';
    particles=particles.filter(b=>time-b.start<b.life);
    particles.forEach(b=>Sky.drawBurst(b,c,time));
    c.globalCompositeOperation='source-over';
    if(!controller){
      planet(t);
      const f=cam==='lanterns';
      for(let i=0;i<4;i++){
        let x=[.085,.19,.81,.91][i],y=[.27,-.89,-.74,.33][i];
        if(f&&i===2){x=.78;y=-.05}
        Sky.lantern(c,x*W+5*sin(i+t*.4),center+y*R+9*sin(i+t),R*(f&&i===2?.85:i%3?.16:.31),t*.5,.24,.07*sin(i+t),t+i,f&&i===2);
      }
    }
    if(!reduced.matches){
      lamps=lamps.filter(l=>time-l[4]<6.6);
      for(const [x,y,h,p,start] of lamps){
        const k=(time-start)/6.5;if(k<0)continue;
        Sky.lantern(c,W*x+15*cos(t+p),H*(.79+y-1.3*k),h*(1-.45*k),t+p,.34,.11*cos(t+p),t+p);
      }
    }
  }
  function preset(mode){
    cam=mode;target=presets[mode];
    $$('[data-cam]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.cam===mode)));
    if(mode==='globe'||mode==='hero'){lon=108.3*rad;lat=-.085;drift=0}
    controller?.setCameraPreset(mode);
  }
  $$('[data-cam]').forEach(b=>b.onclick=()=>{
    preset(b.dataset.cam);
    if(cam==='fireworks')finale();
    if(cam==='lanterns')wave()
  });
  function toggleDock(){
    const tools=$('#sceneTools');tools.hidden=!tools.hidden;
    $('#collapse').setAttribute('aria-expanded',String(!tools.hidden));
    $('#collapse span').textContent=tools.hidden?'Tampilkan kontrol':'Sembunyikan kontrol';
    resize();
  }
  function fire(){
    controller?.launchFirework();
    bang(rand(.22,.78)*W,center-.55*R,random()>.55)
  }
  $('#collapse').onclick=toggleDock;$('#waveButton').onclick=wave;$('#burstButton').onclick=fire;
  function finishCelebration(){
    clearTimeout(closing);
    celebrating=false;
    controller?.setCelebrationMode(false);
  }
  function newYear(){
    if(!active||celebrating)return;
    resize();
    celebrating=true;
    controller?.setCelebrationMode(true);
    finale();bang(W*.5,center,true);
    closing=setTimeout(finishCelebration,10000);
  }
  window.addEventListener('keydown',e=>{
    if(!active||e.metaKey||e.ctrlKey||e.altKey)return;
    if(e.key.toLowerCase()==='h')toggleDock();
    if(e.code==='Space'&&!e.target.closest('button,a,input,textarea')){e.preventDefault();fire()}
  });
  canvas.addEventListener('pointerdown',e=>{
    canvas.setPointerCapture(e.pointerId);
    drag={x:e.clientX,y:e.clientY,px:e.clientX,py:e.clientY,moved:false};
  });
  canvas.addEventListener('pointermove',e=>{
    if(!drag)return;
    const dx=e.clientX-drag.px,dy=e.clientY-drag.py;
    if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>5)drag.moved=true;
    lon-=dx*.009;lat=max(-1.25,min(1.25,lat+dy*.008));
    drift=max(-3,min(3,-dx*.27));manual=time+3.5;drag.px=e.clientX;drag.py=e.clientY;
  });
  canvas.addEventListener('pointerup',e=>{if(drag&&!drag.moved)bang(e.offsetX,e.offsetY);drag=null});
  canvas.addEventListener('lostpointercapture',()=>{drag=null});
  window.addEventListener('resize',resize);
  function fallback(){
    const old=controller;controller=null;mount.hidden=true;
    canvas.style.pointerEvents='';
    if(old)try{old.dispose()}catch{}
    mount.replaceChildren();
  }
  async function webGL(){
    if(attempted||reduced.matches)return;
    attempted=true;
    try{
      if(!window.WebGL2RenderingContext)return;
      const test=document.createElement('canvas').getContext('webgl2');
      if(!test)return;
      test.getExtension('WEBGL_lose_context')?.loseContext();
      const mod=await import('./world.mjs');
      if(!active){attempted=false;return}
      mount.hidden=false;
      controller=mod.createNewYearScene(mount,gifts.a,gifts.b,{onFireworkBurst:()=>box.playFireworkBurst(),onWebGLContextLost:()=>setTimeout(fallback,0)});
      canvas.style.pointerEvents='none';
      controller.setCameraPreset(cam);controller.setCelebrationMode(celebrating);
      controller.releaseLanternWave();
    }catch{fallback()}
  }
  function open(send){
    if(active)return;
    active=true;if(!land)makeLand();
    resize();preset('hero');prev=0;time=0;next=2.8;
    particles=[];lamps=[];view=presets.hero.slice();manual=0;
    if(send)preset('lanterns');
    if(!reduced.matches)finale();
    frame=requestAnimationFrame(scene);
    webGL()
  }
  function close(){
    if(!active)return;
    active=false;drag=null;cancelAnimationFrame(frame);finishCelebration();
  }
  return {open,close,newYear};
})();
