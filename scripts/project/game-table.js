import {traceLight,nextAfterVideo,videoAfterTask} from './optics.js';
import {TABLE_SCENES,FRAME_LEVELS as LEVELS,FRAME_BOUNDS,createTableMirrors,moveTableMirror,rotateTableMirror,isFrameTaskSolved,fromCamera} from './table-interaction.js';
const W=1000,H=562.5,wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const VIDEO_NAMES=['Deneye başlıyoruz','İlk yansıma','İki aynayla ışığın yolu','Son ışık düzeneği','Birlikte başardık'];
export async function mountGame({resolveAsset,host=document.body}){
 document.getElementById('isik-oyun')?.remove();
 const root=document.createElement('main');root.id='isik-oyun';root.lang='tr';
 root.innerHTML=`<div class="game-frame">
 <section class="screen cover" data-screen="cover"><div class="cover-copy"><p>HAKAN VE BİLGE İLE</p><h1>Işık Atölyesi</h1><button data-action="start" disabled>Hazırlanıyor…</button><p class="load-error" role="alert" hidden></p></div></section>
 <section class="screen cinema" data-screen="video" hidden><video playsinline preload="metadata" aria-label="Hakan ve Bilge deney videosu"></video><div class="video-hud"><span data-id="video-label"></span><button data-action="pause">Duraklat</button><button data-action="replay">Tekrar izle</button><button data-action="sound-video">Sesi kapat</button></div><div class="gate" hidden><div><h2 data-id="gate-title"></h2><p data-id="gate-text"></p><button data-action="resume">Devam et</button></div></div></section>
 <section class="screen table-scene" data-screen="task" hidden><canvas width="2000" height="1125" tabindex="0" aria-label="Videodaki deney masası. Aynaya tıkla; alttaki açı sürgüsünü veya sol ve sağ okları kullan. Aynayı sürükleyerek de taşıyabilirsin."></canvas><div class="task-toolbar"><span data-id="task-number"></span><div><button data-action="listen">Dinle</button><button data-action="reset">Yeniden</button><button data-action="sound-task">Sesi kapat</button></div></div><div class="table-caption"><p data-id="instruction"></p></div><div class="angle-controls"><span data-id="angle-label"></span><button data-action="rotate-left" aria-label="Aynayı 5 derece sola döndür">↶</button><input data-id="angle" type="range" min="-90" max="90" step="1" aria-label="Seçili aynanın açısı"><button data-action="rotate-right" aria-label="Aynayı 5 derece sağa döndür">↷</button><button data-action="test">Işığı dene</button></div><div class="accessible-table" aria-label="Klavye ile masa kontrolü"></div><p class="sr-only" data-id="status" aria-live="polite"></p><div class="success" hidden><p>Başardın!</p><button data-action="continue">Devam et</button></div></section>
 <section class="screen cover finish" data-screen="finish" hidden><div class="cover-copy"><h1>Birlikte başardık!</h1><button data-action="restart">Yeniden oyna</button></div></section></div>`;
 host.append(root);
 const el=id=>root.querySelector(`[data-id="${id}"]`),action=name=>root.querySelector(`[data-action="${name}"]`),video=root.querySelector('video'),canvas=root.querySelector('canvas'),ctx=canvas.getContext('2d');
 const urls=new Map(),images=new Map(),frozen=new Map(),patchLayers=new Map(),abort=new AbortController();
 const s={screen:'cover',videoIndex:0,taskIndex:0,mirrors:[],selected:0,drag:null,done:false,generation:0,muted:false,beam:0,camera:{zoom:1,cx:500,cy:281.25}};
 let frame=0,voice=null,voiceEnd=null,voiceToken=0;
 const on=(target,type,fn)=>target.addEventListener(type,fn,{signal:abort.signal});
 const asset=name=>{if(!urls.has(name)){const request=Promise.resolve().then(()=>resolveAsset(name));urls.set(name,request);request.catch(()=>urls.delete(name));}return urls.get(name);};
 function show(name){s.screen=name;root.dataset.screen=name;root.querySelectorAll('[data-screen]').forEach(section=>section.hidden=section.dataset.screen!==name);}
 function stopVoice(){voiceToken++;if(voice){voice.pause();voice.onended=null;voice.onerror=null;voice=null;}if(voiceEnd){voiceEnd();voiceEnd=null;}}
 async function speak(name){stopVoice();if(s.muted)return;const token=voiceToken,url=await asset(name);if(token!==voiceToken||s.muted)return;return new Promise(resolve=>{const audio=new Audio(url);voice=audio;voiceEnd=resolve;const end=()=>{if(voice===audio){voice=null;voiceEnd=null;}resolve();};audio.onended=end;audio.onerror=end;audio.play().catch(end);});}
 function mute(){s.muted=!s.muted;video.muted=s.muted;if(s.muted)stopVoice();['sound-video','sound-task'].forEach(name=>action(name).textContent=s.muted?'Sesi aç':'Sesi kapat');}
 function gate(title,text,retry=false){el('gate-title').textContent=title;el('gate-text').textContent=text;action('resume').dataset.retry=String(retry);action('resume').textContent=retry?'Yeniden yükle':'Videoyu sürdür';root.querySelector('.gate').hidden=false;}
 function videoFailure(error){console.error(`Video ${s.videoIndex+1}`,error,video.error);if(error?.name==='NotAllowedError')return gate('Videoyu sürdürelim','Devam etmek için düğmeye tıkla.');const messages={1:'Oynatma kesildi.',2:'Video yüklenemedi.',3:'Video çözümlenemedi.',4:'Video adresi veya biçimi desteklenmiyor.'};gate('Video başlatılamadı',`Video ${s.videoIndex+1}: ${messages[video.error?.code]||error?.message||'Yeniden yüklemeyi dene.'}`,true);}
 async function playVideo(index){
  const generation=++s.generation;cancelAnimationFrame(frame);stopVoice();video.pause();s.videoIndex=index;s.done=false;video.getAnimations().forEach(a=>a.cancel());video.style.transform='';video.style.opacity='';root.querySelector('.video-hud').hidden=false;root.querySelector('.gate').hidden=true;show('video');el('video-label').textContent=`${index+1} / 5 · ${VIDEO_NAMES[index]}`;action('pause').textContent='Duraklat';
  try{const url=await asset(`video${index+1}.mp4`);if(generation!==s.generation)return;video.src=url;video.muted=s.muted;video.load();await video.play();}catch(error){if(generation===s.generation)videoFailure(error);}
 }
 async function afterVideo(){
  if(s.screen!=='video')return;const next=nextAfterVideo(s.videoIndex);if(next.type==='video')return playVideo(next.index);if(next.type==='finish'){++s.generation;stopVoice();return show('finish');}
  const generation=s.generation,index=next.index,scene=TABLE_SCENES[index];
  video.pause();const snapshot=document.createElement('canvas');snapshot.width=video.videoWidth;snapshot.height=video.videoHeight;snapshot.getContext('2d').drawImage(video,0,0);frozen.set(index,snapshot);
  s.taskIndex=index;s.mirrors=createTableMirrors(index);s.camera={zoom:1,cx:500,cy:281.25};s.screen='transition';root.dataset.screen='transition';root.querySelector('.video-hud').hidden=true;
  root.querySelector('.table-scene').hidden=false;['.task-toolbar','.table-caption','.angle-controls','.success','.accessible-table'].forEach(q=>root.querySelector(q).hidden=true);draw(0,false);
  await wait(650);if(generation!==s.generation)return;
  const duration=matchMedia('(prefers-reduced-motion: reduce)').matches?10:1800;
  await new Promise(resolve=>{let start=null;function step(time){if(generation!==s.generation)return resolve();if(start===null)start=time;const t=Math.min(1,(time-start)/duration),ease=t*t*(3-2*t);s.camera={zoom:1+(scene.camera.zoom-1)*ease,cx:500+(scene.camera.cx-500)*ease,cy:281.25+(scene.camera.cy-281.25)*ease};draw(time,false);if(t<1)frame=requestAnimationFrame(step);else resolve();}frame=requestAnimationFrame(step);});
  if(generation===s.generation)enterTask(index);
 }
 function enterTask(index){
  const generation=++s.generation;
  cancelAnimationFrame(frame);stopVoice();s.taskIndex=index;s.mirrors=createTableMirrors(index);s.selected=0;s.drag=null;s.done=false;s.beam=0;s.camera={...TABLE_SCENES[index].camera};
  root.dataset.task=String(index+1);el('task-number').textContent=`${index+1} / 3`;
  el('instruction').textContent='Aynayı seç, açısını ayarla ve ışığı yıldıza ulaştır.';
  root.querySelector('.success').hidden=true;action('reset').disabled=false;root.querySelector('.table-caption').hidden=false;show('task');
  ['.task-toolbar','.angle-controls','.accessible-table'].forEach(q=>root.querySelector(q).hidden=false);
  canvas.focus({preventScroll:true});accessible();rotationControls();tick();wait(600).then(()=>{if(generation===s.generation)speak(LEVELS[index].voice);});
 }
 function selectMirror(index){if(s.done)return;s.selected=index;rotationControls();el('status').textContent=`Ayna ${index+1} seçildi. Açısını ayarlayabilirsin.`;}
 function accessible(){const container=root.querySelector('.accessible-table');container.replaceChildren();s.mirrors.forEach((_,i)=>{const button=document.createElement('button');button.textContent=`Ayna ${i+1} seç`;button.disabled=s.done;on(button,'click',()=>selectMirror(i));container.append(button);});}
 function rotationControls(){const m=s.mirrors[s.selected];el('angle-label').textContent=m?`Ayna ${s.selected+1} · ${m.angle}°`:'Bir ayna seç';el('angle').value=String(m?.angle||0);el('angle').disabled=s.done||!m;['rotate-left','rotate-right','test'].forEach(name=>action(name).disabled=s.done||!m);}
 function rotate(angle){if(s.done||s.screen!=='task'||!s.mirrors[s.selected])return;rotateTableMirror(s.mirrors,s.selected,angle);s.beam=0;rotationControls();}
 function point(e){const r=canvas.getBoundingClientRect();return fromCamera({x:(e.clientX-r.left)/r.width*W,y:(e.clientY-r.top)/r.height*H},s.camera);}
 function hitMirror(p){for(let i=s.mirrors.length-1;i>=0;i--){const m=s.mirrors[i],home=TABLE_SCENES[s.taskIndex].mirrors[i],r=home.rect;if(p.x>=r[0]+m.x-home.x-5&&p.x<=r[0]+r[2]+m.x-home.x+5&&p.y>=r[1]+m.y-home.y-5&&p.y<=r[1]+r[3]+m.y-home.y+5)return i;}return -1;}
 function drop(p){if(s.done||s.selected<0)return;moveTableMirror(LEVELS[s.taskIndex],s.mirrors,s.selected,p);s.drag=null;s.beam=0;rotationControls();}
 on(canvas,'pointerdown',e=>{if(s.screen!=='task'||s.done||e.button!==0)return;e.preventDefault();const p=point(e),index=hitMirror(p);if(index>=0){selectMirror(index);const m=s.mirrors[index];s.drag={index,start:p,original:{...m},offset:{x:p.x-m.x,y:p.y-m.y},moved:false};canvas.setPointerCapture(e.pointerId);canvas.style.cursor='grabbing';}else if(s.selected>=0)drop(p);});
 on(canvas,'pointermove',e=>{const p=point(e),drag=s.drag;if(!drag){canvas.style.cursor=hitMirror(p)>=0?'grab':'default';return;}if(Math.hypot(p.x-drag.start.x,p.y-drag.start.y)>4)drag.moved=true;if(drag.moved){const m=s.mirrors[drag.index];m.x=p.x-drag.offset.x;m.y=p.y-drag.offset.y;m.slot=null;}});
 on(canvas,'pointerup',()=>{const drag=s.drag;if(!drag)return;s.drag=null;canvas.style.cursor='grab';if(drag.moved){const m=s.mirrors[drag.index];drop({x:m.x,y:m.y});}else el('status').textContent='Sola veya sağa döndür. Açı sürgüsünü de kullanabilirsin.';});
 on(canvas,'pointercancel',()=>{if(s.drag)s.mirrors[s.drag.index]=s.drag.original;s.drag=null;canvas.style.cursor='grab';});
 on(canvas,'keydown',e=>{if(e.key==='Escape'){if(s.drag)s.mirrors[s.drag.index]=s.drag.original;s.drag=null;}if((e.key==='ArrowLeft'||e.key==='ArrowRight')&&s.mirrors[s.selected]){e.preventDefault();rotate(s.mirrors[s.selected].angle+(e.key==='ArrowLeft'?-1:1));}});
 function ellipse(x,y,rx,ry,fill){ctx.beginPath();ctx.ellipse(x,y,rx,ry,0,0,Math.PI*2);ctx.fillStyle=fill;ctx.fill();}
 function ray(points,distance){ctx.save();ctx.strokeStyle='#ffe7a3';ctx.shadowColor='#ffd35d';ctx.shadowBlur=14;ctx.lineWidth=3;ctx.lineJoin='round';ctx.beginPath();ctx.moveTo(points[0].x,points[0].y);for(let i=1;i<points.length&&distance>0;i++){const a=points[i-1],b=points[i],length=Math.hypot(b.x-a.x,b.y-a.y),t=Math.min(1,distance/(length||1));ctx.lineTo(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t);distance-=length;}ctx.stroke();ctx.restore();}
 function draw(time,interactive=true){
  const scene=TABLE_SCENES[s.taskIndex],level=LEVELS[s.taskIndex],original=frozen.get(s.taskIndex)||images.get(scene.frame),camera=s.camera;
  ctx.setTransform(2,0,0,2,0,0);ctx.clearRect(0,0,W,H);ctx.save();ctx.translate(W/2,H/2);ctx.scale(camera.zoom,camera.zoom);ctx.translate(-camera.cx,-camera.cy);ctx.drawImage(original,0,0,W,H);
  if(!interactive){ctx.restore();return;}
  const changed=s.mirrors.some((m,i)=>m.angle!==0||m.x!==scene.mirrors[i].x||m.y!==scene.mirrors[i].y);
  if(changed){
   // Only mirror rectangles receive an inpaint patch. All remaining scene pixels
   // (including star, source, table and children) stay from the original frame.
   ctx.drawImage(patchLayers.get(scene.clean),0,0,W,H);
  }
  const result=traceLight(level,s.mirrors,FRAME_BOUNDS);s.beam=Math.min(3000,s.beam+12);ray(result.points,s.beam);
  if(changed)s.mirrors.map((m,i)=>({m,home:scene.mirrors[i]})).sort((a,b)=>a.m.y-b.m.y).forEach(({m,home})=>{
   const base=home.rect[1]+home.rect[3]-8,angle=m.angle*Math.PI/180;
   ctx.save();ctx.translate(m.x-home.x,m.y-home.y);ctx.translate(home.x,base);ctx.transform(Math.max(.25,Math.cos(angle)),0,Math.sin(angle)*.07,1,0,0);ctx.translate(-home.x,-base);
   ctx.beginPath();home.polygon.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();ctx.clip();ctx.drawImage(original,0,0,W,H);ctx.restore();
  });
  if(!s.done&&s.mirrors[s.selected]){
   const m=s.mirrors[s.selected],home=scene.mirrors[s.selected],base=home.rect[1]+home.rect[3]-8+m.y-home.y;
   ctx.save();ctx.strokeStyle='#ffe3a5';ctx.lineWidth=1.5;ctx.beginPath();ctx.ellipse(m.x,base,home.rect[2]*.4,7,0,0,Math.PI*2);ctx.stroke();
   const angle=m.angle*Math.PI/180;ctx.strokeStyle='#8ee4f3';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(m.x-Math.cos(angle)*22,m.y-Math.sin(angle)*22);ctx.lineTo(m.x+Math.cos(angle)*22,m.y+Math.sin(angle)*22);ctx.stroke();ctx.restore();
  }
  if(s.done){ctx.save();const glow=ctx.createRadialGradient(level.target.x,level.target.y,2,level.target.x,level.target.y,45);glow.addColorStop(0,'#ffeaa655');glow.addColorStop(1,'#ffeaa600');ellipse(level.target.x,level.target.y,45,45,glow);ctx.restore();}
  ctx.restore();
 }
 function tick(time=0){if(s.screen!=='task')return;draw(time);frame=requestAnimationFrame(tick);}
 function checkTask(){if(s.done)return;if(isFrameTaskSolved(s.taskIndex,s.mirrors))complete();else{el('instruction').textContent='Işığı tüm aynalardan geçirerek yıldıza yönlendir.';speak('yanlis.wav');}}
 async function complete(){s.done=true;s.drag=null;s.beam=0;action('reset').disabled=true;root.querySelector('.table-caption').hidden=true;root.querySelector('.angle-controls').hidden=true;el('status').textContent='Başardın! Yıldız aydınlandı.';accessible();const generation=s.generation;await wait(1600);if(generation!==s.generation)return;root.querySelector('.success').hidden=false;await speak('basari.wav');if(generation!==s.generation)return;await wait(500);if(generation===s.generation)playVideo(videoAfterTask(s.taskIndex));}
 on(action('rotate-left'),'click',()=>rotate(s.mirrors[s.selected].angle-5));on(action('rotate-right'),'click',()=>rotate(s.mirrors[s.selected].angle+5));on(el('angle'),'input',()=>rotate(Number(el('angle').value)));on(action('test'),'click',checkTask);
 on(action('start'),'click',()=>playVideo(0));on(video,'ended',afterVideo);on(video,'error',()=>{if(s.screen==='video')videoFailure(video.error);});
 on(action('pause'),'click',()=>{if(video.paused)video.play().then(()=>action('pause').textContent='Duraklat').catch(videoFailure);else{video.pause();action('pause').textContent='Devam et';}});on(action('replay'),'click',()=>playVideo(s.videoIndex));
 on(action('resume'),'click',async()=>{if(action('resume').dataset.retry==='true')return playVideo(s.videoIndex);try{await video.play();root.querySelector('.gate').hidden=true;}catch(error){videoFailure(error);}});
 ['sound-video','sound-task'].forEach(name=>on(action(name),'click',mute));on(action('listen'),'click',()=>{if(!s.done)speak(LEVELS[s.taskIndex].voice);});on(action('reset'),'click',()=>{if(!s.done)enterTask(s.taskIndex);});on(action('continue'),'click',()=>{if(s.done)playVideo(videoAfterTask(s.taskIndex));});on(action('restart'),'click',()=>{++s.generation;stopVoice();video.pause();show('cover');});
 on(document,'visibilitychange',()=>{if(document.hidden){if(s.screen==='video'&&!video.paused){video.pause();action('pause').textContent='Devam et';}stopVoice();}});
 function makePatchLayer(scene){
  const layer=document.createElement('canvas');layer.width=2000;layer.height=1125;const c=layer.getContext('2d');c.setTransform(2,0,0,2,0,0);
  // Feather inside the bounded mirror areas; there is no rectangular hard seam
  // and no generated image is ever drawn over the rest of the original frame.
  c.save();c.beginPath();scene.mirrors.forEach(home=>c.rect(...home.rect));c.clip();c.filter='blur(4px)';c.fillStyle='white';
  scene.mirrors.forEach(home=>{const [x,y,w,h]=home.rect;c.fillRect(x+4,y+4,w-8,h-8);});c.restore();
  c.globalCompositeOperation='source-in';c.drawImage(images.get(scene.clean),0,0,W,H);return layer;
 }
 try{const names=['baslangic.png','bitis.png',...TABLE_SCENES.flatMap(scene=>[scene.frame,scene.clean])];await Promise.all(names.map(async name=>{const image=new Image();image.src=await asset(name);await image.decode();images.set(name,image);}));TABLE_SCENES.forEach(scene=>patchLayers.set(scene.clean,makePatchLayer(scene)));root.querySelector('[data-screen="cover"]').style.backgroundImage=`url("${await asset('baslangic.png')}")`;root.querySelector('[data-screen="finish"]').style.backgroundImage=`url("${await asset('bitis.png')}")`;action('start').disabled=false;action('start').textContent='Başla';show('cover');}catch(error){console.error(error);const message=root.querySelector('.load-error');message.hidden=false;message.textContent='Görseller yüklenemedi: '+error.message;}
 return{dispose(){++s.generation;abort.abort();stopVoice();video.pause();cancelAnimationFrame(frame);root.remove();}};
}
