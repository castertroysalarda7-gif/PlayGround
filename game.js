import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.169.0/build/three.module.js';

const canvas=document.querySelector('#scene'), hud=document.querySelector('#hud');
const scene=new THREE.Scene();scene.background=new THREE.Color(0x26373a);scene.fog=new THREE.FogExp2(0x26373a,.012);
const camera=new THREE.PerspectiveCamera(76,innerWidth/innerHeight,.08,150);camera.rotation.order='YXZ';
const renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio,1.65));renderer.setSize(innerWidth,innerHeight);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.05;
scene.add(new THREE.HemisphereLight(0xb7d1d1,0x342c28,1.3));
const moon=new THREE.DirectionalLight(0xb6cfdd,2.4);moon.position.set(-30,48,-18);moon.castShadow=true;moon.shadow.mapSize.set(1024,1024);moon.shadow.camera.left=-55;moon.shadow.camera.right=55;moon.shadow.camera.top=55;moon.shadow.camera.bottom=-55;scene.add(moon);
const amber=new THREE.PointLight(0xf6a85b,33,23,2);amber.position.set(-2,4,0);scene.add(amber);
const mats={
 ground:new THREE.MeshStandardMaterial({color:0x555850,roughness:.96}),asphalt:new THREE.MeshStandardMaterial({color:0x252e2d,roughness:.92}),concrete:new THREE.MeshStandardMaterial({color:0x8c8778,roughness:.9}),wall:new THREE.MeshStandardMaterial({color:0xb8ac93,roughness:.92}),wallDark:new THREE.MeshStandardMaterial({color:0x5d665f,roughness:.93}),trim:new THREE.MeshStandardMaterial({color:0x9e593b,roughness:.8}),roof:new THREE.MeshStandardMaterial({color:0x493a31,roughness:.92}),glass:new THREE.MeshStandardMaterial({color:0x526d71,roughness:.25,metalness:.25,emissive:0x172b2c}),wood:new THREE.MeshStandardMaterial({color:0x654b36,roughness:.85}),desk:new THREE.MeshStandardMaterial({color:0x8a6847,roughness:.87}),chair:new THREE.MeshStandardMaterial({color:0x596763,roughness:.83}),chalk:new THREE.MeshStandardMaterial({color:0x283b38,roughness:.98}),gold:new THREE.MeshStandardMaterial({color:0xd9b877,metalness:.45,roughness:.45}),leaf:new THREE.MeshStandardMaterial({color:0x344c3a,roughness:.95}),leaf2:new THREE.MeshStandardMaterial({color:0x566744,roughness:.95}),lamp:new THREE.MeshStandardMaterial({color:0xffdba0,emissive:0xff9d42,emissiveIntensity:2}),white:new THREE.MeshStandardMaterial({color:0xded7c5,roughness:.7})
};
const colliders=[];const solidGroups=[];const zombies=[];const classmates=[];const medkits=[];const clock=new THREE.Clock();
const boxGeo=new THREE.BoxGeometry(1,1,1), cylGeo=new THREE.CylinderGeometry(1,1,1,12);
function box(x,y,z,w,h,d,mat,collide=false,group=scene){const o=new THREE.Mesh(boxGeo,mat);o.position.set(x,y,z);o.scale.set(w,h,d);o.castShadow=h>0.4;o.receiveShadow=true;group.add(o);if(collide)colliders.push({minX:x-w/2,maxX:x+w/2,minZ:z-d/2,maxZ:z+d/2});return o}
function cylinder(x,y,z,r1,r2,h,mat,group=scene){const o=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,h,12),mat);o.position.set(x,y,z);o.castShadow=true;group.add(o);return o}
function wallZ(x1,x2,z,y=2.65,h=5.3,mat=mats.wall,gap=null,t=.42){if(!gap){box((x1+x2)/2,y,z,x2-x1,h,t,mat,true);return}const half=gap.width/2;for(const [a,b] of [[x1,gap.center-half],[gap.center+half,x2]])if(b>a)box((a+b)/2,y,z,b-a,h,t,mat,true)}
function wallX(x,z1,z2,y=2.65,h=5.3,mat=mats.wall,gap=null,t=.42){if(!gap){box(x,y,(z1+z2)/2,t,h,z2-z1,mat,true);return}const half=gap.width/2;for(const [a,b] of [[z1,gap.center-half],[gap.center+half,z2]])if(b>a)box(x,y,(a+b)/2,t,h,b-a,mat,true)}
function floor(x,z,w,d,mat=mats.concrete,y=-.08){box(x,y,z,w,.16,d,mat)}
function roomLight(x,y,z,color=0xffc780,intensity=31){const l=new THREE.PointLight(color,intensity,17,2);l.position.set(x,y,z);scene.add(l);box(x,y+.28,z,.48,.12,.48,mats.lamp);return l}
function windowUnit(x,y,z,w,h,axis='z'){if(axis==='z'){box(x,y,z,w,h,.12,mats.glass);box(x,y,z-.08,w+.12,.09,.16,mats.trim);box(x,y,z,.08,h,.15,mats.white)}else{box(x,y,z,.12,h,w,mats.glass);box(x,y,z-.08,.16,.09,w+.12,mats.trim);box(x,y,z,.15,h,.08,mats.white)}}
function makeCampus(){
 floor(0,0,120,105,mats.ground,-.42);floor(0,5,88,45,mats.asphalt,-.30);floor(0,31,86,17,mats.concrete,-.23);floor(0,-10,14,55,mats.concrete,-.22);
 // Painted school court markings
 const lineMat=new THREE.MeshBasicMaterial({color:0xb4a68d,transparent:true,opacity:.43});for(const [x,z,w,d] of [[0,5,18,.11],[0,5,.11,24],[-6,5,.1,15],[6,5,.1,15]])box(x,-.205,z,w,.018,d,lineMat);
 // Classroom wing: four rooms and a connecting corridor
 floor(-25,0,30,56,new THREE.MeshStandardMaterial({color:0x8e8779,roughness:.95}),-.08);floor(-9.5,0,5,53,new THREE.MeshStandardMaterial({color:0x77786f,roughness:.9}),-.08);
 wallX(-40,-27,27);wallZ(-40,-12,-27);wallZ(-40,-12,27);for(const [a,b] of [[-27,-20.25],[-17.75,-8.25],[-5.75,3.75],[6.25,15.75],[18.25,27]])wallX(-12,a,b)
 for(const c of [-19,-7,5,17])wallZ(-40,-12,c,2.65,5.3,mats.wall,{center:-25.9,width:2.5});
 wallX(-7,-27,27,2.65,5.3,mats.wall,{center:5,width:3.6});
 // Fascia, eaves, school wing windows
 box(-26,5.5,-27,29,.55,1,mats.roof);box(-26,5.5,27,29,.55,1,mats.roof);box(-40,5.35,0,1,.45,54,mats.trim);box(-12,5.35,0,.7,.45,54,mats.trim);
 for(const z of [-23,-15,-11,-3,1,9,13,21])windowUnit(-40.25,3.35,z,2.4,1.8,'x');
 // classroom interiors; chalkboards, desks, chairs, ceiling lamps
 const roomCenters=[-21,-9,3,15];roomCenters.forEach((z,i)=>{
   box(-12.28,1.85,z-1.05, .12,1.3,2.6,mats.wood); // door leaf ajar
   box(-28,3.05,z-5.3,8.5,1.35,.17,mats.chalk);box(-28,2.34,z-5.3,8.5,.12,.28,mats.wood);
   for(let r=0;r<3;r++)for(let c=0;c<3;c++){const x=-35+c*4.3,zz=z-3.1+r*2.9;box(x,.92,zz,2.05,.17,.92,mats.desk);box(x,.47,zz+.63,.45,.9,.42,mats.chair);box(x-.82,.44,zz,.13,.8,.13,mats.wood);box(x+.82,.44,zz,.13,.8,.13,mats.wood)}
   roomLight(-27,4.7,z,0xffcb89,25);
 });
 // Administrative office / chapel block
 floor(1,-36,18,16,new THREE.MeshStandardMaterial({color:0x9a8f7c,roughness:.9}),-.06);
 wallX(-8,-44,-28);wallX(10,-44,-28);wallZ(-8,10,-44);wallZ(-8,10,-28,2.65,5.3,mats.wall,{center:1,width:3.5});
 box(1,5.45,-36,19,.55,17,mats.roof);box(1,3.35,-44.22,15,2.1,.18,mats.trim);windowUnit(-3,3.15,-44.35,1.7,1.65);windowUnit(5,3.15,-44.35,1.7,1.65);
 box(1,3.2,-28.3,1.3,1.8,.14,mats.wood);roomLight(1,4.45,-36,0xffbd75,36);
 // Front desk and a small wall crucifix silhouette
 box(1,1.12,-36,6,.25,1.4,mats.wood);box(1,1.45,-36,.14,.45,.14,mats.gold);box(1,1.7,-36,.55,.09,.14,mats.gold);box(-3,3.55,-43.7,.12,.7,.08,mats.gold);box(-3,3.6,-43.7,.42,.12,.08,mats.gold);
 // Gym / multipurpose hall
 floor(28,-7,28,34,new THREE.MeshStandardMaterial({color:0x8d897d,roughness:.94}),-.06);
 wallX(14,-24,10,2.7,5.4,mats.wall,{center:-7,width:4.5});wallX(42,-24,10);wallZ(14,42,-24);wallZ(14,42,10);
 box(28,5.5,-7,29,.55,35,mats.roof);box(28,5.3,-24.25,29,.5,.5,mats.trim);box(28,5.3,10.25,29,.5,.5,mats.trim);
 for(const x of [18,24,30,36,39])windowUnit(x,3.6,-24.25,2.4,1.6);
 // Basketball half court, bleachers, locker detail
 const court=new THREE.MeshBasicMaterial({color:0xb49c78,transparent:true,opacity:.4});box(28,-.18,-7,18,.018,.1,court);box(28,-.18,-7,.1,.018,22,court);box(28,-.18,-18,8,.018,.1,court);
 for(const x of [17,39]){box(x,2,-7,.25,3,.25,mats.wood);box(x+(x<28?1.4:-1.4),3.7,-7,2,.12,3,mats.white);box(x+(x<28?1.4:-1.4),3,-7,1.1,.08,.08,mats.gold)}
 for(let r=0;r<3;r++)box(37-r*.9,.55+r*.33,3,5,.24,1.2,mats.wood);roomLight(28,4.5,-7,0xffce8a,45);
 // covered link from courtyard to buildings; planters & bollards
 for(const x of [-7,7])for(const z of [-12,0,12])cylinder(x,1.8,z,.18,.22,3.6,mats.concrete);
 // Gate and perimeter fence, central opening
 wallZ(-42,42,40,.95,1.9,mats.wallDark,{center:0,width:7,t:.22});for(let x=-41;x<=41;x+=3.5){if(Math.abs(x)<4.4)continue;box(x,1,40,.12,2,.16,mats.gold)}
 for(const x of [-4.3,4.3]){box(x,2.2,40,.4,4.4,.5,mats.trim);cylinder(x,4.6,40,.35,.3,.38,mats.gold)}
 // Entrance sign
 box(0,4.05,39.65,8.7,1.25,.35,mats.wallDark);box(0,4.7,39.65,8.5,.13,.38,mats.gold);
 addSignText();
 // Rain-dark path stones, lamps, benches, planters
 for(let z=28;z>7;z-=5){box(0,-.17,z,5,.03,2.7,new THREE.MeshStandardMaterial({color:0x888374,roughness:.97}))}
 for(const x of [-10,10])for(const z of [22,5,-12]){box(x,.55,z,2.5,1.1,2.5,new THREE.MeshStandardMaterial({color:0x4d5949,roughness:1}));for(let i=0;i<3;i++)cylinder(x+(i-1)*.52,1.65,z,.24,.31,1.1,mats.leaf)}
 for(const x of [-5,5]){cylinder(x,2.5,16,.09,.11,5,mats.wallDark);box(x,5,16,.7,.16,.7,mats.lamp);const l=new THREE.PointLight(0xffcb8b,18,13,2);l.position.set(x,4.8,16);scene.add(l)}
 makePalms();makeRoomProps();
}
function addSignText(){const c=document.createElement('canvas');c.width=1024;c.height=180;const g=c.getContext('2d');g.fillStyle='#28332f';g.fillRect(0,0,c.width,c.height);g.fillStyle='#e2c58f';g.font='600 44px Georgia';g.textAlign='center';g.fillText('ST. FRANCIS OF ASSISI SCHOOL',512,78);g.font='24px sans-serif';g.fillText('CEBU  ·  FAITH  ·  SERVICE  ·  COMMUNITY',512,128);const tex=new THREE.CanvasTexture(c);const m=new THREE.MeshBasicMaterial({map:tex});box(0,4.05,39.43,8.1,.9,.05,m)}
function makeRoomProps(){
 // Teacher desks, battered filing cabinets and classroom posters
 for(const z of [-21,-9,3,15]){box(-36,1,z-4.3,1.1,1.8,.85,mats.wallDark);box(-35.42,1,z-4.3,.08,1.6,.72,mats.gold);box(-25,2.12,z-5.05,1.2,.11,.08,mats.white)}
 // Office furniture
 for(let i=0;i<3;i++){box(-4+i*3,1,-39,1.5,1.9,.55,mats.wood);for(let y=.45;y<1.6;y+=.32)box(-4+i*3,y,-38.7,1.25,.035,.04,mats.gold)}
 // Fallen chairs & paper details, understated signs of hurried evacuation
 for(const [x,z,r] of [[-31,-10,.6],[-24,15,-.45],[-35,3,.2]]){const c=new THREE.Group();c.position.set(x,.04,z);c.rotation.y=r;scene.add(c);box(0,.35,0,.75,.12,.75,mats.chair,false,c);box(0,.7,-.32,.72,.72,.1,mats.chair,false,c)}
}
function makePalms(){for(const [x,z,s] of [[-48,25,1.2],[48,25,1.3],[-47,-20,1],[48,-35,1.1],[-45,3,.8],[48,4,.9]]){const h=7*s;cylinder(x,h/2,z,.36*s,.55*s,h,mats.wood);for(let i=0;i<8;i++){const a=i*Math.PI/4;const leaf=cylinder(x+Math.cos(a)*1.8*s,h+.35*s+Math.sin(i*2)*.18,z+Math.sin(a)*1.8*s,.07*s,.23*s,3.8*s,i%2?mats.leaf:mats.leaf2);leaf.rotation.z=Math.cos(a)*.58;leaf.rotation.x=Math.sin(a)*.58;leaf.rotation.y=-a}}}
makeCampus();

