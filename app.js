const $=q=>document.querySelector(q);
const nav=$('nav'),btn=$('#toggle');
function menu(open){
 nav.classList.toggle('open',open);
 btn.setAttribute('aria-expanded',open);
 btn.textContent=open?'Zamknij':'Menu';
}
btn.onclick=()=>menu(!nav.classList.contains('open'));
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&nav.classList.contains('open')){menu(false);btn.focus()}});
document.addEventListener('click',e=>{if(!e.target.closest('header'))menu(false)});
document.querySelectorAll('.switch button').forEach((button,i,buttons)=>button.onclick=()=>{
 $('#portfolio').classList.toggle('list',i===1);
 buttons.forEach(b=>b.setAttribute('aria-pressed',b===button));
});
const modal=$('dialog');
if(modal){
 const photos=[...document.querySelectorAll('.gallery a')];
 let index=0;
 function show(n){
  index=(n+photos.length)%photos.length;
  $('dialog img').src=photos[index].href;
  $('dialog img').alt=photos[index].querySelector('img').alt;
  $('dialog span').textContent=(index+1)+' / '+photos.length;
 }
 photos.forEach((a,i)=>a.onclick=e=>{e.preventDefault();show(i);modal.showModal()});
 $('dialog>button').onclick=()=>modal.close();
 if(photos.length===1)$('dialog div').style.display='none';
 $('dialog div button:first-child').onclick=()=>show(index-1);
 $('dialog div button:last-child').onclick=()=>show(index+1);
 modal.onkeydown=e=>{if(e.key==='ArrowRight')show(index+1);if(e.key==='ArrowLeft')show(index-1)};
 modal.onclick=e=>{if(e.target===modal)modal.close()};
}
const form = $('#formularz');
if(form){
 const topic = form.elements.topic;
 const service = new URLSearchParams(location.search).get('usluga');
 if([...topic.options].some(option=>option.value===service))topic.value=service;
 const subject=()=>topic.selectedOptions[0].textContent;
 const body=()=>form.elements.message.value.trim()+'\n\n'+form.elements.person.value.trim()+'\nKontakt: '+form.elements.reply.value.trim();
 const submit=form.querySelector('button.action');
 const endpoint=form.dataset.api;
 let online=false;
 const request=async options=>{
   const response=await fetch(endpoint,{...options,signal:AbortSignal.timeout(20000)});
   if(!response.ok)throw Error(response.status);
   return (await response.json()).anway;
 };
 if(endpoint && location.protocol==='https:'){
   request({}).then(state=>{
     if(state!=='ready')return;
     online=true;
     submit.textContent='Wyślij wiadomość';
     $('#mode').textContent='Po wysłaniu wiadomość trafi do biura ANWAY.';
   }).catch(()=>{});
 }
 form.onsubmit=async e=>{
   e.preventDefault();
   if(!form.elements.message.value.trim()){
     $('output').textContent='Wpisz wiadomość.';
     form.elements.message.focus();
     return;
   }
   if(online){
     submit.disabled=true;
     $('output').textContent='Wysyłam…';
     try{
       const state=await request({method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(Object.fromEntries(new FormData(form)))});
       if(state!=='sent')throw Error('mail');
       form.reset();
       $('output').textContent='Dziękuję. Serwer pocztowy przyjął wiadomość.';
     }catch{
       $('output').textContent='Nie udało się potwierdzić wysyłki. Możesz skopiować treść i napisać na biuro@anway.pl.';
     }finally{submit.disabled=false}
     return;
   }
   const mail='mailto:biuro@anway.pl?subject='+encodeURIComponent(subject())+'&body='+encodeURIComponent(body());
   $('output').textContent='Wyślij szkic w programie pocztowym. Jeśli się nie otworzył, skopiuj treść i napisz na biuro@anway.pl.';
   location.href=mail;
 };
 $('#copy').hidden=false;
 $('#copy').onclick=async()=>{
   if(!form.reportValidity())return;
   const content=subject()+'\n\n'+body();
   try{
     await navigator.clipboard.writeText(content);
     $('output').textContent='Skopiowano. Wklej treść do wiadomości na biuro@anway.pl.';
   }catch{
     const box=document.createElement('textarea');
     box.value=content;
     box.readOnly=true;
     $('output').textContent='Skopiuj zaznaczoną treść i wyślij na biuro@anway.pl.';
     $('output').append(box);
     box.select();
   }
 };
}
if(location.protocol.startsWith('http')){
 document.querySelectorAll('a[href$="index.html"]').forEach(a=>a.href=a.href.slice(0,-10));
}
const toc=[...document.querySelectorAll('.reading aside a')];
if(toc.length){
 function updateContents(){
  const current=toc.filter(a=>$(a.hash).getBoundingClientRect().top<innerHeight*.42).pop()||toc[0];
  toc.forEach(a=>a===current?a.setAttribute('aria-current','location'):a.removeAttribute('aria-current'));
 }
 updateContents();
 addEventListener('scroll',updateContents,{passive:true});
}


