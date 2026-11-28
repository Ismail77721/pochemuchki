const files={category:"Категория",stream:"Вода",rain:"Дождь",wind:"Ветер",thunder:"Гром",boil:"Кипение"};
let prefs, current, label, activeId;
function restore(){if(label)label.textContent=label.dataset.caption;label=null;activeId=null}
export function stopSound(only){
 if(only==="phenomenon"&&activeId==="category")return;
 if(current){current.pause();current=null}restore();
}
export function setVolume(settings){
 prefs=settings;if(!prefs.sound||!prefs.volume)stopSound();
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
export function setupSound(settings){
 prefs=settings;
 document.addEventListener("click",e=>{if(e.target.closest("button:not(:disabled),a")&&!e.target.closest('[data-act="phenomenon"]'))play("category")},true);
 document.addEventListener("visibilitychange",()=>{if(document.hidden)stopSound()});
 window.addEventListener("app-pause",()=>stopSound());
}