function makeZombie(x,z,seed=0){
 const g=new THREE.Group();g.position.set(x,0,z);scene.add(g);
 const skin=new THREE.MeshStandardMaterial({color:[0x777e70,0x69756b,0x8b806c][seed%3],roughness:1});const shirt=new THREE.MeshStandardMaterial({color:[0x514b42,0x41544d,0x55514d,0x625246][seed%4],roughness:.96});const dark=new THREE.MeshStandardMaterial({color:0x292c29,roughness:1});const accent=new THREE.MeshStandardMaterial({color:0x794b3e,roughness:1});
 const torso=box(0,1.22,0,.62,.92,.34,shirt,false,g);const neck=cylinder(0,1.77,0,.12,.13,.2,skin,g);const head=new THREE.Mesh(new THREE.SphereGeometry(.24,14,12),skin);head.position.set(0,1.98,-.02);head.scale.set(.86,1.08,.92);head.castShadow=true;g.add(head);
 const eyeMat=new THREE.MeshBasicMaterial({color:0xdbc29a});for(const ex of [-.09,.09]){const e=new THREE.Mesh(new THREE.SphereGeometry(.025,8,6),eyeMat);e.position.set(ex,2,.19);g.add(e)}
 const arms=[],legs=[];for(const side of [-1,1]){const arm=new THREE.Group();arm.position.set(side*.37,1.55,0);g.add(arm);cylinder(0,-.31,0,.105,.13,.65,skin,arm).position.z=.02;const sleeve=new THREE.Mesh(new THREE.CylinderGeometry(.13,.12,.35,9),shirt);sleeve.position.y=-.12;arm.add(sleeve);arms.push(arm);
 const leg=new THREE.Group();leg.position.set(side*.19,.77,0);g.add(leg);cylinder(0,-.32,0,.12,.14,.67,dark,leg);box(0,-.68,.06,.24,.14,.38,accent,false,leg);legs.push(leg)}
 const stain=box(.2,1.43,.178,.13,.08,.018,accent,false,g);stain.rotation.z=-.4;
 zombies.push({group:g,arms,legs,health:2,alive:true,phase:seed*1.7,x,z,attack:0,speed:.7+(seed%3)*.07});return g;
}
function makeClassmate(name,role,x,z,shirtColor,seed){
 const g=new THREE.Group();g.position.set(x,0,z);scene.add(g);const skin=new THREE.MeshStandardMaterial({color:0xc3916c,roughness:.93});const shirt=new THREE.MeshStandardMaterial({color:shirtColor,roughness:.86});const pants=new THREE.MeshStandardMaterial({color:0x303b3d,roughness:.92});
 box(0,1.12,0,.48,.75,.32,shirt,false,g);cylinder(0,1.62,0,.15,.16,.17,skin,g);const h=new THREE.Mesh(new THREE.SphereGeometry(.2,14,12),skin);h.position.y=1.83;h.castShadow=true;g.add(h);const hair=new THREE.Mesh(new THREE.SphereGeometry(.205,12,8),new THREE.MeshStandardMaterial({color:seed%2?0x282320:0x3c2b21,roughness:1}));hair.position.set(0,1.95,-.01);hair.scale.set(1,.55,1);g.add(hair);
 for(const side of [-1,1]){cylinder(side*.14,.43,0,.09,.11,.68,pants,g);cylinder(side*.31,1.12,0,.075,.085,.57,skin,g)}
 // Small gold rescue beacon, visible in the shadowy interiors
 const halo=new THREE.Mesh(new THREE.TorusGeometry(.35,.035,6,24),new THREE.MeshBasicMaterial({color:0xe6b66f}));halo.rotation.x=Math.PI/2;halo.position.y=2.28;g.add(halo);
 const c={name,role,group:g,x,z,shirtColor,saved:false,followSeed:seed};classmates.push(c);return c;
}
for(const [x,z,i] of [[-2,12,0],[ -8,-15,1],[-28,-9,2],[-29,15,3],[24,-15,4],[33,2,5],[1,-31,6]])makeZombie(x,z,i);
makeClassmate('Mara','Class 10 · student',-33,-19,0x76504d,1);
makeClassmate('Eli','Grade 8 · student',1,-38,0x566976,2);
makeClassmate('Sofia','School nurse',34,-3,0x687953,3);
function makeMedkit(x,z){const g=new THREE.Group();g.position.set(x,.12,z);scene.add(g);box(0,.3,0,.65,.5,.5,new THREE.MeshStandardMaterial({color:0xe7dfca,roughness:.7}),false,g);box(0,.57,0,.68,.08,.53,mats.white,false,g);box(0,.57,.27,.12,.28,.02,new THREE.MeshBasicMaterial({color:0xa64c40}),false,g);box(0,.57,.27,.28,.1,.02,new THREE.MeshBasicMaterial({color:0xa64c40}),false,g);const l=new THREE.PointLight(0xffd497,4,4);l.position.y=.9;g.add(l);medkits.push({x,z,group:g,taken:false})}
makeMedkit(-26,22);makeMedkit(19,-19);