const scene = $('#scene');
if(scene){
 const panel=$('.scenes');
 const film=$('#film');
 const toggle=$('#odtwarzanie');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)');
 const saveData=!!navigator.connection?.saveData;
 let visible=false, enabled=!reduced.matches && !saveData, first=true;
 film.muted=true;
 function status(playing){
   toggle.classList.toggle('playing',playing);
   toggle.title=playing?'Wstrzymaj film':'Odtwórz film';
   toggle.setAttribute('aria-label',toggle.title);
 }
 function playback(){
   toggle.hidden=!first || !!film.error;
   if(toggle.hidden || !enabled || !visible || document.hidden){
     film.pause();
     return;
   }
   if(!film.hasAttribute('src'))film.src=film.dataset.src;
   film.play().catch(error=>{
     if(error.name==='AbortError')return;
     enabled=false;
     status(false);
   });
 }
 // Reveal the video only when a decoded frame can replace its matching still.
 const reveal=()=>{if(!film.error)film.classList.add('ready')};
 if(film.requestVideoFrameCallback)film.requestVideoFrameCallback(reveal);
 else film.addEventListener('loadeddata',reveal,{once:true});
 film.addEventListener('playing',()=>{
   status(true);
 });
 film.addEventListener('pause',()=>status(false));
 film.addEventListener('error',()=>{
   film.classList.remove('ready');
   toggle.hidden=true;
 });
 toggle.onclick=()=>{
   enabled=film.paused;
   playback();
 };
 reduced.addEventListener('change',()=>{
   enabled=!reduced.matches && !saveData;
   playback();
 });
 document.addEventListener('visibilitychange',playback);
 new IntersectionObserver(([entry])=>{
   visible=entry.isIntersecting;
   playback();
 }).observe(panel);
 const frames=[
  [scene,'Dom w lesie'],
  ['konstrukcja','Stan surowy','Otwarta konstrukcja domu na skraju lasu'],
  ['dom','Dom wśród sosen','Dwukondygnacyjny dom o zmierzchu']
 ];
 let index=0,request=0;
 async function change(step){
   const ticket=++request;
   index=(index+step+frames.length)%frames.length;
   const frame=frames[index];
   if(typeof frame[0]==='string'){
     const img=new Image();
     img.src='media/'+frame[0]+(innerWidth<761?'-760':'')+'.webp';
     img.alt=frame[2];
     frame[0]=img;
   }
   try{await frame[0].decode()}catch{return}
   if(request!==ticket)return;
   first=index===0;
   panel.querySelector('img').replaceWith(frame[0]);
   film.hidden=!first;
   playback();
   panel.style.filter=index?'brightness(.66)':'';
   $('.caption').textContent='Wizualizacja · '+frame[1];
   $('.slide-count span').textContent='0'+(index+1);
   $('.slide-count').style.setProperty('--progress',((index+1)*100/3)+'%');
 }
 document.querySelectorAll('.controls button:not(#odtwarzanie)').forEach((b,i)=>{
   b.hidden=false;
   b.onclick=()=>change(i?1:-1);
 });
 const pictures=[...document.querySelectorAll('.phase')];
 const links=[...document.querySelectorAll('.pips a')];
 const steps=[...document.querySelectorAll('.steps article')];
 let selected=-1,ready=true;
 function highlight(){
   ready=true;
   const offset=matchMedia('(max-width:760px)').matches ? innerHeight*.63 : innerHeight*.5;
   let current=0;
   steps.forEach((a,i)=>{if(a.getBoundingClientRect().top<=offset)current=i});
   if(current===selected)return;
   selected=current;
   pictures.forEach((p,i)=>{
     p.classList.toggle('active',i===current);
     p.setAttribute('aria-hidden',String(i!==current));
   });
   links.forEach((a,i)=>i===current?a.setAttribute('aria-current','step'):a.removeAttribute('aria-current'));
 }
 function schedule(){
   if(ready){ready=false;requestAnimationFrame(highlight)}
 }
 highlight();
 addEventListener('scroll',schedule,{passive:true});
 addEventListener('resize',schedule);
 addEventListener('load',highlight);
 document.fonts.ready.then(highlight);
}
if (modal) {
 const gallery = document.querySelector('.shots .gallery');
  if (gallery && gallery.children.length === 2 && matchMedia('(min-width:761px)').matches) {
  gallery.classList.add('pair');
 } else if (gallery && gallery.children.length > 1) {
  const links = Array.from(gallery.children);
  const strip = document.createElement('div');
  strip.className = 'thumbs';
  function select(index) {
   links.forEach((link,i) => {
    link.hidden = i !== index;
    strip.children[i].setAttribute('aria-pressed',String(i===index));
   });
  }
  links.forEach((link,i) => {
   const button = document.createElement('button');
   const img = link.querySelector('img').cloneNode();
   button.title = img.alt;
   button.append(img);
   button.onclick = () => select(i);
   strip.append(button);
  });
  gallery.after(strip);
  gallery.classList.add('ready');
  let start;
  gallery.addEventListener('touchstart', e => {
   start = e.touches.length === 1 ? e.touches[0] : null;
  }, {passive:true});
  gallery.addEventListener('touchend', e => {
   if (!start) return;
   const dx = e.changedTouches[0].clientX - start.clientX;
   const dy = e.changedTouches[0].clientY - start.clientY;
   start = null;
   if (Math.abs(dx) < Math.max(45, Math.abs(dy)*1.5)) return;
   const index = links.findIndex(link => !link.hidden);
   select((index + (dx < 0 ? 1 : -1) + links.length) % links.length);
  }, {passive:true});
  select(0);
 }
}
