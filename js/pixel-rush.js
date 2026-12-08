
import * as THREE from "three";
const $=id=>document.getElementById(id), screens=["home","modes","garage","race","results"], key="mm_pixel_rush_save";
const base={coins:650,owned:["street"],selected:"street",wins:0,best:0,champ:0,up:{engine:0,grip:0,nitro:0}};
let save;try{save={...base,...JSON.parse(localStorage.getItem(key)||"{}")};save.up={...base.up,...(save.up||{})}}catch{save={...base,up:{...base.up}}}
const cars=[
{id:"street",name:"STREET GT",type:"BALANCED STREET RACER",price:0,color:0xe94f42,speed:66,accel:67,handling:72,top:215},
{id:"viper",name:"VIPER XR",type:"AGGRESSIVE TRACK COUPE",price:900,color:0x28a9d9,speed:82,accel:75,handling:62,top:248},
{id:"phantom",name:"PHANTOM R",type:"MIDNIGHT PERFORMANCE",price:1450,color:0x8e78e8,speed:78,accel:88,handling:80,top:242},
{id:"apex",name:"APEX GT-R",type:"PRO CIRCUIT MACHINE",price:2300,color:0xf2bd42,speed:92,accel:87,handling:88,top:278},
{id:"volt",name:"VOLT E-ONE",type:"ELECTRIC HYPER RACER",price:3200,color:0x53d5a6,speed:96,accel:98,handling:90,top:292},
{id:"royal",name:"ROYAL VELOCITY",type:"ULTIMATE GRAND TOURER",price:5000,color:0xe9e8f3,speed:100,accel:96,handling:98,top:310}];
const tracks=[
{name:"NEON CITY",sky:0x172d4b,ground:0x18212b,road:0x343b48,edge:0x26d4e5,city:true},
{name:"DUST VALLEY",sky:0xe6a66e,ground:0x9d7048,road:0x49413b,edge:0xf5c16c,desert:true},
{name:"ALPINE PASS",sky:0x8cb9d2,ground:0x526d65,road:0x343c43,edge:0xe4f3ff},
{name:"COASTLINE",sky:0x63b8d3,ground:0x318b78,road:0x454e53,edge:0xffe3a1},
{name:"NIGHT CIRCUIT",sky:0x10162d,ground:0x111725,road:0x252b39,edge:0xb28aff,city:true}];
let mode="championship",preview=save.selected,scene,camera,renderer,player,world,clock,raf,race,keys={},touch={};
function persist(){localStorage.setItem(key,JSON.stringify(save));$("coins").textContent=save.coins.toLocaleString()}
function show(id){screens.forEach(s=>$(s).classList.toggle("active",s===id));window.scrollTo(0,0)}
document.querySelectorAll("[data-show]").forEach(b=>b.onclick=()=>{if(b.dataset.show==="garage")renderGarage();show(b.dataset.show)});
$("coins").textContent=save.coins.toLocaleString();$("wins").textContent=save.wins;$("carCount").textContent=save.owned.length;$("bestTime").textContent=save.best?fmt(save.best):"--:--";
function car(id){return cars.find(c=>c.id===id)||cars[0]}
function fmt(t){return String(Math.floor(t/60)).padStart(2,"0")+":"+((t%60).toFixed(1)).padStart(4,"0")}
function renderGarage(){
 const c=car(preview),owned=save.owned.includes(c.id);
 $("carName").textContent=c.name;$("carType").textContent=c.type;$("carPrice").textContent=owned?(save.selected===c.id?"SELECTED":"OWNED"):c.price+" ✦";
 $("selectCar").textContent=owned?(save.selected===c.id?"CURRENT CAR":"SELECT CAR"):"BUY · "+c.price+" ✦";$("selectCar").disabled=!owned&&save.coins<c.price;
 $("garageVehicle").style.background=`linear-gradient(160deg,#fff,${new THREE.Color(c.color).getStyle()} 48%,#18202e)`;
 $("speedStat").style.width=c.speed+"%";$("accelStat").style.width=c.accel+"%";$("handlingStat").style.width=c.handling+"%";
 $("carList").innerHTML=cars.map(v=>`<button class="car-option ${v.id===preview?"selected":""}" data-car="${v.id}"><b>${v.name}</b><small>${save.owned.includes(v.id)?"OWNED":v.price.toLocaleString()+" ✦"}</small></button>`).join("");
 document.querySelectorAll("[data-car]").forEach(b=>b.onclick=()=>{preview=b.dataset.car;renderGarage()});
 ["engine","grip","nitro"].forEach(k=>{$(k+"Level").textContent="LV "+save.up[k];$(k+"Cost").textContent=(k==="engine"?250:k==="grip"?200:300)*(save.up[k]+1)});
}
$("selectCar").onclick=()=>{const c=car(preview);if(!save.owned.includes(c.id)){if(save.coins<c.price)return;save.coins-=c.price;save.owned.push(c.id)}save.selected=c.id;persist();renderGarage();$("carCount").textContent=save.owned.length};
document.querySelectorAll("[data-upgrade]").forEach(b=>b.onclick=()=>{const k=b.dataset.upgrade,cost=(k==="engine"?250:k==="grip"?200:300)*(save.up[k]+1);if(save.coins<cost||save.up[k]>=5)return;save.coins-=cost;save.up[k]++;persist();renderGarage()});
document.querySelectorAll("[data-mode]").forEach(b=>b.onclick=()=>{mode=b.dataset.mode;document.querySelectorAll("[data-mode]").forEach(x=>x.classList.toggle("selected",x===b))});
$("startRace").onclick=startRace;
function mat(color,rough=.65,metal=0){return new THREE.MeshStandardMaterial({color,roughness:rough,metalness:metal})}
function box(p,w,h,d,x,y,z,m){const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);p.add(o);return o}
function makeCar(color){
 const g=new THREE.Group(),paint=mat(color,.28,.5),glass=mat(0x162d43,.15,.4),rubber=mat(0x090c11,.8);
 box(g,1.75,.48,3.55,0,.62,0,paint);box(g,1.35,.58,1.72,0,1.08,-.18,glass);box(g,1.25,.12,1.55,0,1.39,-.18,paint);
 box(g,1.55,.16,.72,0,.83,1.45,paint);
 for(const x of [-.94,.94])for(const z of [-1.08,1.08]){let w=new THREE.Mesh(new THREE.CylinderGeometry(.39,.39,.23,16),rubber);w.rotation.z=Math.PI/2;w.position.set(x,.42,z);g.add(w);let hub=new THREE.Mesh(new THREE.CylinderGeometry(.17,.17,.24,12),mat(0x9aa9b9,.3,.8));hub.rotation.z=Math.PI/2;hub.position.copy(w.position);g.add(hub)}
 for(const x of [-.57,.57]){box(g,.35,.13,.08,x,.66,1.79,mat(0xf7f5df));box(g,.34,.12,.08,x,.62,-1.8,mat(0xff352b))}
 return g;
}
function buildWorld(){
 const t=tracks[race.track];scene.background=new THREE.Color(t.sky);scene.fog=new THREE.Fog(t.sky,55,220);
 scene.add(new THREE.HemisphereLight(0xd9efff,t.ground,1.2));let sun=new THREE.DirectionalLight(0xffffff,1.8);sun.position.set(-8,18,10);scene.add(sun);
 let floor=new THREE.Mesh(new THREE.PlaneGeometry(500,500),mat(t.ground,1));floor.rotation.x=-Math.PI/2;floor.position.y=-.15;scene.add(floor);
 world=new THREE.Group();scene.add(world);box(world,13,.16,440,0,-.03,-180,mat(t.road));
 for(const s of [-1,1]){box(world,.65,.2,440,s*6.8,.02,-180,mat(t.edge));box(world,.13,.04,440,s*5.8,.08,-180,mat(0xf4f5e8))}
 for(let z=-10;z>-430;z-=18){box(world,.13,.025,7,0,.075,z,mat(0xf7f7ee));for(const s of [-1,1]){
 if(t.city){let h=5+Math.random()*14,w=3+Math.random()*3;let b=box(world,w,h,w,s*(11+Math.random()*8),h/2,z,mat(0x263d58));for(let y=1.5;y<h-1;y+=2.3)box(world,.35,.5,.04,b.position.x,y,z+w/2+.03,mat(t.sky===0x10162d?0x9d82ff:0x58c6d6))}
 else{let trunk=box(world,.35,2,.35,s*(10+Math.random()*8),.9,z,mat(0x795237));let crown=new THREE.Mesh(new THREE.ConeGeometry(t.desert?2.1:2.7,t.desert?3.3:5,7),mat(t.desert?0x9b633a:0x486c64));crown.position.set(trunk.position.x,3.3,z);world.add(crown)}
 }}
}
function startRace(){
 show("race");const laps=mode==="free"?0:mode==="time"?1:3;
 race={mode,track:mode==="free"?3:mode==="time"?4:mode==="championship"?save.champ%tracks.length:Math.floor(Math.random()*tracks.length),laps,lap:1,time:0,speed:0,x:0,vx:0,nitro:100,progress:0,count:3,countT:0,paused:false,done:false,coins:0,rivals:[],obstacles:[]};
 $("modeLabel").textContent=mode.toUpperCase();$("trackLabel").textContent=tracks[race.track].name;$("countdown").textContent="3";$("countdown").style.display="grid";$("lap").textContent=laps?"1/"+laps:"FREE";$("timer").textContent="00:00.0";$("position").textContent="1/4";
 if(raf)cancelAnimationFrame(raf);if(renderer)renderer.dispose();
 const canvas=$("raceCanvas");renderer=new THREE.WebGLRenderer({canvas,antialias:true});renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));scene=new THREE.Scene();camera=new THREE.PerspectiveCamera(62,1,.1,500);buildWorld();
 player=makeCar(car(save.selected).color);player.position.set(0,0,4);scene.add(player);camera.position.set(0,5.5,12);camera.lookAt(0,1,-8);
 for(let i=0;i<3;i++){let m=makeCar([0x3e9bda,0xe6b34f,0x9a78d9][i]);m.position.set([-3.5,0,3.5][i],0,-14-i*12);scene.add(m);race.rivals.push({mesh:m,lane:m.position.x,progress:0,speed:.48+Math.random()*.2})}
 for(let i=0;i<14;i++){let o=new THREE.Mesh(new THREE.ConeGeometry(.65,1.5,8),mat(0xff8b42));o.position.set((Math.random()-.5)*9,.75,-35-i*25);scene.add(o);race.obstacles.push(o)}
 clock=new THREE.Clock();resize();window.onresize=resize;tick();
}
function resize(){if(!renderer)return;let r=$("viewport").getBoundingClientRect();renderer.setSize(r.width,r.height,false);camera.aspect=r.width/r.height;camera.updateProjectionMatrix()}
function tick(){raf=requestAnimationFrame(tick);if(!renderer)return;let dt=Math.min(clock.getDelta(),.04);
 if(!race.paused&&!race.done){if(race.count>0){race.countT+=dt;if(race.countT>1){race.countT=0;race.count--;if(race.count>0)$("countdown").textContent=race.count;else{$("countdown").textContent="GO!";setTimeout(()=>$("countdown").style.display="none",550)}}}else update(dt)}
 renderer.render(scene,camera)}