const player={x:0,z:30,yaw:0,pitch:0,health:100,swing:0,attackCooldown:0,active:false,paused:false,won:false,dead:false};camera.position.set(player.x,1.68,player.z);
const viewmodel=new THREE.Group();camera.add(viewmodel);scene.add(camera);
const handMat=new THREE.MeshStandardMaterial({color:0x9b7055,roughness:.85});const flashlightMat=new THREE.MeshStandardMaterial({color:0x272b28,metalness:.55,roughness:.35});
const heldArm=box(.34,-.34,-.7,.2,.43,.22,handMat,false,viewmodel);const baton=cylinder(.32,-.22,-.86,.045,.045,.68,new THREE.MeshStandardMaterial({color:0x5a4a39,roughness:.55,metalness:.2}),viewmodel);baton.rotation.x=-.25;
const headLamp=new THREE.SpotLight(0xffe6bc,20,20,Math.PI/7,.56,1.4);headLamp.position.set(0,0,0);headLamp.target.position.set(0,0,-1);camera.add(headLamp);camera.add(headLamp.target);
const startScreen=document.querySelector('#start-screen'),pauseScreen=document.querySelector('#pause-screen'),endScreen=document.querySelector('#end-screen'),prompt=document.querySelector('#prompt');
const keys=new Set(),mobile=new Set();let pointerLocked=false,lastTime=0,toastTimer=0,gameTime=0,lookPointer=null,dragLook=false;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function showToast(text){const t=document.querySelector('#toast');t.textContent=text;t.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>t.classList.remove('show'),2100)}
function startGame(){player.active=true;player.paused=false;player.dead=false;player.won=false;startScreen.classList.add('hidden');pauseScreen.classList.add('hidden');endScreen.classList.add('hidden');hud.classList.remove('hidden');if(innerWidth>700&&canvas.requestPointerLock)canvas.requestPointerLock();showToast('Find Mara, Eli, and Sofia. Get them to the front gate.');canvas.focus()}
function pauseGame(){if(!player.active||player.dead||player.won)return;player.active=false;player.paused=true;pauseScreen.classList.remove('hidden');document.exitPointerLock?.()}
function resumeGame(){if(!player.paused)return;player.active=true;player.paused=false;pauseScreen.classList.add('hidden');if(innerWidth>700)canvas.requestPointerLock?.()}
function finish(won){player.active=false;player.won=won;document.exitPointerLock?.();const count=classmates.filter(c=>c.saved).length;document.querySelector('#end-kicker').textContent=won?'EVACUATION COMPLETE':'NIGHTFALL';document.querySelector('#end-title').textContent=won?'Nobody left behind.':count?'You made it out.':'The campus went quiet.';document.querySelector('#end-copy').textContent=won?'Together, you made it out of St. Francis.':`${count} of 3 classmates were rescued. There is still time to try again.`;endScreen.classList.remove('hidden')}
function resetGame(){player.x=0;player.z=30;player.yaw=0;player.pitch=0;player.health=100;player.swing=0;player.attackCooldown=0;player.active=false;player.dead=false;player.won=false;gameTime=0;for(const c of classmates){c.saved=false;c.group.visible=true;c.group.position.set(c.x,0,c.z)}for(const z of zombies){z.alive=true;z.health=2;z.group.visible=true}for(const m of medkits){m.taken=false;m.group.visible=true}document.querySelector('#rescue-count').textContent='0';document.querySelector('#health-fill').style.width='100%';document.querySelector('#health-label').textContent='100';endScreen.classList.add('hidden');pauseScreen.classList.add('hidden');hud.classList.add('hidden');startScreen.classList.remove('hidden');document.exitPointerLock?.()}
function isDown(...names){return names.some(n=>keys.has(n)||mobile.has(n))}
function collides(x,z){const r=.38;for(const c of colliders){if(x+r>c.minX&&x-r<c.maxX&&z+r>c.minZ&&z-r<c.maxZ)return true}return Math.abs(x)>56||Math.abs(z)>48}
function playerMove(dt){let f=(isDown('KeyW','ArrowUp','forward')?1:0)-(isDown('KeyS','ArrowDown','back')?1:0);let s=(isDown('KeyD','ArrowRight','right')?1:0)-(isDown('KeyA','ArrowLeft','left')?1:0);if(!f&&!s)return;if(f&&s){f*=.707;s*=.707}const speed=isDown('ShiftLeft','ShiftRight')?6.2:3.7;const dx=(-Math.sin(player.yaw)*f+Math.cos(player.yaw)*s)*speed*dt,dz=(-Math.cos(player.yaw)*f-Math.sin(player.yaw)*s)*speed*dt;if(!collides(player.x+dx,player.z))player.x+=dx;if(!collides(player.x,player.z+dz))player.z+=dz;}
function interact(){if(!player.active)return;let nearest=null,dist=2.7;for(const c of classmates){if(c.saved)continue;const d=Math.hypot(player.x-c.x,player.z-c.z);if(d<dist){dist=d;nearest=c}}if(nearest){nearest.saved=true;nearest.group.position.set(player.x,0,player.z);nearest.group.visible=true;document.querySelector('#rescue-count').textContent=String(classmates.filter(c=>c.saved).length);showToast(`${nearest.name} is with you. Get to the front gate!`);return}let kit=null,kd=1.9;for(const m of medkits){if(m.taken)continue;const d=Math.hypot(player.x-m.x,player.z-m.z);if(d<kd){kd=d;kit=m}}if(kit){kit.taken=true;kit.group.visible=false;player.health=Math.min(100,player.health+35);showToast('First aid found · condition restored');return}if(Math.abs(player.x)<4&&player.z>37){const n=classmates.filter(c=>c.saved).length;if(n===3)finish(true);else showToast(`${3-n} classmate${n===2?'s':''} still inside. Don't leave them behind.`)}}
function swing(){if(!player.active||player.attackCooldown>0)return;player.attackCooldown=.48;player.swing=.42;let target=null,best=2.55;const fx=-Math.sin(player.yaw),fz=-Math.cos(player.yaw);for(const z of zombies){if(!z.alive)continue;const dx=z.group.position.x-player.x,dz=z.group.position.z-player.z,d=Math.hypot(dx,dz);const facing=(dx*fx+dz*fz)/(d||1);if(d<best&&facing>.15){target=z;best=d}}if(target){target.health--;target.group.rotation.z=.2;target.group.position.x+=fx*.3;target.group.position.z+=fz*.3;if(target.health<=0){target.alive=false;target.group.visible=false;showToast('Infected stopped · keep moving')}else showToast('Hit! Keep your distance.')}}
function takeDamage(amount){player.health=Math.max(0,player.health-amount);document.querySelector('#health-fill').style.width=player.health+'%';document.querySelector('#health-label').textContent=String(Math.ceil(player.health));if(player.health<35)document.querySelector('#health-fill').style.background='#c56550';const flash=document.createElement('div');flash.className='damage-flash';document.querySelector('#game').appendChild(flash);setTimeout(()=>flash.remove(),450);if(player.health===0){player.dead=true;finish(false)}}
function updateZombies(dt,t){for(const z of zombies){if(!z.alive)continue;const dx=player.x-z.group.position.x,dz=player.z-z.group.position.z,d=Math.hypot(dx,dz);z.attack=Math.max(0,z.attack-dt);if(d>1.18){const speed=z.speed*(d<5?1.12:1);const nx=z.group.position.x+dx/(d||1)*speed*dt,nz=z.group.position.z+dz/(d||1)*speed*dt;if(!collides(nx,z.group.position.z))z.group.position.x=nx;if(!collides(z.group.position.x,nz))z.group.position.z=nz;z.group.rotation.y=Math.atan2(-dx,-dz)}else if(z.attack<=0&&player.active){z.attack=1.05;takeDamage(12)}z.phase+=dt*(d<5?7:3);z.legs[0].rotation.x=Math.sin(z.phase)*.42;z.legs[1].rotation.x=-Math.sin(z.phase)*.42;z.arms[0].rotation.x=-.8+Math.sin(z.phase*.7)*.15;z.arms[1].rotation.x=-.8-Math.sin(z.phase*.7)*.15;z.group.position.y=Math.abs(Math.sin(z.phase*1.1))*.045}}
function updateClassmates(dt,t){for(const c of classmates){if(!c.saved)continue;const followAngle=player.yaw+Math.PI;const spacing=(c.followSeed-2)*.75;const tx=player.x+Math.sin(followAngle)*1.8+Math.cos(player.yaw)*spacing;const tz=player.z+Math.cos(followAngle)*1.8-Math.sin(player.yaw)*spacing;const dx=tx-c.group.position.x,dz=tz-c.group.position.z,d=Math.hypot(dx,dz);if(d>.65){c.group.position.x+=dx/d*Math.min(d,2.4*dt);c.group.position.z+=dz/d*Math.min(d,2.4*dt);c.group.rotation.y=Math.atan2(-dx,-dz)}}}
function updatePrompt(){let label='',best=2.7;for(const c of classmates){if(c.saved)continue;const d=Math.hypot(player.x-c.x,player.z-c.z);if(d<best){best=d;label=`RESCUE ${c.name.toUpperCase()}`}}if(!label){for(const m of medkits){if(m.taken)continue;const d=Math.hypot(player.x-m.x,player.z-m.z);if(d<1.9){best=d;label='COLLECT FIRST AID'}}}if(!label&&Math.abs(player.x)<4&&player.z>37){label=classmates.every(c=>c.saved)?'EVACUATE CLASSMATES':'FRONT GATE · NOT EVERYONE IS SAFE'}prompt.classList.toggle('hidden',!label);if(label)document.querySelector('#prompt-text').textContent=label;let loc='CAMPUS COURTYARD';if(player.x<-12&&player.z>-27&&player.z<27)loc='CLASSROOM WING';else if(player.x>-12&&player.x<-6&&player.z>-27&&player.z<27)loc='CLASSROOM CORRIDOR';else if(player.x>-8&&player.x<10&&player.z<-28&&player.z>-44)loc='ADMINISTRATION';else if(player.x>14&&player.x<43&&player.z<-24&&player.z<10)loc='MULTIPURPOSE HALL';else if(player.z>37)loc='FRONT GATE';document.querySelector('#location').textContent=loc}
function tick(dt,t){if(!player.active)return;gameTime+=dt;playerMove(dt);player.attackCooldown=Math.max(0,player.attackCooldown-dt);if(player.swing>0){player.swing=Math.max(0,player.swing-dt);const p=player.swing/.42;baton.rotation.x=-.25-p*1.4;baton.rotation.z=-p*.9;heldArm.rotation.x=-p*.7}else{baton.rotation.x=-.25;baton.rotation.z=0;heldArm.rotation.x=0}camera.position.set(player.x,1.68+Math.sin(gameTime*9)*(isDown('KeyW','KeyS','KeyA','KeyD','forward','back','left','right')?.025:0),player.z);camera.rotation.set(player.pitch,player.yaw,0,'YXZ');updateZombies(dt,t);updateClassmates(dt,t);updatePrompt();if(player.z>=38&&Math.abs(player.x)<4){if(classmates.every(c=>c.saved))finish(true);else if(!player._gateToast||t-player._gateToast>3){showToast('The gate is right here. Go back for everyone.');player._gateToast=t;player.z=37.5}}}
function animate(){requestAnimationFrame(animate);const dt=Math.min(clock.getDelta(),.045),t=clock.elapsedTime;if(player.active)tick(dt,t);else if(!player.paused){camera.position.set(0,1.68,30);camera.rotation.set(0,0,0,'YXZ')}for(const m of medkits)if(!m.taken)m.group.position.y=.12+Math.sin(t*2+m.x)*.08;renderer.render(scene,camera)}

