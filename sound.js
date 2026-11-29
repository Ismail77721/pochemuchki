const files={stream:"Вода",rain:"Дождь",wind:"Ветер",thunder:"Гром",boil:"Кипение"};
let prefs, current, label, activeId;
function restore(){if(label)label.textContent=label.dataset.caption;label=null;activeId=null}
export function stopSound(only){
 if(only==="phenomenon"&&activeId==="category")return;
 if(current){current.pause();current=null}restore();
}
export function setVolume(settings){
 prefs=settings;if(!prefs.sound||!prefs.volume){stopSound();silenceClick()}
 if(gain)gain.gain.value=prefs.volume/100;fallback.volume=prefs.volume/100;
 if(current)current.volume=prefs.volume/100;
}
export function play(id, toggle=false, button=null){
 const same=current && activeId===id;stopSound();
 if((toggle&&same)||!prefs.sound||!prefs.volume)return;
 const player=new Audio("assets/"+files[id]+".mp3");current=player;activeId=id;player.volume=prefs.volume/100;
 if(button){label=button;button.dataset.caption=button.textContent;button.textContent="■ Остановить";}
 const finish=()=>{if(current===player){current=null;restore()}};
 player.onended=finish;player.play().catch(finish);
}
// Keep a decoded click buffer. A preloaded audio element covers clients without Web Audio.
const fallback=new Audio("assets/click.wav");
fallback.preload="auto";
let context,buffer,voice,gain;
function silenceClick(){
 if(voice){try{voice.stop()}catch{}voice=null}
 fallback.pause();
}
function resumeAudio(){
 if(context && context.state!=="running")context.resume().catch(()=>{});
}
function clickSound(){
 if(!prefs.sound||!prefs.volume)return;
 silenceClick();
 if(context && buffer && context.state==="running"){
  voice=context.createBufferSource();voice.buffer=buffer;
  gain.gain.value=prefs.volume/100;voice.connect(gain);voice.start();
 }else{
  resumeAudio();fallback.currentTime=0;fallback.volume=prefs.volume/100;
  fallback.play().catch(()=>{});
 }
}
export function setupSound(settings){
 prefs=settings;
 try{
  const AudioEngine=window.AudioContext||window.webkitAudioContext;
  context=new AudioEngine();gain=context.createGain();gain.connect(context.destination);
  fetch("assets/click.wav").then(r=>r.arrayBuffer()).then(bytes=>context.decodeAudioData(bytes)).then(decoded=>{buffer=decoded}).catch(()=>{});
 }catch{}
 document.addEventListener("pointerdown",resumeAudio,{passive:true,capture:true});
 document.addEventListener("keydown",resumeAudio,true);
 document.addEventListener("click",e=>{
  if(e.target.closest("button:not(:disabled),a")&&!e.target.closest('[data-act="phenomenon"]'))clickSound();
 },true);
 const pause=()=>{stopSound();silenceClick()};
 document.addEventListener("visibilitychange",()=>{if(document.hidden)pause()});
 window.addEventListener("app-pause",pause);
}
