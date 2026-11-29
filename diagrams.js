const controls={
 "LIGHT-19":["Угол падения","°",5,75,40],
 "SND-25":["Сдвиг фазы","°",0,360,180], "SND-10":["Расстояние до стены","м",1,100,17],
 "LIGHT-05":["Расстояние от источника","м",1,5,1], "TECH-29":["Плечо силы","см",5,50,20],
 "TECH-30":["Площадь большого поршня","см²",2,12,4], "HEAT-22":["Время в комнате","мин",0,60,0],
 "SPACE-39":["Время свободного падения","с",0,3,0], "BYT-23":["Время после отпускания","с",0,2,0]
};
const titles={
 "LIGHT-19":"Куда пойдёт отражённый луч?",
 "SND-25":"Сложите две звуковые волны", "SND-10":"Как далеко до эха?",
 "LIGHT-05":"Свет вблизи и вдали", "TECH-29":"Длина ключа и момент силы",
 "TECH-30":"Два поршня", "HEAT-22":"Две бутылки в одной комнате",
 "SPACE-39":"Внутри падающей кабины", "BYT-23":"Куда уходит высота отскока?"
};
export function lessonDiagram(id){
 if(id==="EARTH-03")return '<section class="diagram earth-cut"><h2>Что скрыто под корой?</h2><svg viewBox="0 0 340 165" role="img" aria-label="Поперечный разрез Земли с четырьмя подписанными оболочками"><circle cx="84" cy="82" r="74" fill="#5b6a44"/><circle cx="84" cy="82" r="70" fill="#c87547"/><circle cx="84" cy="82" r="39" fill="#edaa50"/><circle cx="84" cy="82" r="14" fill="#ffdc80"/><g stroke="#523f33" stroke-width="1.3" fill="none"><path d="M126 23 L150 14 H182"/><path d="M124 52 H182"/><path d="M109 85 H182"/><path d="M84 87 L114 121 H182"/></g><g fill="#263e32" font-size="14"><text x="188" y="19">Кора</text><text x="188" y="56">Мантия</text><text x="188" y="90">Внешнее ядро</text><text x="188" y="126">Внутреннее ядро</text></g></svg><p>Внешнее ядро жидкое, внутреннее — твёрдое. Толщина коры на рисунке увеличена, чтобы её можно было разглядеть.</p></section>';
 if(id==="MAT-11")return '<section class="diagram magnet"><h2>Какие полюса смотрят друг на друга?</h2><svg viewBox="0 0 320 132" role="img" aria-label="Полюса магнитов и направления сил"></svg><button type="button" class="light flip">Перевернуть правый магнит</button><label>Расстояние между магнитами<input aria-label="Расстояние между магнитами" type="range" min="0" max="100" value="45"></label><p class="result" aria-live="polite"></p></section>';
 const c=controls[id];if(!c)return "";
 return '<section class="diagram"><h2>'+titles[id]+'</h2><svg viewBox="0 0 320 130" aria-hidden="true"></svg><label>'+c[0]+' <output></output><input aria-label="'+c[0]+'" type="range" min="'+c[2]+'" max="'+c[3]+'" step="'+(c[1]==="с"?.02:1)+'" value="'+c[4]+'"></label><p class="result"></p></section>';
}
function mountMagnets(el){
 const svg=el.querySelector("svg"),gap=el.querySelector("input");let flipped=false;
 function bar(x,northLeft){
  const halves=northLeft?[["N","#ad4437"],["S","#256a96"]]:[["S","#256a96"],["N","#ad4437"]];
  return halves.map(([letter,color],i)=>'<rect x="'+(x+38*i)+'" y="53" width="38" height="37" fill="'+color+'"/><text x="'+(x+19+38*i)+'" y="78" text-anchor="middle" fill="white" font-size="19" font-weight="bold">'+letter+'</text>').join("");
 }
 function arrow(x,direction,length){
  const tip=x+direction*length;
  return '<path d="M'+x+' 35 H'+tip+' m'+(-direction*6)+' -5 l'+(direction*6)+' 5 l'+(-direction*6)+' 5" fill="none" stroke="#245547" stroke-width="3"/>';
 }
 function draw(){
  const t=Number(gap.value)/100,halfGap=10+38*t,left=160-halfGap-76,right=160+halfGap;
  const d=flipped?-1:1,length=34-17*t;
  svg.innerHTML=bar(left,true)+bar(right,!flipped)+arrow(left+38,d,length)+arrow(right+38,-d,length);
  el.querySelector(".result").textContent=(flipped?"Полюса S и S отталкиваются.":"Полюса S и N притягиваются.")+" Стрелки показывают силы. Чем дальше магниты, тем слабее взаимодействие.";
 }
 el.querySelector(".flip").onclick=()=>{flipped=!flipped;draw()};gap.oninput=draw;draw();
}
export function mountDiagram(main,id){
 if(id==="MAT-11"){mountMagnets(main.querySelector(".magnet"));return;}
 const c=controls[id];if(!c)return;
 const el=main.querySelector(".diagram"),input=el.querySelector("input"),svg=el.querySelector("svg");
 const circle=(x,y,r,fill)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'"/>';
 const line=(a,b,x,y,color,width=3)=>'<line x1="'+a+'" y1="'+b+'" x2="'+x+'" y2="'+y+'" stroke="'+color+'" stroke-width="'+width+'"/>';
 const curve=(fn,color)=>'<polyline points="'+Array.from({length:151},(_,i)=>[10+2*i,fn(i)].join(",")).join(" ")+'" fill="none" stroke="'+color+'" stroke-width="3"/>';
 const green="#165342",gold="#b08024",blue="#358fa1";
 function update(){
 let v=Number(input.value),drawing="",msg="";
 switch(id){
 case "LIGHT-19":{
 const angle=v*Math.PI/180,x=102*Math.sin(angle),y=102*Math.cos(angle);
 drawing=line(20,114,300,114,blue,7)+'<path d="M160 6 V109" stroke="#789582" stroke-dasharray="4 4"/>'+line(160-x,109-y,160,109,gold)+line(160,109,160+x,109-y,green);
 const arrow=(x,y,dx,dy,color)=>line(x,y,x-8*dx+4*dy,y-8*dy-4*dx,color)+line(x,y,x-8*dx-4*dy,y-8*dy+4*dx,color);
 drawing+=arrow(160-x/2,109-y/2,x/102,y/102,gold)+arrow(160+x/2,109-y/2,x/102,-y/102,green);
 msg="Золотистый луч падает на зеркало, зелёный показывает путь после отражения. Оба угла отсчитывают от пунктира. Сейчас каждый равен "+v+"°.";break;}
 case "SND-25":{
 const angle=v*Math.PI/180;const w=i=>i*.085;
 drawing=curve(i=>32-17*Math.sin(w(i)),green)+curve(i=>65-17*Math.sin(w(i)+angle),gold)+curve(i=>102-11*(Math.sin(w(i))+Math.sin(w(i)+angle)),blue);
 msg="Верхние линии — две волны равной амплитуды, нижняя — их сумма. Амплитуда суммы в одной точке — "+Math.round(Math.abs(2*Math.cos(angle/2))*100)+"% от исходной.";break;}
 case "SND-10":{const x=48+2.35*v;drawing=line(x,10,x,115,gold,9)+line(25,48,x,48,green)+line(x,80,25,80,blue)+circle(25,65,10,green);msg="До стены и обратно — "+2*v+" м. При скорости 340 м/с задержка эха — "+(2*v/340).toFixed(3)+" с.";break;}
 case "LIGHT-05":{const x=50+v*47;drawing=circle(30,65,10,gold)+line(30,65,300,8,gold)+line(30,65,300,122,gold)+line(x,65-v*7,x,65+v*7,green,6);msg="Освещённость от точечного источника — "+Math.round(100/v**2)+"% от уровня на расстоянии 1 м.";break;}
 case "TECH-29":{const x=40+v*5;drawing=line(40,80,x,80,green,9)+circle(40,80,10,gold)+line(x,15,x,71,blue,5)+line(x-8,60,x,71,blue)+line(x+8,60,x,71,blue);msg="При силе 10 Н поперёк ключа момент равен "+(v/10).toLocaleString("ru")+" Н·м.";break;}
 case "TECH-30":{drawing=line(35,72,78,72,gold,8)+line(160-v*4,55,160+v*4,55,green,8)+line(52,86,52,116,blue,5)+line(160,115,160,68,blue,5);msg="В идеальной модели на поршне площадью 1 см² действует сила 1 Н. На большом поршне сила "+v+" Н, его ход в "+v+" раз меньше.";break;}
 case "HEAT-22":{const temp=(t,rate)=>22-17*Math.exp(-t/rate);drawing=curve(i=>115-4*temp(i*.4,20),gold)+curve(i=>115-4*temp(i*.4,60),blue)+line(10+5*v,8,10+5*v,115,green);msg="Пример при 22 °C в комнате. Бутылка без одеяла — "+temp(v,20).toFixed(1)+" °C, под одеялом — "+temp(v,60).toFixed(1)+" °C. Обе начали с 5 °C.";break;}
 case "SPACE-39":{const y=18+8*v*v;drawing=line(45,y+25,270,y+25,green,6)+circle(130,y,8,gold);msg="В локальной модели свободного падения предмет и кабина получают одинаковое ускорение. Расстояние между ними сохраняется.";break;}
 case "BYT-23":{let t=v,h=1,dt=Math.sqrt(2/9.8);
 if(t<=dt)h=1-4.9*t*t;else{t-=dt;let speed=.75*9.8*dt;while(t>2*speed/9.8&&speed>.01){t-=2*speed/9.8;speed*=.75}h=Math.max(0,speed*t-4.9*t*t);}
 drawing=line(20,110,300,110,green)+circle(160,99-h*80,10,gold);msg="Высота нижней точки мяча — "+Math.round(h*100)+" см. Начальная высота 1 м; после удара возвращается часть энергии.";break;}
 }
 svg.innerHTML=drawing;el.querySelector("output").textContent=v.toLocaleString("ru")+" "+c[1];el.querySelector(".result").textContent=msg;
 }
 input.oninput=update;update();
}
