(() => {
  'use strict';
  const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s));
  const dialog=$('#overlay'),piano=$('#piano'),note=$('#note'),home=$('#home');
  const titles={nav:'Menu',clock:'Tahun Baru',story:'Cerita Kita',wish:'Lampion Harapan',letter:'Suratku',world:'Langit',distance:'Jarak kita',plans:'Janji kita',cards:'Kartu tahun baru'};
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let panel='',previous=null,noteTimer,entryTimer,launchTimer,fireTimer;
  function message(text,duration=3000){
    clearTimeout(noteTimer);(dialog.open?dialog:document.body).append(note);note.textContent=text;
    noteTimer=setTimeout(()=>note.textContent='',duration);
  }
  document.addEventListener('gift-note',e=>message(e.detail));
  const paper=$('.paper');
  const needsLetter=new Set($$('.dock [data-go]').map(b=>b.dataset.go));
  let opened=false;
  function revealGifts(){
    opened=true;
    $$('[data-after-letter]').forEach(button=>button.hidden=false);
    const cities=$('.cities');
    cities.disabled=false;
    cities.setAttribute('aria-label','Lihat jarak Banjarnegara dan Jakarta');
  }
  function finishLetter(){
    if(panel!=='letter')return;
    clearTimeout(entryTimer);
    paper.inert=false;
    if(!opened)revealGifts();
  }
  paper.addEventListener('animationend',event=>{
    if(event.target===paper&&event.animationName==='unfold')finishLetter();
  });
  function openPanel(name){
    if(!titles[name])return;
    if(!opened&&needsLetter.has(name))name='letter';
    clearTimeout(entryTimer);clearTimeout(launchTimer);
    if(!dialog.open){previous=document.activeElement;dialog.showModal()}
    panel=name;Sky.panel(name);$('#panelTitle').textContent=titles[name];
    $$('.view').forEach(el=>{el.hidden=el.id!==name+'Panel';el.scrollTop=0});
    Keepsakes.panel(name);
    if(!dialog.contains(document.activeElement)||document.activeElement.closest('[hidden]')||!document.activeElement.closest('.dock'))$('#close').focus({preventScroll:true});
    if(name==='letter'){
      paper.scrollTop=0;paper.inert=true;
      if(reduced.matches)finishLetter();
      else entryTimer=setTimeout(finishLetter,2200);
    }
    if(name==='story')go(0);
    if(name==='wish')restoreWish();
    if(name==='clock')tick();
    message('');
  }
  function closePanel(){
    if(!dialog.open)return;
    clearTimeout(entryTimer);clearTimeout(launchTimer);
    dialog.close();panel='';Sky.panel('');Keepsakes.panel('');message('');
    $$('.view').forEach(v=>v.hidden=true);
    previous?.focus({preventScroll:true});
    if(waiting){waiting=false;celebrate()}
  }
  $$('[data-go]').forEach(b=>b.onclick=()=>openPanel(b.dataset.go));
  $('#close').onclick=closePanel;
  dialog.addEventListener('cancel',e=>{e.preventDefault();closePanel()});
  dialog.addEventListener('click',e=>{if(e.target===dialog || (e.target.id==='letterPanel'&&!$('.paper').inert))closePanel()});
  // Swipe album.
  const memories=[
    ['2022','Waktu masih sekolah','Kamu tahu nggak? Dari 2022 aku udah suka sama kamu. Kalau waktu itu ada yang bilang kita bakal pacaran, kayaknya aku nggak bakal percaya.','0 0','Dua kelinci di ruang kelas sore hari'],
    ['2024','Selepas lulus','Habis lulus, kita jarang banget ngobrol. Sesekali saling sapa, terus udah. Siapa sangka dua tahun kemudian kamu jadi orang yang paling aku kangenin?','100% 0','Dua kelinci bertoga melambaikan tangan'],
    ['13 Agustus 2026','Akhirnya kita jadian','Aku cuma iseng nge-reply IG Story kamu. Eh, tanggal 13 Agustus kita malah resmi jadian. Sampai sekarang aku masih suka senyum kalau ingat awalnya.','0 100%','Kelinci bersyal biru tersenyum melihat ponselnya'],
    ['16 Desember 2026','Pulang dari Bandung','Baru juga pulang, aku udah kangen. Aku suka Bandung, tapi kayaknya yang paling aku kangenin itu bisa jalan di sebelah kamu.','100% 100%','Sepasang kelinci bergandengan di Bandung']
  ];
  const album=$('#album'),dots=$('.dots'),caption=$('#caption');
  let current=0,start=null;
  memories.forEach(([date,, ,crop,alt],i)=>{
    const frame=document.createElement('figure');frame.className='photo';frame.style.setProperty('--crop',crop);
    const image=document.createElement('div');image.className='shot';image.setAttribute('role','img');image.setAttribute('aria-label',alt);
    const label=document.createElement('figcaption');label.textContent=date;
    frame.append(image,label);album.append(frame);
    const dot=document.createElement('button');dot.setAttribute('aria-label',date);dot.onclick=()=>go(i);dots.append(dot);
  });
  function go(i){
    current=Math.max(0,Math.min(i,memories.length-1));
    const last=current===memories.length-1;
    Array.from(album.children).forEach((frame,j)=>{
      const pos=j-current;
      frame.style.setProperty('--pos',pos);
      frame.toggleAttribute('data-center',!pos);
      frame.toggleAttribute('data-far',Math.abs(pos)>1);
      frame.setAttribute('aria-hidden',String(!!pos));
      dots.children[j].setAttribute('aria-current',String(pos===0));
    });
    $('#prev').disabled=current===0;
    $('#storyPanel').classList.toggle('last',last);
    caption.querySelector('h2').textContent=memories[current][1];
    caption.querySelector('p').textContent=memories[current][2];
    if(!reduced.matches)caption.animate([{opacity:.12,transform:'translateY(9px)'},{opacity:1,transform:'translateY(0)'}],{duration:440,easing:'ease-out'});
  }
  $('#prev').onclick=()=>go(current-1);
  $('#next').onclick=()=>go(current+1);
  $('#storyPanel').addEventListener('pointerdown',e=>{
    if(e.target.closest('button'))return;
    start={x:e.clientX,y:e.clientY};
  });
  $('#storyPanel').addEventListener('pointerup',e=>{
    if(!start)return;
    const dx=e.clientX-start.x,dy=e.clientY-start.y;start=null;
    if(Math.abs(dx)>32&&Math.abs(dx)>Math.abs(dy))go(current-Math.sign(dx));
    else if(Math.abs(dx)<8&&e.target.closest('.photo')){
      const f=e.target.closest('.photo'),pos=Number(f.style.getPropertyValue('--pos'));
      if(pos)go(current+pos);
      else if(current<memories.length-1)go(current+1);
    }
  });
  $('#storyPanel').addEventListener('pointercancel',()=>{start=null});
  document.addEventListener('keydown',e=>{
    if(!panel&&e.code==='Space'&&!e.target.closest('button')){e.preventDefault();celebrate()}
    if(panel==='story'&&['ArrowLeft','ArrowRight'].includes(e.key)){
      e.preventDefault();go(current+(e.key==='ArrowLeft'?-1:1));
    }
  });
  // Wishes stay in this browser and never leave it.
  const wish=$('#wishText'),key='langit-kita.wish.2027',submit=$('#wishEntry button');
  let saved='';
  try{saved=localStorage.getItem(key)||''}catch{$('#privacy').textContent='Hanya selama halaman ini dibuka.'}
  function count(){
    $('#length').textContent=wish.value.length+'/240';
    submit.disabled=wish.value.trim().length===0;
  }
  wish.addEventListener('input',count);
  function restoreWish(){
    $('#wishForm').hidden=!!saved;$('#sent').hidden=!saved;
    $('#sent blockquote').textContent=saved;
    $('#wishForm').style.opacity='';
    $('#wishLamp').style.opacity='';
    $('#wishLamp').hidden=!!saved;
    if(!saved)count();
  }
  $('#rewrite').onclick=()=>{
    saved='';try{localStorage.removeItem(key)}catch{}
    wish.value='';restoreWish();Sky.restore();wish.focus();
  };
  $('#wishEntry').onsubmit=e=>{
    e.preventDefault();
    const value=wish.value.trim();
    if(!value||submit.disabled)return;
    wish.blur();saved=value;submit.disabled=true;
    try{localStorage.setItem(key,value)}catch{$('#privacy').textContent='Hanya selama halaman ini dibuka.'}
    const duration=reduced.matches?50:1850;
    $('#wishForm').style.opacity='0';$('#wishForm').animate([{opacity:1},{opacity:0}],{duration:duration*.2});
    Sky.send();
    launchTimer=setTimeout(()=>{
      if(panel!=='wish')return;
      restoreWish();$('#sent').animate([{opacity:0},{opacity:1}],{duration:500});
      $('#rewrite').focus({preventScroll:true});
    },duration);
  };
  function celebrate(){
    closePanel();
    Sky.show();
    home.classList.add('fiesta');clearTimeout(fireTimer);fireTimer=setTimeout(()=>home.classList.remove('fiesta'),reduced.matches?1300:6650);
  }
  $('#play').onclick=celebrate;
  $('#celebrate').onclick=celebrate;
  home.addEventListener('click',e=>{
    if(!e.target.closest('button'))Sky.tap(e.clientX,e.clientY);
  });
  const midnight=Date.parse('2027-01-01T00:00:00+07:00');
  let hasArrived=false,counting=false,waiting=false,lastStamp='';
  const two=n=>String(n).padStart(2,'0');
  function tick(){
    const remaining=Math.max(0,Math.ceil((midnight-Date.now())/1000));
    const stamp=[Math.floor(remaining/3600),Math.floor(remaining/60)%60,remaining%60].map(two);
    const digits=stamp.join(' : ');
    if(digits===lastStamp)return;
    const firstLoad=lastStamp==='';
    lastStamp=digits;
    if(remaining===0){
      if(!hasArrived){
        hasArrived=true;
        $('#clock').classList.add('new');
        $('#clock').setAttribute('aria-label','Rayakan tahun baru 2027');
        $('#clockLabel').textContent='Halo, 2027!';
        $$('#digits, #timer, #timerTitle, .timezone, #skyTimer').forEach(el=>el.hidden=true);
        $('#arrived').hidden=false;
        $('#skyGreeting').hidden=false;
        if(firstLoad)return;
        if(panel==='world')Orrery.newYear();
        else if(panel==='clock'||!panel)celebrate();
        else {waiting=true;message('Selamat tahun baru, Sayanggg ♡',6500)}
      }
      return;
    }
    $('#digits').textContent=digits;
    for(const selector of ['#timer b','#skyTimer b']){
      $$(selector).forEach((b,i)=>{if(b.textContent!==stamp[i])b.textContent=stamp[i]});
    }
    if(remaining<=10&&!panel&&!counting){counting=true;openPanel('clock')}
  }
  tick();
  if(!panel&&new URLSearchParams(location.search).get("autostart")==="1")openPanel("world");
  const interval=setInterval(()=>{tick();if(hasArrived)clearInterval(interval)},250);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)tick()});
})();
