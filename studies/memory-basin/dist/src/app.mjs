import { BasinAudio } from './audio.mjs';
import { WaterField, FixedClock, BasinVoices } from './field.mjs';
import { Ink } from './ink.mjs';
import { Threads } from './threads.mjs';
import { QUIET, VOICES } from './score.mjs';
import { MATERIALS } from './materials.mjs';

const $=selector=>document.querySelector(selector);
const player=$('#player'), mount=$('#surface'), message=$('#message');
const fileInput=$('#file'), sourceSelect=$('#source'), seek=$('#seek');
const field=new WaterField(), voices=new BasinVoices(field), clock=new FixedClock();
const ink=field.ink=new Ink(), threads=field.threads=new Threads();
const audio=new BasinAudio(player);
const state={look:0,memory:true,reply:true,hover:null};
let scene, force=true, drag=null, lastFrame=0;
let noteMessageTimer, frameHandle, buildingFallback=false;
const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
const icon=(node,name)=>node.querySelector('use').setAttribute('href','#i-'+name);
const stamp=time=>{const s=Math.max(0,Math.floor(time||0));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');};
function notify(text) { clearTimeout(noteMessageTimer);message.textContent=text;if(text)noteMessageTimer=setTimeout(()=>message.textContent='',7000); }
function updateTransport() {
  const playing=!player.paused&&!player.ended;
  const label=playing?'Pause sound':audio.source==='bell'?'Play Bell Vault':audio.usingFile?'Play recording':'Play Nocturne';
  for(const button of document.querySelectorAll('.play-action')){
    icon(button,playing?'pause':'play');button.setAttribute('aria-label',label);
    const span=button.querySelector('span');if(span)span.textContent=label;
  }
  const duration=Number.isFinite(player.duration)?player.duration:(audio.usingFile?0:audio.source==='bell'?120:36);
  const now=player.currentTime||0;
  seek.max=duration||1;seek.value=now;seek.disabled=!duration;
  seek.style.setProperty('--fill',(duration?100*now/duration:0)+'%');
  seek.setAttribute('aria-valuetext',stamp(now)+' of '+stamp(duration));
  $('#current').textContent=stamp(now);$('#duration').textContent=stamp(duration);
}
async function playPause(){
  try {await audio.toggle();notify('');}catch(e){notify(e.message||'Playback could not start. Try another sound source.');}
  updateTransport();
}
function clearHistory(){
  field.clear();voices.reset();audio.resetMeter();clock.carry=0;ink.reset();threads.reset();force=true;
}
async function manual(x,z,velocity=.82,angle=-2.33) {
  try {
    await audio.pluck(x,z,velocity);
    voices.strike(x,z,velocity,angle,velocity>.65?.075:.045);
    force=true;
  } catch(e){notify(e.message||'The audio output could not be opened.');}
}
function singleNote(){void manual(-.065,.025,.95,-2.33);}

// Keep the transport-driven score separate from the original, playable glass taps.
function advance(dt,input) {
  voices.tick(dt);
  if(ink.enabled.kick && input?.kick>0)field.deposit(0,0,.50*input.kick,.102);
  ink.advance(input||QUIET,field.halfLife);
  field.advance();
  threads.advance(field,ink);
}
function frame(now) {
  const elapsed=lastFrame?Math.max(0,(now-lastFrame)*.001):1/60;
  lastFrame=now;
  const dt=Math.min(.10,elapsed);
  const wasActive=field.running||ink.running||threads.running;
  let signal=null;
  // When a frame spans several simulation steps, read each intervening
  // waveform in order. Reading the last snapshot four times smears the beat.
  const steps=clock.update(dt,seconds=>{
    signal=audio.sample(seconds,Math.max(0,clock.carry-seconds));
    advance(seconds,signal);
  });
  const dirty=force||(steps>0&&(field.running||ink.running||threads.running||wasActive));
  updateVoices(now,signal);
  if(scene && (dirty||voices.replies.length||force))scene.render({dirty,memory:state.memory,reply:state.reply,hover:state.hover});
  force=false;
  frameHandle=requestAnimationFrame(frame);
}

function wireSurface(){
  const canvas=scene.canvas;
  canvas.setAttribute('aria-hidden','true');
  mount.classList.add('ready');
  canvas.addEventListener('pointerdown',e=>{
    if(drag || (e.pointerType==='mouse'&&e.button!==0))return;
    const point=scene.pick(e.clientX,e.clientY);if(!point)return;
    e.preventDefault();canvas.setPointerCapture(e.pointerId);
    drag={id:e.pointerId,point,lastNote:performance.now(),distance:0};
    state.hover=point;force=true;
    void manual(point.x,point.z,.84,Math.atan2(point.z,point.x));
  });
  canvas.addEventListener('pointermove',e=>{
    const point=scene.pick(e.clientX,e.clientY);
    const wasHovered=!!state.hover;state.hover=e.pointerType==='touch'?null:point;
    canvas.classList.toggle('on-water',!!point);if(wasHovered||point)force=true;
    if(!drag||drag.id!==e.pointerId)return;
    if(!point){drag.point=null;return;}
    if(!drag.point){drag.point=point;return;}
    e.preventDefault();
    const delta=Math.hypot(drag.point.x-point.x,drag.point.z-point.z);
    if(delta<.009)return;
    const steps=Math.min(16,Math.ceil(delta/.029));
    for(let i=1;i<=steps;i++) {
      const u=i/steps;
      field.deposit(drag.point.x+(point.x-drag.point.x)*u,drag.point.z+(point.z-drag.point.z)*u,.13,.039);
    }
    drag.distance+=delta;drag.point=point;
    const now=performance.now();
    if(now-drag.lastNote>145 && drag.distance>.075) {
      void manual(point.x,point.z,clamp(.20+drag.distance*.50,.24,.53),Math.atan2(point.z,point.x));
      drag.lastNote=now;drag.distance=0;
    }
    force=true;
  });
  const end=e=>{if(drag?.id===e.pointerId){drag=null;state.hover=null;force=true;}};
  for(const type of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(type,end);
  canvas.addEventListener('pointerleave',()=>{if(!drag){state.hover=null;force=true;}});
  scene.setMaterial(state.look);
  scene.render({dirty:true,memory:state.memory,reply:state.reply,hover:null});
  force=true;
}
async function useFallback(){
  if(buildingFallback)return;
  buildingFallback=true;
  try {
    scene?.dispose();scene=null;mount.classList.remove('ready');
    const {createCanvasScene}=await import('./canvas-scene.mjs');
    scene=await createCanvasScene(mount,field,voices,()=>{force=true;});
    mount.dataset.renderer='canvas';wireSurface();
  } catch(e) {notify('The live basin could not open on this display. Reload to try again.');}
}
async function openScene(){
  try{
    const canvas=document.createElement('canvas');
    const context=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'});
    if(!context){await useFallback();return;}
    const {createScene}=await import('./scene.mjs');
    scene=await createScene(mount,field,voices,canvas,context,()=>{force=true;},()=>{void useFallback();});
    mount.dataset.renderer='webgl';wireSurface();
  } catch(error){console.warn('Opening the Canvas renderer',error);await useFallback();}
}
void openScene();
new ResizeObserver(()=>{force=true;}).observe(mount);
for(const button of document.querySelectorAll('.play-action'))button.addEventListener('click',playPause);
$('#strike').addEventListener('click',singleNote);$('#focus-strike').addEventListener('click',singleNote);
for(const name of ['play','pause','loadedmetadata','durationchange','timeupdate','seeked','ended'])player.addEventListener(name,updateTransport);
player.addEventListener('seeking',clearHistory);
player.addEventListener('error',()=>notify('This recording could not be played. Choose another sound source.'));
seek.addEventListener('input',()=>{if(Number.isFinite(player.duration)){player.currentTime=Number(seek.value);clearHistory();updateTransport();}});
$('#memory').addEventListener('input',e=>{
  const range=e.currentTarget;
  field.halfLife=Number(range.value);const units=field.halfLife.toFixed(1)+' s';
  $('#memory-value').textContent=units;range.setAttribute('aria-valuetext',units+' half-life');
  range.style.setProperty('--fill',(field.halfLife-Number(range.min))/(Number(range.max)-Number(range.min))*100+'%');
});
for(const [selector,key] of [['#afterimage','memory'],['#sparks','reply']]){
  $(selector).addEventListener('click',e=>{
    state[key]=!state[key];e.currentTarget.setAttribute('aria-checked',String(state[key]));force=true;
  });
}
for(const button of document.querySelectorAll('.swatch')){
  button.addEventListener('click',()=>{
    state.look=Number(button.dataset.look);
    for(const other of document.querySelectorAll('.swatch'))other.setAttribute('aria-pressed',String(button===other));
    $('.poster').src='./assets/'+MATERIALS[state.look].swatch+'.webp';
    scene?.setMaterial(state.look);force=true;
  });
}
$('#mute').addEventListener('click',e=>{
  audio.mute(!audio.muted);
  const button=e.currentTarget,label=audio.muted?'Unmute sound':'Mute sound';
  button.setAttribute('aria-label',label);button.title=label;button.setAttribute('aria-pressed',String(audio.muted));icon(button,audio.muted?'mute':'sound');
});
sourceSelect.addEventListener('change',async()=>{
  if(sourceSelect.value==='load'){
    sourceSelect.value=audio.source;fileInput.click();return;
  }
  const resume=!player.paused;
  audio.select(sourceSelect.value);clearHistory();updateTransport();notify('');
  if(resume)await playPause();
});
fileInput.addEventListener('change',async()=>{
  const file=fileInput.files?.[0];fileInput.value='';if(!file)return;
  const resume=!player.paused;
  try {
    const uploaded=await audio.prepareFile(file);if(!uploaded)return;
    let option=sourceSelect.querySelector('option[value=file]');
    if(!option){option=new Option('','file');sourceSelect.add(option,sourceSelect.options.length-1);}
    option.textContent=uploaded.name;sourceSelect.value='file';
    clearHistory();updateTransport();notify('');
    if(resume)await playPause();
  } catch(e){notify(e.message);}
});
// A/B one visual operation while the recording and stored water continue.
const panel=$('#parts'), parts=Array.from(panel.querySelectorAll('button[data-voice]'));
const openParts=$('#open-parts');
let lastUI=0;
function updateVoices(now,signal){
  if(panel.hidden || now-lastUI<50)return;
  lastUI=now;
  for(const button of parts){
    const k=button.dataset.voice;
    const value=Math.max(signal?.[k]||0,ink[k]);
    button.style.setProperty('--energy',Math.min(1,value*1.25).toFixed(2));
  }
}
openParts.addEventListener('click',()=>{
  panel.hidden=!panel.hidden;
  openParts.setAttribute('aria-expanded',String(!panel.hidden));
  if(!panel.hidden)panel.scrollIntoView({block:'nearest',behavior:'smooth'});
});
function syncVoices(){
  for(const button of parts)button.setAttribute('aria-pressed',String(ink.enabled[button.dataset.voice]));
  $('#all').textContent=VOICES.every(v=>ink.enabled[v])?'Clear voices':'Restore all';
}
for(const button of parts)button.addEventListener('click',()=>{
  const k=button.dataset.voice;
  ink.enabled[k]=!ink.enabled[k];syncVoices();
});
$('#all').addEventListener('click',()=>{
  const value=!VOICES.every(v=>ink.enabled[v]);
  for(const k of VOICES)ink.enabled[k]=value;
  syncVoices();
});
syncVoices();
$('#cue').addEventListener('click',async()=>{
  if(audio.source!=='bell'){audio.select('bell');sourceSelect.value='bell';}
  player.currentTime=38;clearHistory();updateTransport();
  if(player.paused)await playPause();
});
audio.loading.then(()=>{
  if(audio.liveFallback)notify('Using the live mix. The separate part analysis could not load.');
});
const notes=$('#notes');
$('#show-notes').addEventListener('click',()=>notes.showModal());
$('#close-notes').addEventListener('click',()=>notes.close());
notes.addEventListener('click',e=>{if(e.target===notes){const b=notes.getBoundingClientRect();if(e.clientX<b.left||e.clientX>b.right||e.clientY<b.top||e.clientY>b.bottom)notes.close();}});
function focusMode(value){
  document.body.classList.toggle('focus-mode',value);$('.focus-toolbar').hidden=!value;
  (value?$('#exit-focus'):$('#enter-focus')).focus({preventScroll:true});window.scrollTo(0,0);force=true;
}
$('#enter-focus').addEventListener('click',()=>focusMode(true));$('#exit-focus').addEventListener('click',()=>focusMode(false));
document.addEventListener('keydown',e=>{
  if(e.key==='Escape' && document.body.classList.contains('focus-mode')){focusMode(false);return;}
  if(notes.open||e.repeat||e.altKey||e.metaKey||e.ctrlKey||e.target.closest('input,select,button,a,textarea,[contenteditable]'))return;
  if(e.code==='Space'){e.preventDefault();void playPause();}
  if(e.key.toLowerCase()==='n')singleNote();
});
document.addEventListener('visibilitychange',()=>{
  if(document.hidden){cancelAnimationFrame(frameHandle);lastFrame=0;}
  else{clock.carry=0;force=true;cancelAnimationFrame(frameHandle);frameHandle=requestAnimationFrame(frame);}
});
updateTransport();frameHandle=requestAnimationFrame(frame);