document.querySelector('#start-button').addEventListener('click',startGame);
document.querySelector('#resume-button').addEventListener('click',resumeGame);
document.querySelector('#restart-button').addEventListener('click',()=>{resetGame();startGame()});
document.querySelector('#again-button').addEventListener('click',()=>resetGame());

window.addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.65))});
canvas.addEventListener('click',()=>{if(player.active&&!pointerLocked&&innerWidth>700)canvas.requestPointerLock?.()});
document.addEventListener('pointerlockchange',()=>{pointerLocked=document.pointerLockElement===canvas;if(!pointerLocked&&player.active&&!player.paused)pauseGame()});

document.addEventListener('mousemove',e=>{if(document.pointerLockElement===canvas&&player.active){player.yaw-=e.movementX*.0021;player.pitch-=e.movementY*.0021;player.pitch=clamp(player.pitch,-1.35,1.35)}});
document.addEventListener('mousedown',e=>{if(e.button===0&&player.active)swing()});
document.addEventListener('keydown',e=>{keys.add(e.code);if(e.code==='Escape'&&player.active)pauseGame();else if(e.code==='KeyE')interact();else if(e.code==='KeyF'||e.code==='Space')swing();if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code))e.preventDefault()});
document.addEventListener('keyup',e=>keys.delete(e.code));

