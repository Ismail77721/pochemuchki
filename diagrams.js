const stages=await fetch("./content/diagrams.json").then(r=>{if(!r.ok)throw Error("diagrams");return r.json()});
const controls={
 "SND-25":["Сдвиг фазы","°",0,360,180], "SND-10":["Расстояние до стены","м",1,100,17],
 "LIGHT-05":["Расстояние от источника","м",1,5,1], "TECH-29":["Плечо силы","см",5,50,20],
 "TECH-30":["Площадь большого поршня","см²",2,12,4], "HEAT-22":["Время в комнате","мин",0,60,0],
 "SPACE-39":["Время свободного падения","с",0,3,0], "BYT-23":["Время после отпускания","с",0,2,0]
};
const esc=s=>s.replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;");
export function lessonDiagram(id){
 if(!stages[id])return "";
 const names=stages[id].map(esc),c=controls[id];
 return '<section class="diagram"><h2>Как это устроено</h2><ol class="sequence">'+names.map(x=>'<li>'+x+'</li>').join('')+'</ol><button type="button" class="light stepNext">Разобрать по шагам</button>'+
 (c?'<svg viewBox="0 0 320 130" aria-hidden="true"></svg><label>'+c[0]+' <output></output><input aria-label="'+c[0]+'" type="range" min="'+c[2]+'" max="'+c[3]+'" step="'+(c[1]==="с"?.02:1)+'" value="'+c[4]+'"></label><p class="result"></p>':'')+'</section>';
}
export function mountDiagram(main,id){
 const sequence=main.querySelector(".sequence");if(!sequence)return;
 const next=main.querySelector(".stepNext");let step=-1;
 next.onclick=()=>{const items=Array.from(sequence.children);step=(step+1)%(items.length+1);
 items.forEach((item,i)=>{item.hidden=step<items.length && i>step});
 next.textContent=step===items.length?"Разобрать снова":step===items.length-1?"Вся схема":"Следующий шаг";};
 const c=controls[id];if(!c)return;
 const el=main.querySelector(".diagram"),input=el.querySelector("input"),svg=el.querySelector("svg");
 const circle=(x,y,r,fill)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+fill+'"/>';
 const line=(a,b,x,y,color,width=3)=>'<line x1="'+a+'" y1="'+b+'" x2="'+x+'" y2="'+y+'" stroke="'+color+'" stroke-width="'+width+'"/>';
 const curve=(fn,color)=>'<polyline points="'+Array.from({length:151},(_,i)=>[10+2*i,fn(i)].join(",")).join(" ")+'" fill="none" stroke="'+color+'" stroke-width="3"/>';
 const green="#165342",gold="#b08024",blue="#358fa1";
 function update(){
 let v=Number(input.value),drawing="",msg="";
 switch(id){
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
