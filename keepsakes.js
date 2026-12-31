const Keepsakes = (()=>{
  const $=s=>document.querySelector(s), $$=s=>[...document.querySelectorAll(s)];
  const toast=text=>document.dispatchEvent(new CustomEvent('gift-note',{detail:text}));
  const icon=id=>'<svg class="icon" aria-hidden="true"><use href="#'+id+'"/></svg>';
  const piano=$('#piano'), box=MusicBox.audioEngine;
  let track='Piano', boxPlaying=false;
  function soundState(){
    const playing=boxPlaying||!piano.paused;
    $$('.sound').forEach(b=>{
      b.setAttribute('aria-pressed',String(playing));
      b.setAttribute('aria-label',b.title=playing?'Jeda musik':'Putar musik');
    });
    $('#track').textContent=track;
    $('#track').title='Ganti ke '+(track==='Piano'?'kotak musik':'piano');
    $('#track').setAttribute('aria-label',$('#track').title);
  }
  function stop(){
    boxPlaying=false;
    box.setEnabled(false);piano.pause();soundState();
  }
  function play(){
    if(track==='Piano'){
      piano.volume=.92;
      piano.play().catch(e=>{if(e.name!=='AbortError')toast('Musik belum bisa diputar. Coba lagi, ya.');soundState()});
    }else{
      try{boxPlaying=box.toggle()}catch{boxPlaying=false;box.setEnabled(false);toast('Kotak musik tidak tersedia di browser ini.')}
    }
    soundState();
  }
  function sound(){
    if(!piano.paused||boxPlaying)stop();else play();
  }
  $('#track').onclick=()=>{stop();track=track==='Piano'?'Kotak musik':'Piano';play()};
  ['play','pause','playing'].forEach(type=>piano.addEventListener(type,soundState));
  $$('.sound').forEach(b=>b.onclick=sound);
  soundState();
  const storageKey='langit-kita.hadiah.2027';
  const form=$('#planForm'),add=$('#planAdd'),entry=$('#planText'),month=$('#planMonth'),list=$('#planList');
  const save=$('#planSave'),remove=$('#planRemove'),confirmDelete=$('#planConfirm');
  const months=new Intl.DateTimeFormat('id-ID',{year:'numeric',month:'long',timeZone:'Asia/Jakarta'});
  for(let m=1;m<=12;m++)month.add(new Option(months.format(Date.UTC(2027,m-1,1)),String(m)));
  const done=Object.create(null);
  let extra=[],editing=null;
  const plans=()=>[...extra,...gifts.promises];
  const storageWarning=()=>$$('#plansPanel .saveNote').forEach(el=>el.textContent='Hanya tersimpan selama halaman ini dibuka.');
  function persist(){
    try{localStorage.setItem(storageKey,JSON.stringify({done,extra}));return true}
    catch{storageWarning();return false}
  }
  try{
    const data=JSON.parse(localStorage.getItem(storageKey)||'{}');
    if(Array.isArray(data?.extra)){
      const keys=new Set();
      for(const item of data.extra){
        if(typeof item?.id!=='string'||!/^plan-[a-z0-9-]+$/.test(item.id)||keys.has(item.id))continue;
        if(typeof item.text!=='string'||!item.text.trim()||item.text.length>200)continue;
        if(!Number.isInteger(item.month)||item.month<0||item.month>12)continue;
        keys.add(item.id);
        extra.push({id:item.id,text:item.text,month:item.month});
      }
    }
    for(const p of plans())done[p.id]=data?.done?.[p.id]===true;
  }catch{storageWarning()}
  const timeFmt=new Intl.DateTimeFormat('id-ID',{timeZone:'Asia/Jakarta',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
  const start=Date.parse(gifts.start+'T00:00:00+07:00');
  $('#since').textContent=new Intl.DateTimeFormat('id-ID',{day:'numeric',month:'long',year:'numeric',timeZone:'Asia/Jakarta'}).format(start);
  $$('[data-km]').forEach(el=>el.textContent=gifts.km+' km');
  function tick(){
    if($('#distancePanel').hidden)return;
    const now=new Date();
    $('#dayCount').textContent=Math.max(0,Math.floor((now-start)/86400000));
    $$('.citytime time').forEach(el=>el.textContent=timeFmt.format(now)+' WIB');
  }
  setInterval(tick,1000);
  function count(){
    const all=plans(),total=all.filter(p=>done[p.id]).length,bar=$('#plansPanel progress');
    bar.max=all.length;bar.value=total;
    $('#planCount').textContent=total+' dari '+all.length+' terwujud';
  }
  function drawPlans(){
    list.replaceChildren();
    for(const p of plans()){
      const row=document.createElement('label');row.className='planRow';
      row.innerHTML='<input type="checkbox">'+icon('check')+'<span><small></small></span>';
      const check=row.querySelector('input');
      check.checked=!!done[p.id];
      check.onchange=()=>{done[p.id]=check.checked;persist();count();if(check.checked)box.playChime()};
      row.querySelector('small').textContent=p.season??month.options[p.month].text;
      row.querySelector('span').append(p.text);
      if(p.season){list.append(row);continue}
      const item=document.createElement('div'),edit=document.createElement('button');
      item.className='ourPlan';edit.innerHTML=icon('edit');edit.title='Edit janji';
      edit.setAttribute('aria-label','Edit janji '+p.text);
      edit.onclick=()=>showForm(p);
      item.append(row,edit);list.append(item);
    }
    count();
  }
  function validate(){save.disabled=!entry.value.trim()}
  function showForm(p){
    editing=p;
    entry.value=p?.text||'';month.value=String(p?.month||0);
    $('#planLabel').textContent=p?'Edit janji':'Janji baru';
    save.textContent=p?'Simpan perubahan':'Simpan janji';
    confirmDelete.hidden=true;remove.hidden=!p;
    add.hidden=true;add.setAttribute('aria-expanded','true');form.hidden=false;
    validate();entry.focus({preventScroll:true});
    form.scrollIntoView({block:'nearest'});
  }
  function closeForm(){
    form.hidden=true;add.hidden=false;add.setAttribute('aria-expanded','false');
    editing=null;form.reset();add.focus({preventScroll:true});
    $('#plansPanel').scrollTop=0;
  }
  add.onclick=()=>showForm(null);
  entry.oninput=validate;$('#planCancel').onclick=closeForm;
  remove.onclick=()=>{
    confirmDelete.hidden=false;remove.hidden=true;
    $('#planKeep').focus();confirmDelete.scrollIntoView({block:'nearest'});
  };
  $('#planKeep').onclick=()=>{confirmDelete.hidden=true;remove.hidden=false;remove.focus()};
  function applyPlans(message){
    const stored=persist();
    closeForm();drawPlans();toast(stored?message:'Janji ini cuma tersimpan sementara.');
  }
  $('#planDelete').onclick=()=>{
    if(!editing||confirmDelete.hidden)return;
    extra=extra.filter(p=>p.id!==editing.id);delete done[editing.id];
    applyPlans('Janji dihapus.');
  };
  form.onsubmit=e=>{
    e.preventDefault();
    const text=entry.value.trim();
    if(!text||form.hidden)return;
    const fields={text,month:Number(month.value)};
    if(editing)Object.assign(editing,fields);
    else extra.unshift({id:'plan-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2),...fields});
    applyPlans(editing?'Janji diperbarui.':'Satu lagi janji kita ♡');
    box.playChime();
  };
  drawPlans();
  const image=$('#design'),share=$('#sendCard');
  let selected=-1,rendered=null,nonce=0;
  function choose(index){
    if(index===selected)return;
    selected=index;const card=gifts.cards[index];
    const file='cards/'+card.id, name='2027-'+card.id;
    const requestId=++nonce;rendered=null;share.hidden=true;
    $$('.cardSelect button').forEach((b,i)=>b.setAttribute('aria-pressed',String(index===i)));
    image.alt=card.name+' untuk Sayanggg';
    for(const [el,ext] of [[$('#vector'),'.svg'],[$('#png'),'.png']]){
      el.download=name+ext;el.href=file+ext;
    }
    image.onerror=()=>{image.onerror=null;image.src=file+'.svg'};
    image.src=file+'.png';
    if(navigator.canShare&&navigator.share){
      fetch(image.src).then(r=>r.ok?r.blob():null).then(blob=>{
        if(requestId!==nonce||!blob)return;
        rendered=new File([blob],name+'.png',{type:'image/png'});
        share.hidden=!navigator.canShare({files:[rendered]});
      }).catch(()=>{});
    }
    if(!matchMedia('(prefers-reduced-motion:reduce)').matches)image.animate([{transform:'perspective(700px) rotateY(19deg) scale(.94)',opacity:.4},{transform:'none',opacity:1}],{duration:440,easing:'ease-out'});
  }
  for(const [i,card] of gifts.cards.entries()){
    const b=document.createElement('button');b.textContent=card.name;b.onclick=()=>choose(i);$('.cardSelect').append(b)
  }
  share.onclick=async()=>{if(rendered)try{await navigator.share({files:[rendered],title:'Untuk Sayanggg'})}catch(e){if(e.name!=='AbortError')toast('Coba simpan kartu sebagai PNG.')}};
  let launched=false;
  $('#sendToSky').addEventListener('click',()=>{launched=true});
  function panel(name){
    const room=['world','distance','plans','cards'].includes(name);
    $('#overlay').classList.toggle('inRoom',room);
    $('.dock').hidden=!room;$('#track').hidden=!room;
    $$('.dock button').forEach(b=>{
      if(name===b.dataset.go)b.setAttribute('aria-current','page');
      else b.removeAttribute('aria-current');
    });
    if(name==='world')Orrery.open(launched);else Orrery.close();
    launched=false;
    if(name==='cards')choose(Math.max(0,selected));
    if(name==='distance')tick();
    if(name==='plans'&&!form.hidden)form.scrollIntoView({block:'nearest'});
  }
  return {panel};
})();