document.querySelectorAll('[data-move]').forEach(button=>{const name=button.dataset.move;const start=e=>{e.preventDefault();mobile.add(name)};const stop=e=>{e.preventDefault();mobile.delete(name)};button.addEventListener('pointerdown',start);button.addEventListener('pointerup',stop);button.addEventListener('pointercancel',stop);button.addEventListener('pointerleave',stop)});
document.querySelector('#touch-swing').addEventListener('pointerdown',e=>{e.preventDefault();swing()});
document.querySelector('#touch-use').addEventListener('pointerdown',e=>{e.preventDefault();interact()});

const look=document.querySelector('#touch-look');look.addEventListener('pointerdown',e=>{e.preventDefault();lookPointer={id:e.pointerId,x:e.clientX,y:e.clientY};dragLook=true;look.setPointerCapture?.(e.pointerId)});look.addEventListener('pointermove',e=>{if(!dragLook||e.pointerId!==lookPointer?.id)return;e.preventDefault();const dx=e.clientX-lookPointer.x,dy=e.clientY-lookPointer.y;player.yaw-=dx*.004;player.pitch-=dy*.004;player.pitch=clamp(player.pitch,-1.35,1.35);lookPointer.x=e.clientX;lookPointer.y=e.clientY});const stopLook=e=>{dragLook=false;lookPointer=null};look.addEventListener('pointerup',stopLook);look.addEventListener('pointercancel',stopLook);

animate();