function update(dt){
 race.time+=dt;let c=car(save.selected),up=save.up,gas=keys.ArrowUp||keys.KeyW||touch.gas,brake=keys.ArrowDown||keys.KeyS||touch.brake,left=keys.ArrowLeft||keys.KeyA||touch.left,right=keys.ArrowRight||keys.KeyD||touch.right,boost=(keys.Space||touch.nitro)&&race.nitro>0;
 let max=.9+c.speed/100*.35+up.engine*.035; let target=gas?max:brake?0:max*.52; race.speed=THREE.MathUtils.damp(race.speed,target,gas?4.8:brake?6:1.6,dt);
 if(boost){race.speed=Math.min(max*1.28,race.speed+.5*dt);race.nitro=Math.max(0,race.nitro-28*dt)}else race.nitro=Math.min(100,race.nitro+5*dt);
 let steer=(left?-1:0)+(right?1:0); race.vx=THREE.MathUtils.damp(race.vx,steer*(.45+race.speed*.75),12+up.grip*2,dt); race.x=THREE.MathUtils.clamp(race.x+race.vx*dt*3.2,-5.4,5.4);
 player.position.x=THREE.MathUtils.damp(player.position.x,race.x,14,dt);player.rotation.z=THREE.MathUtils.damp(player.rotation.z,-race.vx*.18,7,dt);
 let scroll=race.speed*dt*25;world.position.z=(world.position.z+scroll)%18;race.progress+=race.speed*dt*7;
 race.rivals.forEach((r,i)=>{r.progress+=r.speed*dt*7;r.mesh.position.z+=scroll-r.speed*dt*25;if(r.mesh.position.z>12)r.mesh.position.z=-75-Math.random()*30;r.mesh.position.x=THREE.MathUtils.damp(r.mesh.position.x,r.lane+Math.sin(race.time*.7+i)*.4,1.4,dt)});
 race.obstacles.forEach(o=>{o.position.z+=scroll;if(o.position.z>12){o.position.z=-300-Math.random()*80;o.position.x=(Math.random()-.5)*9}if(Math.abs(o.position.z-player.position.z)<1.5&&Math.abs(o.position.x-player.position.x)<1.3){race.speed*=.65;o.position.z=-20}});
 if(Math.abs(race.x)>4.9)race.speed*=.985;
 camera.position.x=THREE.MathUtils.damp(camera.position.x,player.position.x*.35,2,dt);camera.lookAt(player.position.x*.25,1,-9);
 $("speed").textContent=String(Math.round(race.speed*c.top*1.15)).padStart(3,"0");$("nitroBar").style.width=race.nitro+"%";$("timer").textContent=fmt(race.time);
 $("position").textContent=(1+race.rivals.filter(r=>r.progress>race.progress).length)+"/4";
 if(race.laps){race.lap=Math.min(race.laps,Math.floor(race.progress/100)+1);$("lap").textContent=Math.min(race.lap,race.laps)+"/"+race.laps;if(race.progress>=race.laps*100)finish()}
 if(mode==="time"&&race.time>90)finish();if(mode==="free"&&race.time>180)finish();
}
function finish(){
 if(race.done)return;race.done=true;let place=mode==="free"||mode==="time"?1:1+race.rivals.filter(r=>r.progress>race.progress).length,won=place===1,earned=Math.max(35,Math.round((won?160:70)+race.coins+(race.laps?race.laps*15:0)));
 save.coins+=earned;save.wins+=won?1:0;if(mode==="championship"&&won)save.champ=Math.min(8,save.champ+1);if(mode!=="free"&&(!save.best||race.time<save.best))save.best=race.time;persist();
 $("resultKicker").textContent=won?"PODIUM FINISH":"RACE COMPLETE";$("resultTitle").textContent=won?"YOU'RE A CHAMPION!":"KEEP PUSHING!";$("resultMessage").textContent=won?"Clean driving. Great speed. The road is yours.":"Every race makes you faster. Tune your car and try again.";
 $("resultPosition").textContent=mode==="free"?"—":place===1?"1ST":place+"TH";$("resultTime").textContent=fmt(race.time);$("resultCoins").textContent="+"+earned;
 $("progressValue").textContent=save.champ+" / 8";$("progressBar").style.width=(save.champ/8*100)+"%";$("wins").textContent=save.wins;$("bestTime").textContent=save.best?fmt(save.best):"--:--";$("carCount").textContent=save.owned.length;
 $("again").textContent=mode==="championship"&&save.champ>=8?"FINISH CHAMPIONSHIP":"RACE AGAIN →";show("results");
}
$("again").onclick=()=>{if(mode==="championship"&&save.champ>=8)show("home");else startRace()};
function pause(){if(!race||race.done)return;race.paused=true;$("pauseScreen").classList.add("show")}
function resume(){race.paused=false;$("pauseScreen").classList.remove("show");clock.getDelta()}
$("pause").onclick=pause;$("resume").onclick=resume;$("quit").onclick=()=>{race.done=true;cancelAnimationFrame(raf);show("home")};
document.addEventListener("keydown",e=>{keys[e.code]=true;if(["ArrowUp","ArrowDown","ArrowLeft","ArrowRight","Space"].includes(e.code))e.preventDefault();if(e.code==="Escape"&&$("race").classList.contains("active"))race.paused?resume():pause()});
document.addEventListener("keyup",e=>keys[e.code]=false);
document.querySelectorAll("[data-control]").forEach(b=>{let k=b.dataset.control;let down=e=>{e.preventDefault();touch[k]=true},up=e=>{e.preventDefault();touch[k]=false};b.addEventListener("pointerdown",down);b.addEventListener("pointerup",up);b.addEventListener("pointerleave",up);b.addEventListener("pointercancel",up)});
renderGarage();persist();
