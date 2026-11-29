import {nextAfterVideo,videoAfterTask} from './optics.js';
import {fromCamera} from './table-interaction.js';
import {TABLE_SCENES} from './table-interaction.js';
import {LAB_SCENES,createExperiment,traceExperiment,setObjectAngle,objectPoint,objectShape,moveLabObject,normalizeAngle,mirrorOrder,guidedAngle,easyMirrorAngle,surfaceAngle,rotationHandles,rotationFromHandle} from './overhead-lab.js';
import {createLab3D} from './lab-3d.js';
import {needsLandscape,nearestTouchHandle,acceptsPointer} from './mobile-support.js';
const W=1000,H=562.5,wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
const VIDEO_NAMES=['Deneye başlıyoruz','Işığın yönünü değiştir','Yeni bir ışık yolu','Işık atölyesi','Birlikte başardık'];
const mirrorSelection=index=>({type:'mirror',index});
const sameSelection=(a,b)=>a?.type===b?.type&&a?.index===b?.index;

export async function mountGame({resolveAsset,host=document.body}){
 document.getElementById('isik-oyun')?.remove();
 const root=document.createElement('main');root.id='isik-oyun';root.lang='tr';
 root.innerHTML=`<div class="game-frame">
  <section class="screen cover" data-screen="cover"><div class="cover-copy"><p>HAKAN VE BİLGE İLE</p><h1>Işık Atölyesi</h1><button data-action="start" disabled>Hazırlanıyor…</button><p class="load-error" role="alert" hidden></p></div></section>
  <section class="screen cinema" data-screen="video" hidden><video playsinline preload="metadata" aria-label="Hakan ve Bilge deney videosu"></video><div class="video-hud"><span data-id="video-label"></span><button data-action="pause">Duraklat</button><button data-action="replay">Tekrar izle</button><button data-action="sound-video">Sesi kapat</button><button data-fullscreen>Tam ekran</button></div><div class="gate" hidden><div><h2 data-id="gate-title"></h2><p data-id="gate-text"></p><button data-action="resume">Devam et</button></div></div></section>
  <section class="screen table-scene" data-screen="task" hidden>
   <canvas width="2000" height="1125" tabindex="0" aria-label="Deney masası. Aynaları, ışık kaynağını ve yıldızı sürükleyebilirsin. Aynanın üzerinde sağa veya sola sürükleyerek kolayca çevirebilirsin."></canvas>
   <div class="task-toolbar"><span data-id="task-number"></span><div><button data-action="listen">Dinle</button><button data-action="reset">Başlangıç düzeni</button><button data-action="sound-task">Sesi kapat</button><button data-fullscreen>Tam ekran</button></div></div>
   <div class="table-caption"><p data-id="instruction"></p></div>
   <div class="lab-controls"><p class="panel-title">DENEY KONTROLLERİ</p><p data-id="progress" class="mirror-progress" aria-live="polite"></p><button data-action="edit" aria-pressed="false">Düzeneği değiştir</button><p data-id="mode" class="mode-note">Yerler sabit · açılar serbest</p><div class="object-tabs" data-id="objects" aria-label="Deney nesneleri"></div><button data-action="next-mirror">Sonraki ayna →</button><p data-id="mirror-help" class="mode-note"></p><div class="lab-control-row"><span data-id="angle-label"></span><div class="turn-buttons"><button data-action="rotate-left" aria-label="Seçili aynayı sola çevir">↶ Sola</button><button data-action="rotate-right" aria-label="Seçili aynayı sağa çevir">Sağa ↷</button></div><input data-id="angle" type="range" min="-180" max="180" step="0.1" aria-label="Seçili nesnenin açısı"><button data-action="light" aria-pressed="false">Işığı aç</button></div></div>
   <p class="sr-only" data-id="status" aria-live="polite"></p>
   <div class="success" hidden><p>Yıldız aydınlandı!</p><button data-action="continue">Devam et</button></div>
  </section>
  <section class="screen cover finish" data-screen="finish" hidden><div class="cover-copy"><h1>Birlikte başardık!</h1><button data-action="restart">Yeniden oyna</button></div></section>
 </div><section class="rotate-notice" role="dialog" aria-modal="true" aria-labelledby="rotate-title" hidden><div class="rotate-phone" aria-hidden="true"><span>↻</span></div><h2 id="rotate-title">Ekranı yan çevir</h2><p>Deney masası daha rahat görünsün diye<br>telefonunu veya tabletini yatay tut.</p><p class="rotate-progress">Oyunun kaldığı yer korunuyor.</p></section>`;
 host.append(root);
 const el=id=>root.querySelector(`[data-id="${id}"]`),action=name=>root.querySelector(`[data-action="${name}"]`);
 const video=root.querySelector('video'),canvas=root.querySelector('canvas'),ctx=canvas.getContext('2d');
 const abort=new AbortController(),urls=new Map(),images=new Map(),frozen=new Map();
 const s={screen:'cover',task:0,video:0,experiment:null,selection:mirrorSelection(0),drag:null,generation:0,done:false,muted:false,
  camera:{zoom:1,cx:500,cy:H/2},elevation:0,beam:0,hitSince:null,intensity:0,visualAngles:[],visualSource:0,lastTime:0,mobileBlocked:false,resumeVideo:false,pendingNextVideo:null,pointerKind:'mouse'};
 let frame=0,voice=null,voiceEnd=null,voiceToken=0,lab3d=null,repeatDelay=null,repeatTick=null;
 const on=(target,type,fn,options={})=>target.addEventListener(type,fn,{signal:abort.signal,...options});
 const asset=name=>{if(!urls.has(name)){const request=Promise.resolve().then(()=>resolveAsset(name));urls.set(name,request);request.catch(()=>urls.delete(name));}return urls.get(name);};
 function show(name){s.screen=name;root.dataset.screen=name;root.querySelectorAll('[data-screen]').forEach(section=>section.hidden=section.dataset.screen!==name);}
 function stopVoice(){voiceToken++;if(voice){voice.pause();voice.onended=null;voice.onerror=null;voice=null;}if(voiceEnd){voiceEnd();voiceEnd=null;}}
 async function speak(name){stopVoice();if(s.muted||s.mobileBlocked)return;const token=voiceToken,url=await asset(name);if(token!==voiceToken||s.muted||s.mobileBlocked)return;return new Promise(resolve=>{const audio=new Audio(url);voice=audio;voiceEnd=resolve;const end=()=>{if(voice===audio){voice=null;voiceEnd=null;}resolve();};audio.onended=end;audio.onerror=end;audio.play().catch(end);});}
 function mute(){s.muted=!s.muted;video.muted=s.muted;if(s.muted)stopVoice();['sound-video','sound-task'].forEach(name=>action(name).textContent=s.muted?'Sesi aç':'Sesi kapat');}
 function gate(title,text,retry=false){el('gate-title').textContent=title;el('gate-text').textContent=text;action('resume').dataset.retry=String(retry);action('resume').textContent=retry?'Yeniden yükle':'Videoyu sürdür';root.querySelector('.gate').hidden=false;}
 function videoFailure(error){console.error(`Video ${s.video+1}`,error,video.error);if(error?.name==='NotAllowedError')return gate('Videoyu sürdürelim','Devam etmek için düğmeye tıkla.');const messages={1:'Oynatma kesildi.',2:'Video yüklenemedi.',3:'Video çözümlenemedi.',4:'Video adresi veya biçimi desteklenmiyor.'};gate('Video başlatılamadı',`Video ${s.video+1}: ${messages[video.error?.code]||error?.message||'Yeniden yüklemeyi dene.'}`,true);}
 async function playVideo(index){
  const generation=++s.generation;cancelAnimationFrame(frame);stopVoice();video.pause();s.video=index;s.done=false;s.hitSince=null;
  video.getAnimations().forEach(a=>a.cancel());video.style.transform='';video.style.opacity='';root.querySelector('.video-hud').hidden=false;root.querySelector('.gate').hidden=true;show('video');
  el('video-label').textContent=`${index+1} / 5 · ${VIDEO_NAMES[index]}`;action('pause').textContent='Duraklat';
  try{const url=await asset(`video${index+1}.mp4`);if(generation!==s.generation)return;video.src=url;video.muted=s.muted;video.load();if(s.mobileBlocked){s.resumeVideo=true;action('pause').textContent='Devam et';return;}await video.play();}catch(error){if(generation===s.generation)videoFailure(error);}
 }
 async function afterVideo(){
  if(s.screen!=='video')return;const next=nextAfterVideo(s.video);if(next.type==='video')return playVideo(next.index);if(next.type==='finish'){++s.generation;stopVoice();return show('finish');}
  const generation=s.generation,index=next.index,scene=LAB_SCENES[index];video.pause();
  const snapshot=document.createElement('canvas');snapshot.width=video.videoWidth;snapshot.height=video.videoHeight;snapshot.getContext('2d').drawImage(video,0,0);frozen.set(index,snapshot);
  s.task=index;s.experiment=createExperiment(index);s.elevation=0;s.camera={zoom:1,cx:500,cy:H/2};s.screen='transition';root.dataset.screen='transition';root.querySelector('.video-hud').hidden=true;
  root.querySelector('.table-scene').hidden=false;['.task-toolbar','.table-caption','.lab-controls','.success'].forEach(q=>root.querySelector(q).hidden=true);draw(0,false);
  await wait(650);if(generation!==s.generation)return;
  const duration=matchMedia('(prefers-reduced-motion: reduce)').matches?10:1800;
  await new Promise(resolve=>{let start=null;function step(time){if(generation!==s.generation)return resolve();if(start===null)start=time;const t=Math.min(1,(time-start)/duration);s.elevation=t*t*(3-2*t);draw(time,false);if(t<1)frame=requestAnimationFrame(step);else resolve();}frame=requestAnimationFrame(step);});
  if(generation===s.generation)enterTask(index);
 }
 function enterTask(index){
  const generation=++s.generation;cancelAnimationFrame(frame);stopVoice();s.task=index;s.experiment=createExperiment(index);s.elevation=1;s.selection=mirrorSelection(mirrorOrder(index)[0]);s.drag=null;s.done=false;s.beam=0;s.hitSince=null;s.intensity=0;s.camera={...LAB_SCENES[index].camera};s.visualAngles=s.experiment.mirrors.map(m=>m.angle);s.visualSource=s.experiment.sourceAngle;s.lastTime=0;
  el('status').textContent='';root.dataset.task=String(index+1);el('task-number').textContent=`${index+1} / 3`;
  root.querySelector('.success').hidden=true;action('reset').disabled=false;show('task');['.task-toolbar','.table-caption','.lab-controls'].forEach(q=>root.querySelector(q).hidden=false);
  buildSelectors();controls();canvas.focus({preventScroll:true});tick();wait(600).then(()=>{if(generation===s.generation)speak(`gorev${index+1}.wav`);});
 }
 function selections(){return[...s.experiment.mirrors.map((_,index)=>mirrorSelection(index)),{type:'source'},{type:'star'}];}
 function name(selection){return selection.type==='mirror'?`Ayna ${selection.index+1}`:selection.type==='source'?'Işık kaynağı':'Yıldız';}
 function buildSelectors(){el('objects').replaceChildren();selections().forEach(selection=>{const button=document.createElement('button');button.textContent=name(selection);button.dataset.type=selection.type;if(selection.index!==undefined)button.dataset.index=String(selection.index);button.setAttribute('aria-pressed',String(sameSelection(selection,s.selection)));on(button,'click',()=>select(selection));el('objects').append(button);});}
 function select(selection){if(s.done)return;s.selection={...selection};controls();el('status').textContent=`${name(selection)} seçildi. Masada sürükleyebilirsin.`;}
 function currentAngle(){return s.selection.type==='mirror'?s.experiment.mirrors[s.selection.index].angle:s.experiment.sourceAngle;}
 function controls(){
  const rotatable=s.selection.type!=='star',angle=currentAngle();el('angle-label').textContent=rotatable?`${name(s.selection)} · ${Number(angle.toFixed(1))}°`:s.experiment.editing?'Yıldızı masada sürükle':'Yıldız · yer sabit';
  const guided=s.selection.type==='mirror'&&!s.experiment.editing,target=guided?guidedAngle(s.task,s.experiment,s.selection.index):0;
  el('angle').hidden=!rotatable;el('angle').min=guided?'-30':s.selection.type==='mirror'?'-90':'-180';el('angle').max=guided?'30':s.selection.type==='mirror'?'90':'180';el('angle').step='1';el('angle').value=String(guided?surfaceAngle(angle-target):angle);el('angle').disabled=s.done;
  el('mirror-help').textContent=s.selection.type==='mirror'?(guided&&Math.abs(surfaceAngle(angle-target))<.01?'Merkeze hizalandı ✓':'İki uçtaki tutamaçtan tutup çevir.'):'Aynayı seçerek kolayca çevirebilirsin.';
  action('next-mirror').disabled=s.done;action('next-mirror').hidden=s.experiment.mirrors.length<2;
  ['rotate-left','rotate-right'].forEach(key=>{action(key).hidden=!rotatable;action(key).disabled=s.done;});
  action('light').textContent=s.experiment.lightOn?'Işığı kapat':'Işığı aç';action('light').setAttribute('aria-pressed',String(s.experiment.lightOn));action('light').disabled=s.done;
  el('objects').querySelectorAll('button').forEach((button,i)=>{const choice=selections()[i];button.setAttribute('aria-pressed',String(sameSelection(choice,s.selection)));button.disabled=s.done;button.hidden=!s.experiment.editing&&choice.type!=='mirror';});
  action('edit').textContent=s.experiment.editing?'Düzeni sabitle':'Düzeneği değiştir';action('edit').setAttribute('aria-pressed',String(s.experiment.editing));action('edit').disabled=s.done;
  el('mode').textContent=s.experiment.editing?'Taşıma açık · nesneleri sürükle':'Yerler sabit · açılar serbest';
  if(!s.done)el('instruction').textContent=s.experiment.editing?'Aynaları döndürerek kendi ışık yolunu kur.':`Işığı aç. Aynaları sırayla çevir: ${mirrorOrder(s.task).map(i=>i+1).join(' → ')} → yıldız. Yerlerini taşıman gerekmiyor.`;
 }
 function changed(){s.beam=s.experiment.lightOn?4000:0;s.hitSince=null;controls();}
 function rotate(angle){if(s.done||s.screen!=='task'||s.selection.type==='star')return;const requested=Math.round(angle*10)/10,value=s.selection.type==='mirror'?easyMirrorAngle(s.task,s.experiment,s.selection.index,requested):requested;setObjectAngle(s.experiment,s.selection,value);changed();}
 function toggleLight(){if(s.done)return;s.experiment.lightOn=!s.experiment.lightOn;changed();}
 function point(e){const r=canvas.getBoundingClientRect();return lab3d.unproject({x:(e.clientX-r.left)/r.width*W,y:(e.clientY-r.top)/r.height*H})||{x:-1000,y:-1000};}
 function angleHandles(selection=s.selection){if(selection.type==='star'||s.done)return[];const object=objectPoint(s.experiment,selection),angle=selection.type==='mirror'?object.angle:s.experiment.sourceAngle;return rotationHandles(object,angle,selection.type==='mirror');}
 function hitAngleHandle(p){const choices=[s.selection,...selections().filter(x=>x.type==='mirror'&&!sameSelection(x,s.selection))],r=canvas.getBoundingClientRect(),screen=p=>{const q=lab3d.project(p);return{x:q.x*r.width/W,y:q.y*r.height/H};},candidates=choices.flatMap(selection=>angleHandles(selection).map(handle=>({...screen(handle),handle,selection}))),hit=nearestTouchHandle(candidates,screen(p),s.pointerKind==='touch'?28:16);return hit?{...hit.handle,selection:hit.selection}:null;}
 function hitObject(p){return lab3d.pick(lab3d.project(p));}
 on(canvas,'pointerdown',e=>{
    if(s.screen!=='task'||s.done||s.mobileBlocked||e.button!==0||s.drag)return;e.preventDefault();s.pointerKind=e.pointerType||'mouse';canvas.focus({preventScroll:true});const p=point(e),handle=hitAngleHandle(p);
  if(handle){select(handle.selection);s.drag={mode:'rotate',selection:{...s.selection},side:handle.side,originalAngle:currentAngle()};}
  else{const selection=hitObject(p);if(!selection)return;select(selection);if(!s.experiment.editing){if(selection.type!=='mirror')return;s.drag={mode:'surface-rotate',selection:{...selection},startX:e.clientX,originalAngle:currentAngle()};}else{const object=objectPoint(s.experiment,selection);s.drag={mode:'move',selection:{...selection},start:p,original:{...object},offset:{x:p.x-object.x,y:p.y-object.y},moved:false};}}
  s.drag.pointerId=e.pointerId;canvas.setPointerCapture(e.pointerId);canvas.style.cursor='grabbing';s.hitSince=null;
 });
 on(canvas,'pointermove',e=>{
  if(s.mobileBlocked||!acceptsPointer(s.drag,e)||s.screen!=='task')return;const p=point(e),drag=s.drag;if(!drag){s.pointerKind=e.pointerType||'mouse';const handle=hitAngleHandle(p),hit=hitObject(p);canvas.style.cursor=handle?'crosshair':hit?.type==='mirror'&&!s.experiment.editing?'ew-resize':hit?'grab':'default';return;}
  if(drag.mode==='surface-rotate'){rotate(drag.originalAngle+(e.clientX-drag.startX)*.25);return;}
  if(drag.mode==='rotate'){const object=objectPoint(s.experiment,s.selection);rotate(rotationFromHandle(p,object,drag.side));return;}
  if(Math.hypot(p.x-drag.start.x,p.y-drag.start.y)>3)drag.moved=true;
  if(drag.moved){moveLabObject(s.task,s.experiment,drag.selection,{x:p.x-drag.offset.x,y:p.y-drag.offset.y});changed();}
 });
 on(canvas,'pointerup',e=>{if(!s.drag||!acceptsPointer(s.drag,e))return;s.drag=null;canvas.style.cursor='grab';s.hitSince=null;controls();});
 function cancelDrag(){if(!s.drag)return;if(s.drag.mode==='move')Object.assign(objectPoint(s.experiment,s.drag.selection),s.drag.original);else setObjectAngle(s.experiment,s.drag.selection,s.drag.originalAngle);s.drag=null;changed();}
 on(canvas,'pointercancel',e=>{if(acceptsPointer(s.drag,e))cancelDrag();});on(canvas,'lostpointercapture',e=>{if(s.drag&&acceptsPointer(s.drag,e))cancelDrag();});
 on(canvas,'wheel',e=>{if(s.screen!=='task'||s.done||s.selection.type==='star')return;e.preventDefault();rotate(currentAngle()+(e.deltaY<0?1:-1)*(e.altKey?.1:e.shiftKey?5:1));},{passive:false});
 on(canvas,'keydown',e=>{
  if(e.key==='Escape')return cancelDrag();if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)||s.done)return;e.preventDefault();
  if(e.shiftKey||s.selection.type==='star'){const object=objectPoint(s.experiment,s.selection);moveLabObject(s.task,s.experiment,s.selection,{x:object.x+(e.key==='ArrowLeft'?-2:e.key==='ArrowRight'?2:0),y:object.y+(e.key==='ArrowUp'?-2:e.key==='ArrowDown'?2:0)});changed();}
  else if(e.key==='ArrowLeft'||e.key==='ArrowRight')rotate(currentAngle()+(e.key==='ArrowLeft'?-1:1));
 });
 function ray(points,distance){ctx.save();ctx.lineJoin='round';ctx.lineCap='round';for(const [width,color,blur] of [[6,'#ffb93b44',16],[2.8,'#ffeaaa',5],[.8,'#fffce9',0]]){ctx.strokeStyle=color;ctx.shadowColor='#ffdc75';ctx.shadowBlur=blur;ctx.lineWidth=width;ctx.beginPath();ctx.moveTo(points[0].x,points[0].y);let left=distance;for(let i=1;i<points.length&&left>0;i++){const a=points[i-1],b=points[i],length=Math.hypot(b.x-a.x,b.y-a.y),t=Math.min(1,left/(length||1));ctx.lineTo(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t);left-=length;}ctx.stroke();}ctx.restore();}
 function smoothAngle(value,target,dt){return value+normalizeAngle(target-value)*(1-Math.exp(-dt/90));}
 function draw(time,interactive=true){
  const scene=LAB_SCENES[s.task],original=frozen.get(s.task)||images.get(scene.frame),t=interactive?1:s.elevation;
  ctx.setTransform(2,0,0,2,0,0);ctx.fillStyle='#101f2a';ctx.fillRect(0,0,W,H);
  const dt=s.lastTime?Math.min(50,Math.max(1,time-s.lastTime)):16;s.lastTime=time;
  const result=interactive?traceExperiment(s.task,s.experiment):null;
  if(result&&s.experiment.lightOn)s.beam=Math.min(4000,s.beam+dt*2);
  const reached=result&&s.experiment.lightOn&&result.success&&s.beam>=result.length;
  if(interactive)s.intensity+=(Number(reached||s.done)-s.intensity)*(1-Math.exp(-dt/95));
  const render=lab3d.render(s.experiment,t,s.intensity,result&&s.experiment.lightOn?result.points:[],s.beam);
  ctx.save();ctx.beginPath();ctx.roundRect(38*t,67*t,W-234*t,H-127.5*t,18*t);ctx.clip();ctx.drawImage(render,0,0,W,H);ctx.restore();
  if(!interactive){
   // Every mesh stays on the same world coordinate throughout the rise. Only
   // the camera angle, framing and zoom change after the last-frame match.
   ctx.save();ctx.globalAlpha=Math.max(0,1-t/.28);ctx.drawImage(original,0,0,W,H);ctx.restore();return;
  }
  if(s.experiment.lightOn){
   result.mirrorHits.forEach((id,j)=>{const p=lab3d.project(result.points[j+1]);ctx.save();ctx.fillStyle='#fff9da';ctx.shadowColor='#ffdc81';ctx.shadowBlur=12;ctx.beginPath();ctx.arc(p.x,p.y,2.2,0,Math.PI*2);ctx.fill();ctx.restore();});
  }
  s.experiment.mirrors.forEach((m,i)=>{const p=lab3d.project(m,3);ctx.fillStyle=s.experiment.lightOn&&result.used.includes(i)?'#b7f3cb':'#e1e8ed';ctx.textAlign='center';ctx.font='bold 12px Segoe UI';ctx.fillText(`${i+1}${s.experiment.lightOn&&result.used.includes(i)?' ✓':''}`,p.x,p.y+27);});ctx.textAlign='left';
  if(s.intensity>.005){const p=lab3d.project(s.experiment.star),image=images.get('yildiz-parlama.png'),w=185,h=w*image.height/image.width;ctx.save();ctx.globalCompositeOperation='screen';ctx.globalAlpha=s.intensity*(.95+.05*Math.sin(time/170));ctx.drawImage(image,p.x-w/2,p.y-h/2,w,h);ctx.restore();}
  if(!s.done){const handles=angleHandles(),object=objectPoint(s.experiment,s.selection),centre=lab3d.project(object);ctx.save();ctx.strokeStyle='#ffe4a5aa';ctx.lineWidth=1.4;ctx.setLineDash([3,4]);ctx.beginPath();for(let i=0;i<=64;i++){const a=i/64*Math.PI*2,p=lab3d.project({x:object.x+Math.cos(a)*43,y:object.y+Math.sin(a)*43});ctx[i?'lineTo':'moveTo'](p.x,p.y);}ctx.stroke();ctx.setLineDash([]);for(const handle of handles){const p=lab3d.project(handle);ctx.strokeStyle='#b8efff';ctx.beginPath();ctx.moveTo(centre.x,centre.y);ctx.lineTo(p.x,p.y);ctx.stroke();ctx.fillStyle='#eeffff';ctx.beginPath();ctx.arc(p.x,p.y,6,0,Math.PI*2);ctx.fill();}ctx.restore();}
  ctx.fillStyle='#afc6d2';ctx.font='12px Segoe UI';ctx.fillText('IŞIK ATÖLYESİ · DENEY MASASI',52,539);
  el('progress').textContent=`Işık yolundaki aynalar: ${s.experiment.lightOn?result.used.length:0} / ${s.experiment.mirrors.length}`;
  if(!s.done){
   if(reached&&!result.allUsed)el('instruction').textContent=`Yıldız ışık aldı. Görev için ${s.experiment.mirrors.length} aynayı da ışık yoluna kat.`;
   if(result.eligible&&reached&&!s.drag){if(s.hitSince===null)s.hitSince=time;if(time-s.hitSince>=800)complete();}else s.hitSince=null;
  }
 }
 function tick(time=0){if(s.screen!=='task')return;if(!s.mobileBlocked)draw(time);else s.lastTime=0;frame=requestAnimationFrame(tick);}
 async function complete(){
  if(s.done)return;s.done=true;s.drag=null;action('reset').disabled=true;root.querySelector('.table-caption').hidden=true;root.querySelector('.lab-controls').hidden=true;root.querySelector('.success').hidden=false;
  el('status').textContent='Başardın! Yıldız aydınlandı.';const generation=s.generation;await wait(1200);if(generation!==s.generation)return;await speak('basari.wav');if(generation!==s.generation)return;await wait(700);if(generation===s.generation){if(s.mobileBlocked)s.pendingNextVideo=videoAfterTask(s.task);else playVideo(videoAfterTask(s.task));}
 }
 on(action('start'),'click',()=>playVideo(0));on(video,'ended',afterVideo);on(video,'error',()=>{if(s.screen==='video')videoFailure(video.error);});
 on(action('pause'),'click',()=>{if(video.paused)video.play().then(()=>action('pause').textContent='Duraklat').catch(videoFailure);else{video.pause();action('pause').textContent='Devam et';}});on(action('replay'),'click',()=>playVideo(s.video));
 on(action('resume'),'click',async()=>{if(action('resume').dataset.retry==='true')return playVideo(s.video);try{await video.play();root.querySelector('.gate').hidden=true;}catch(error){videoFailure(error);}});
 ['sound-video','sound-task'].forEach(name=>on(action(name),'click',mute));on(action('listen'),'click',()=>{if(!s.done)speak(`gorev${s.task+1}.wav`);});on(action('reset'),'click',()=>{if(!s.done)enterTask(s.task);});
 on(action('rotate-left'),'click',()=>rotate(currentAngle()-3));on(action('rotate-right'),'click',()=>rotate(currentAngle()+3));on(el('angle'),'input',()=>{const base=s.selection.type==='mirror'&&!s.experiment.editing?guidedAngle(s.task,s.experiment,s.selection.index):0;rotate(base+Number(el('angle').value));});on(action('light'),'click',toggleLight);on(action('next-mirror'),'click',()=>{const order=mirrorOrder(s.task),at=order.indexOf(s.selection.index);select(mirrorSelection(order[(at+1)%order.length]));});on(action('edit'),'click',()=>{if(s.done)return;s.experiment.editing=!s.experiment.editing;cancelDrag();if(!s.experiment.editing&&s.selection.type!=='mirror')s.selection=mirrorSelection(mirrorOrder(s.task)[0]);controls();});
 function stopRepeat(){clearTimeout(repeatDelay);clearInterval(repeatTick);repeatDelay=repeatTick=null;}
 function updateMobile(){
  const blocked=needsLandscape(innerWidth,innerHeight),was=s.mobileBlocked;s.mobileBlocked=blocked;
  root.querySelector('.rotate-notice').hidden=!blocked;root.querySelector('.game-frame').inert=blocked;
  if(blocked&&!was){stopRepeat();cancelDrag();s.hitSince=null;stopVoice();if(s.screen==='video'&&!video.paused){s.resumeVideo=true;video.pause();action('pause').textContent='Devam et';}}
  if(!blocked&&was){s.lastTime=0;s.hitSince=null;if(s.pendingNextVideo!==null){const next=s.pendingNextVideo;s.pendingNextVideo=null;s.resumeVideo=false;playVideo(next);}else if(s.resumeVideo&&s.screen==='video'){s.resumeVideo=false;video.play().then(()=>action('pause').textContent='Duraklat').catch(videoFailure);}}
 }
 on(window,'resize',updateMobile);on(window,'orientationchange',updateMobile);updateMobile();
 const viewport=document.querySelector('meta[name="viewport"]');if(viewport&&!viewport.content.includes('viewport-fit'))viewport.content+=', viewport-fit=cover';
 root.querySelectorAll('[data-fullscreen]').forEach(button=>{button.hidden=!root.requestFullscreen;on(button,'click',async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await root.requestFullscreen();}catch(error){el('status').textContent='Tam ekran bu tarayıcıda kullanılamıyor.';}});});
 on(document,'fullscreenchange',()=>{root.querySelectorAll('[data-fullscreen]').forEach(button=>button.textContent=document.fullscreenElement?'Küçült':'Tam ekran');updateMobile();});
 for(const [key,step] of [['rotate-left',-3],['rotate-right',3]]){on(action(key),'pointerdown',e=>{if(e.button!==0||s.done)return;stopRepeat();repeatDelay=setTimeout(()=>{rotate(currentAngle()+step);repeatTick=setInterval(()=>rotate(currentAngle()+step),120);},350);});on(action(key),'pointerleave',stopRepeat);}
 on(window,'pointerup',stopRepeat);on(window,'pointercancel',stopRepeat);on(window,'blur',stopRepeat);
 on(action('continue'),'click',()=>{if(s.done)playVideo(videoAfterTask(s.task));});on(action('restart'),'click',()=>{++s.generation;stopVoice();video.pause();show('cover');});
 on(document,'visibilitychange',()=>{if(document.hidden){if(s.screen==='video'&&!video.paused){video.pause();action('pause').textContent='Devam et';}stopVoice();}});
 try{
  const names=['baslangic.png','bitis.png','yildiz-parlama.png','masa-ustten-v4.png',...LAB_SCENES.map(scene=>scene.frame)];
  await Promise.all(names.map(async name=>{const image=new Image();image.src=await asset(name);await image.decode();images.set(name,image);}));

  root.querySelector('[data-screen="cover"]').style.backgroundImage=`url("${await asset('baslangic.png')}")`;root.querySelector('[data-screen="finish"]').style.backgroundImage=`url("${await asset('bitis.png')}")`;
  lab3d=createLab3D(images.get('masa-ustten-v4.png'));
  action('start').disabled=false;action('start').textContent='Başla';show('cover');
 }catch(error){console.error(error);const message=root.querySelector('.load-error');message.hidden=false;message.textContent='Görseller yüklenemedi: '+error.message;}
 return{dispose(){++s.generation;abort.abort();stopRepeat();stopVoice();video.pause();cancelAnimationFrame(frame);lab3d?.dispose();root.remove();}};
}
