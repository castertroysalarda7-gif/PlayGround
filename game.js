(() => {
  const canvas = document.getElementById('gameCanvas');
  const ctx = canvas.getContext('2d');
  const $ = (id) => document.getElementById(id);
  const ui = {
    timer: $('timer'), timerBar: $('timerBar'), roster: $('rosterList'), count: $('rosterCount'),
    hint: $('interactionHint'), toast: $('toast'), world: $('worldLabel'), start: $('startOverlay'),
    result: $('resultOverlay'), resultTitle: $('resultTitle'), resultMessage: $('resultMessage'), resultSymbol: $('resultSymbol'),
  };
  const COLORS = ['#efa98d', '#8ac2ae', '#d4b66b', '#a99dd7', '#e58f9f'];
  const studentData = [
    {name:'Mia Santos', role:'ART CLUB', x:300, y:190, color:COLORS[0], initial:'M'},
    {name:'Noah Reyes', role:'LIBRARY', x:435, y:250, color:COLORS[1], initial:'N'},
    {name:'Lia Cruz', role:'CHOIR', x:90, y:410, color:COLORS[2], initial:'L'},
    {name:'Ethan Lim', role:'SCIENCE', x:380, y:485, color:COLORS[3], initial:'E'},
    {name:'Bea Garcia', role:'CLASS 6', x:660, y:270, color:COLORS[4], initial:'B'},
  ];
  const buildings = [
    {x:95,y:42,w:230,h:118,h:54,name:'ACADEMIC WING',wall:'#bba880',roof:'#d4c6a2',trim:'#8e775a',accent:'#506e60'},
    {x:420,y:55,w:168,h:108,h:45,name:'LIBRARY',wall:'#b8aa89',roof:'#718d7b',trim:'#887958',accent:'#f0d59b'},
    {x:29,y:258,w:124,h:93,h:42,name:'CHAPEL',wall:'#d0c2a0',roof:'#986f65',trim:'#826653',accent:'#e4d8b6'},
    {x:512,y:355,w:192,h:127,h:48,name:'SCHOOL GYM',wall:'#b3b391',roof:'#7e9984',trim:'#7d765c',accent:'#e8e4c8',safe:true},
    {x:126,y:390,w:151,h:91,h:38,name:'CANTEEN',wall:'#cfb286',roof:'#b57853',trim:'#8d654c',accent:'#f4ddb0'},
  ];
  const paths = [
    {x:298,y:146,w:48,h:179}, {x:194,y:282,w:340,h:42}, {x:480,y:151,w:38,h:150},
    {x:477,y:281,w:193,h:39}, {x:338,y:302,w:38,h:185}, {x:255,y:426,w:150,h:31},
    {x:535,y:307,w:38,h:80}, {x:385,y:235,w:113,h:33},
  ];
  const trees = [
    [53,76,1],[358,74,.85],[378,139,.7],[610,90,.95],[633,171,.75],[190,199,.8],[33,205,.9],[174,349,.8],
    [328,387,.95],[457,415,.72],[732,359,.9],[714,515,1],[433,527,.95],[302,523,.82],[65,490,.9],[26,367,.7],[746,218,.8],
    [367,248,.55],[610,227,.65],[280,365,.65],[460,330,.7],[566,510,.85],[86,548,.7],[672,90,.68]
  ];
  const flowers = Array.from({length:55}, (_,i)=>({x:28+(i*137%704),y:22+(i*83%530),c:i%3?'#e4d6a0':'#d69f8e'}));
  let dpr=1, width=0, height=0, running=false, lastFrame=0, remaining=90, toastTimer=0, audio=null, soundOn=true, invulnerable=0;
  let player, students, zombies, trail, health, rescued, elapsed;
  const keys = new Set();
  // The rally point sits just outside the gym doors so it is always reachable.
  const gym={x:610,y:338,r:52};
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
  const rectContains=(x,y,r)=>x>r.x-12&&x<r.x+r.w+12&&y>r.y-12&&y<r.y+r.h+12;
  function resize(){const box=canvas.getBoundingClientRect();dpr=Math.min(window.devicePixelRatio||1,2);width=box.width;height=box.height;canvas.width=Math.round(width*dpr);canvas.height=Math.round(height*dpr);ctx.setTransform(dpr,0,0,dpr,0,0)}
  window.addEventListener('resize',resize);resize();
  function project(x,y,z=0){const scale=Math.min(width/1000, height/530,1.25);return {x:width*.465+(x-player.x-y+player.y)*.78*scale,y:height*.585+((x-player.x)+(y-player.y))*.385*scale-z*scale,r:scale}}
  function poly(points,fill,stroke,lineWidth=1){ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=lineWidth;ctx.stroke()}}
  function roundedRect(x,y,w,h,r,fill,stroke){ctx.beginPath();ctx.roundRect(x,y,w,h,r);ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1;ctx.stroke()}}
  function reset(){
    player={x:360,y:302,faceX:1,faceY:0,step:0};students=studentData.map((s,i)=>({...s,state:'lost',followIndex:i}));
    zombies=[{x:190,y:244,v:19},{x:530,y:217,v:17},{x:270,y:490,v:18},{x:685,y:320,v:16},{x:55,y:315,v:16}];
    trail=[];for(let i=0;i<300;i++)trail.push({x:player.x,y:player.y});
    health=3;rescued=0;remaining=90;elapsed=0;invulnerable=0;running=false;lastFrame=0;keys.clear();ui.count.textContent='0 / 5';renderRoster();updateTimer();
  }
  function renderRoster(){ui.roster.innerHTML=students.map(s=>`<div class="roster-item ${s.state==='safe'?'safe':''} ${s.state==='lost'?'missing':''}"><span class="avatar" style="background:${s.color}">${s.initial}</span><span class="name">${s.name}</span><span class="role">${s.state==='safe'?'SAFE':s.state==='following'?'WITH YOU':s.role}</span></div>`).join('')}
  function updateTimer(){const s=Math.max(0,Math.ceil(remaining));ui.timer.textContent=`${String(Math.floor(s/60)).padStart(2,'0')}:${String(s%60).padStart(2,'0')}`;ui.timerBar.style.width=`${Math.max(0,remaining/90*100)}%`;ui.timerBar.style.background=remaining<22?'#ff8c70':'#d9ff79';ui.timer.style.color=remaining<22?'#ff9b7e':''}
  function audioBeep(freq=550,duration=.12){if(!soundOn)return;try{audio ||= new (window.AudioContext||window.webkitAudioContext)();const osc=audio.createOscillator(),gain=audio.createGain();osc.connect(gain);gain.connect(audio.destination);osc.frequency.value=freq;osc.type='sine';gain.gain.setValueAtTime(.045,audio.currentTime);gain.gain.exponentialRampToValueAtTime(.001,audio.currentTime+duration);osc.start();osc.stop(audio.currentTime+duration)}catch(_){}}
  let toastTimeout;
  function showToast(text){ui.toast.textContent=text;ui.toast.classList.add('visible');clearTimeout(toastTimeout);toastTimeout=setTimeout(()=>ui.toast.classList.remove('visible'),1700)}
  function interact(){if(!running)return;let closest=null,dd=Infinity;for(const s of students){if(s.state!=='lost')continue;const d=dist(player,s);if(d<35&&d<dd){closest=s;dd=d}}
    if(closest){closest.state='following';rescued++;renderRoster();ui.count.textContent=`${students.filter(s=>s.state==='safe').length} / 5`;showToast(`${closest.name} is with you — head for the gym!`);audioBeep(660);return}
    const following=students.filter(s=>s.state==='following');if(following.length&&dist(player,gym)<75){evacuate();return}
    if(!closest)showToast(following.length?'Keep moving — the gym is marked in green.':'No one close by. Search the campus.');
  }
  function evacuate(){for(const s of students)if(s.state==='following')s.state='safe';renderRoster();const safe=students.filter(s=>s.state==='safe').length;ui.count.textContent=`${safe} / 5`;audioBeep(800,.2);showToast(`${safe} of 5 classmates safe in the gym!`);if(safe===5)finish(true)}
  function finish(win){running=false;keys.clear();ui.resultTitle.textContent=win?'EVERYONE’S SAFE.':'THE BELL HAS RUNG.';ui.resultMessage.textContent=win?`You got all five classmates to the gym with ${Math.ceil(remaining)} seconds to spare. Together, you made it through.`:`You brought ${students.filter(s=>s.state==='safe').length} classmates to safety. The campus is quiet now—but your story doesn’t have to end here.`;ui.resultSymbol.textContent=win?'✳':'◷';ui.result.classList.remove('hidden');audioBeep(win?880:200,.3)}
  function start(){reset();ui.start.classList.add('hidden');ui.result.classList.add('hidden');running=true;lastFrame=performance.now();if(audio&&audio.state==='suspended')audio.resume();audioBeep(540)}
  function drawGround(){
    const corners=[[0,0],[760,0],[760,580],[0,580]].map(([x,y])=>project(x,y));
    poly(corners,'#526d50');
    // softly varied lawns and school grounds
    for(const f of flowers){const p=project(f.x,f.y);if(p.x<-5||p.x>width+5||p.y<0||p.y>height)continue;ctx.globalAlpha=.38;ctx.fillStyle=f.c;ctx.beginPath();ctx.arc(p.x,p.y,1.2*p.r,0,Math.PI*2);ctx.fill();ctx.globalAlpha=1}
    // campus edge and painted pathways
    poly([[0,0],[760,0],[760,580],[0,580]].map(([x,y])=>project(x,y)),'#0000','#a2ad7840',2);
    for(const path of paths){const pts=[[path.x,path.y],[path.x+path.w,path.y],[path.x+path.w,path.y+path.h],[path.x,path.y+path.h]].map(([x,y])=>project(x,y));poly(pts,'#c2b995','#d7ceae44',1)}
    // small paving joints on the central quadrangle
    for(let x=305;x<459;x+=24){const a=project(x,272),b=project(x,314);ctx.strokeStyle='#8c8b6a50';ctx.lineWidth=.7;ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke()}
    // perimeter wall and gate
    for(let x=0;x<760;x+=34){const a=project(x,0),b=project(x+24,0);ctx.strokeStyle='#d0c598';ctx.lineWidth=2;ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke()}
    const gate=project(367,0);ctx.fillStyle='#f1d893';ctx.fillRect(gate.x-15,gate.y-3,30,4);
  }
  function drawBuilding(b){
    const p=[[b.x,b.y],[b.x+b.w,b.y],[b.x+b.w,b.y+b.h],[b.x,b.y+b.h]].map(([x,y])=>project(x,y));const lift=b.h;
    // cast shadow
    ctx.save();ctx.globalAlpha=.27;poly(p.map(q=>({x:q.x+lift*.54,y:q.y+lift*.42})),'#122019');ctx.restore();
    const top=p.map(q=>({x:q.x,y:q.y-lift*q.r}));
    poly([p[1],p[2],top[2],top[1]],shade(b.wall,-24));poly([p[2],p[3],top[3],top[2]],shade(b.wall,-11));
    poly(top,b.roof,'#f1e6c06a',1);
    // roof inset & ridge
    const inset=top.map((q,i)=>{const c=top.reduce((a,v)=>({x:a.x+v.x/4,y:a.y+v.y/4}),{x:0,y:0});return {x:q.x+(c.x-q.x)*.1,y:q.y+(c.y-q.y)*.1}});
    poly(inset,shade(b.roof,8),'#ffffff25',1);
    ctx.strokeStyle='#ffffff39';ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(top[0].x,top[0].y);ctx.lineTo(top[2].x,top[2].y);ctx.stroke();
    // windows on visible front walls
    for(let i=1;i<=3;i++){const t=i/4;const x=p[3].x+(p[2].x-p[3].x)*t,y=p[3].y+(p[2].y-p[3].y)*t;const h=lift*.43*p[3].r;ctx.fillStyle='#557a75';ctx.fillRect(x-4*top[0].r,y-h,7*top[0].r,h*.55);ctx.fillStyle='#e9d79e';ctx.fillRect(x-4*top[0].r,y-h,7*top[0].r,1.4)}
    // entrance / sign
    const mid={x:(p[0].x+p[1].x)/2,y:(p[0].y+p[1].y)/2};ctx.fillStyle='#634f3c';ctx.fillRect(mid.x-6,mid.y-lift*.42*top[0].r,12*top[0].r,lift*.42*top[0].r);ctx.fillStyle='#f0d69c';ctx.fillRect(mid.x-7,mid.y-lift*.48*top[0].r,14*top[0].r,3*top[0].r);
    // labeled plaques float above roof
    const center=project(b.x+b.w*.51,b.y+b.h*.48,lift+9);ctx.font=`600 ${Math.max(6,8*center.r)}px "DM Mono",monospace`;ctx.textAlign='center';ctx.fillStyle='#f1efda';ctx.globalAlpha=.88;ctx.fillText(b.name,center.x,center.y);ctx.globalAlpha=1;
    if(b.safe){const q=project(b.x+b.w*.53,b.y+b.h*.77,lift+1);ctx.fillStyle='#d9ff79';ctx.beginPath();ctx.arc(q.x,q.y,3.4*q.r,0,Math.PI*2);ctx.fill();ctx.fillStyle='#1d2b20';ctx.font=`bold ${9*q.r}px sans-serif`;ctx.fillText('✚',q.x,q.y+3*q.r);}
  }
  function shade(hex,amt){let n=parseInt(hex.slice(1),16),r=clamp((n>>16)+amt,0,255),g=clamp(((n>>8)&255)+amt,0,255),b=clamp((n&255)+amt,0,255);return `rgb(${r},${g},${b})`}
  function drawTree(x,y,s){const p=project(x,y),r=p.r*s;ctx.fillStyle='#17221c65';ctx.beginPath();ctx.ellipse(p.x+2*r,p.y+3*r,r*1.7,r*.7,-.2,0,Math.PI*2);ctx.fill();
    poly([{x:p.x,y:p.y},{x:p.x+r*.72,y:p.y-r*.55},{x:p.x+r*.7,y:p.y-r*3.2},{x:p.x,y:p.y-r*2.55}],'#765d40');
    const shades=['#466b4c','#587b4d','#668550','#385b47'];for(let i=0;i<4;i++){const cx=p.x+(i%2?1:-1)*r*.56,cy=p.y-r*(1.7+Math.floor(i/2)*.62);ctx.fillStyle=shades[i];ctx.beginPath();ctx.ellipse(cx,cy,r*(1.22-i*.08),r*(.95-i*.045),-.3,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#a5b47538';ctx.lineWidth=1;ctx.stroke()}}
  function drawSafeZone(){const p=project(gym.x,gym.y);ctx.save();ctx.globalAlpha=.77;ctx.fillStyle='#d9ff7929';ctx.strokeStyle='#d9ff79';ctx.lineWidth=1.5;ctx.setLineDash([6,5]);ctx.beginPath();ctx.ellipse(p.x,p.y,53*p.r,27*p.r,-.36,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.setLineDash([]);ctx.restore();if(Math.sin(elapsed*3)>0){ctx.fillStyle='#d9ff79';ctx.font=`bold ${9*p.r}px "DM Mono",monospace`;ctx.textAlign='center';ctx.fillText('SAFE ZONE',p.x,p.y+37*p.r)}}
  function drawCharacter(ent,type,walking=false){const p=project(ent.x,ent.y);const r=p.r;const bob=walking?Math.sin(elapsed*13+ent.x)*1.5*r:0;
    ctx.fillStyle='#111a1980';ctx.beginPath();ctx.ellipse(p.x,p.y+2*r,8*r,3*r,0,0,Math.PI*2);ctx.fill();
    if(type==='zombie'){ctx.fillStyle='#6a986b';ctx.beginPath();ctx.ellipse(p.x,p.y-8*r,7*r,10*r,.12,0,Math.PI*2);ctx.fill();ctx.fillStyle='#92b382';ctx.beginPath();ctx.arc(p.x,p.y-18*r,5.2*r,0,Math.PI*2);ctx.fill();ctx.fillStyle='#f3c16d';ctx.beginPath();ctx.arc(p.x-2*r,p.y-19*r,1*r,0,Math.PI*2);ctx.arc(p.x+2*r,p.y-19*r,1*r,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#47694e';ctx.lineWidth=2*r;ctx.beginPath();ctx.moveTo(p.x-5*r,p.y-9*r);ctx.lineTo(p.x-9*r,p.y-3*r);ctx.moveTo(p.x+5*r,p.y-9*r);ctx.lineTo(p.x+9*r,p.y-4*r);ctx.stroke();ctx.fillStyle='#e3a396';ctx.beginPath();ctx.ellipse(p.x,p.y-9*r,2*r,1*r,0,0,Math.PI*2);ctx.fill();return}
    // backpack and little articulated body
    ctx.fillStyle=type==='hero'?'#c3d982':shade(ent.color||'#d59b82',-20);roundedRect(p.x-6*r,p.y-12*r+bob,12*r,12*r,3*r,ctx.fillStyle);
    ctx.fillStyle=type==='hero'?'#d9ff79':ent.color||'#d59b82';ctx.beginPath();ctx.roundRect(p.x-5*r,p.y-15*r+bob,10*r,11*r,3*r);ctx.fill();
    ctx.fillStyle='#e4bd9b';ctx.beginPath();ctx.arc(p.x,p.y-21*r+bob,5*r,0,Math.PI*2);ctx.fill();
    ctx.fillStyle='#332c27';ctx.beginPath();ctx.arc(p.x,p.y-23*r+bob,5*r,Math.PI,Math.PI*2);ctx.fill();ctx.fillRect(p.x-5*r,p.y-23*r+bob,3*r,3*r);
    // arms / legs
    const swing=walking?Math.sin(elapsed*13+ent.x)*2*r:0;ctx.strokeStyle=type==='hero'?'#e4bd9b':'#dab598';ctx.lineWidth=2.2*r;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(p.x-4*r,p.y-12*r+bob);ctx.lineTo(p.x-7*r,p.y-6*r+bob+swing);ctx.moveTo(p.x+4*r,p.y-12*r+bob);ctx.lineTo(p.x+7*r,p.y-7*r+bob-swing);ctx.stroke();ctx.strokeStyle='#33423a';ctx.lineWidth=2.3*r;ctx.beginPath();ctx.moveTo(p.x-2*r,p.y-4*r+bob);ctx.lineTo(p.x-3*r,p.y+bob+swing);ctx.moveTo(p.x+2*r,p.y-4*r+bob);ctx.lineTo(p.x+3*r,p.y+bob-swing);ctx.stroke();
    if(type==='hero'){ctx.fillStyle='#f5f1dc';ctx.beginPath();ctx.arc(p.x,p.y-34*r,3.2*r,0,Math.PI*2);ctx.fill();ctx.fillStyle='#374537';ctx.font=`bold ${5*r}px sans-serif`;ctx.textAlign='center';ctx.fillText('✳',p.x,p.y-32*r)}
    if(type==='student'){const label=project(ent.x,ent.y);roundedRect(label.x-17*r,label.y-42*r,34*r,11*r,4*r,'#14211be8','#ffffff44');ctx.fillStyle='#fff7e8';ctx.font=`600 ${6.4*r}px "DM Sans",sans-serif`;ctx.textAlign='center';ctx.fillText(ent.name.split(' ')[0],label.x,label.y-34*r);ctx.fillStyle=ent.color;ctx.beginPath();ctx.arc(label.x+14*r,label.y-41*r,2*r,0,Math.PI*2);ctx.fill();}
    if(type==='follower'){ctx.fillStyle='#d9ff79';ctx.beginPath();ctx.arc(p.x,p.y-30*r,2*r,0,Math.PI*2);ctx.fill()}
  }
  function drawMap(){ctx.clearRect(0,0,width,height);const grd=ctx.createLinearGradient(0,0,0,height);grd.addColorStop(0,'#33483a');grd.addColorStop(1,'#182b24');ctx.fillStyle=grd;ctx.fillRect(0,0,width,height);drawGround();drawSafeZone();for(const b of buildings)drawBuilding(b);for(const t of trees)drawTree(t[0],t[1],t[2]);
    // painted school crosswalks and courtyard benches
    for(const [x,y] of [[350,248],[365,248],[380,248],[395,248]]){const p=project(x,y);ctx.fillStyle='#e9dfbd';ctx.beginPath();ctx.ellipse(p.x,p.y,4*p.r,2*p.r,-.35,0,Math.PI*2);ctx.fill()}
    for(const [x,y] of [[280,346],[442,347],[486,368]]){const p=project(x,y);poly([{x:p.x-6*p.r,y:p.y},{x:p.x,y:p.y-3*p.r},{x:p.x+6*p.r,y:p.y},{x:p.x,y:p.y+3*p.r}],'#745e42');ctx.fillStyle='#c69d64';ctx.fillRect(p.x-5*p.r,p.y-5*p.r,10*p.r,2*p.r)}
    const actors=[];for(const z of zombies)actors.push({depth:z.x+z.y,draw:()=>drawCharacter(z,'zombie',true)});
    for(const s of students){if(s.state==='lost')actors.push({depth:s.x+s.y,draw:()=>drawCharacter(s,'student',false)});else if(s.state==='following'){const idx=Math.max(0,trail.length-1-(s.followIndex+1)*15);const pt=trail[idx]||player;const angle=Math.atan2(player.y-pt.y,player.x-pt.x);const side=(s.followIndex%2?1:-1)*13;s.x=pt.x+Math.cos(angle+Math.PI/2)*side;s.y=pt.y+Math.sin(angle+Math.PI/2)*side;actors.push({depth:s.x+s.y,draw:()=>drawCharacter(s,'follower',true)})}}
    actors.push({depth:player.x+player.y,draw:()=>{if(invulnerable>0&&Math.floor(elapsed*14)%2===0)return;drawCharacter(player,'hero',player.step>0)}});actors.sort((a,b)=>a.depth-b.depth);for(const a of actors)a.draw();
    // threat / health indicators
    const p=project(player.x,player.y);for(let i=0;i<3;i++){ctx.fillStyle=i<health?'#ff987c':'#e5ebe055';ctx.font=`${13*p.r}px sans-serif`;ctx.fillText('♥',p.x-13*p.r+i*13*p.r,p.y-51*p.r)}
    const near=students.filter(s=>s.state==='lost').sort((a,b)=>dist(player,a)-dist(player,b))[0];const followed=students.some(s=>s.state==='following');let label='MAIN QUADRANGLE',best=Infinity;for(const b of buildings){const d=Math.hypot(player.x-(b.x+b.w/2),player.y-(b.y+b.h/2));if(d<best){best=d;label=b.name}}ui.world.innerHTML=`<span>◉</span> ${label}`;
    if(near&&dist(player,near)<36){ui.hint.innerHTML=`<kbd>E</kbd> &nbsp; HELP ${near.name.toUpperCase()}`;ui.hint.classList.add('visible')}else if(followed&&dist(player,gym)<86){ui.hint.innerHTML='<kbd>E</kbd> &nbsp; EVACUATE TO THE GYM';ui.hint.classList.add('visible')}else ui.hint.classList.remove('visible');
  }
  function update(dt){if(!running)return;elapsed+=dt;remaining-=dt;if(remaining<=0){remaining=0;updateTimer();finish(false);return}if(invulnerable>0)invulnerable-=dt;
    let dx=0,dy=0;if(keys.has('w')||keys.has('arrowup')){dx--;dy--}if(keys.has('s')||keys.has('arrowdown')){dx++;dy++}if(keys.has('a')||keys.has('arrowleft')){dx--;dy++}if(keys.has('d')||keys.has('arrowright')){dx++;dy--}
    const moving=dx!==0||dy!==0;if(moving){const n=Math.hypot(dx,dy);dx/=n;dy/=n;player.faceX=dx;player.faceY=dy;const speed=116;let nx=clamp(player.x+dx*speed*dt,18,742),ny=clamp(player.y+dy*speed*dt,18,562);if(!buildings.some(b=>rectContains(nx,player.y,b)))player.x=nx;if(!buildings.some(b=>rectContains(player.x,ny,b)))player.y=ny;player.step+=dt;trail.unshift({x:player.x,y:player.y});if(trail.length>300)trail.pop()}else player.step=0;
    for(const z of zombies){const d=dist(z,player);if(d>2){const ux=(player.x-z.x)/d,uy=(player.y-z.y)/d;let nx=z.x+ux*z.v*dt,ny=z.y+uy*z.v*dt;if(!buildings.some(b=>rectContains(nx,z.y,b)))z.x=clamp(nx,10,750);if(!buildings.some(b=>rectContains(z.x,ny,b)))z.y=clamp(ny,10,570)}if(d<22&&invulnerable<=0){health--;invulnerable=1.35;showToast(health?`Careful! ${health} ${health===1?'chance':'chances'} left.`:'You were overwhelmed — try again.');audioBeep(150,.22);if(health<=0){finish(false);return}}}
    // Friendly follow-distance updates and automatic gym check.
    const follows=students.filter(s=>s.state==='following');if(follows.length&&dist(player,gym)<47)evacuate();
    updateTimer();
  }
  function frame(now){const dt=Math.min(.04,(now-lastFrame)/1000||0);lastFrame=now;update(dt);drawMap();requestAnimationFrame(frame)}
  document.addEventListener('keydown',e=>{const k=e.key.toLowerCase();if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright',' '].includes(k))e.preventDefault();keys.add(k);if(k==='e'||k===' ')interact();if(k==='escape'&&running){running=false;ui.start.classList.remove('hidden')}});
  document.addEventListener('keyup',e=>keys.delete(e.key.toLowerCase()));window.addEventListener('blur',()=>keys.clear());
  $('startButton').addEventListener('click',start);$('restartButton').addEventListener('click',start);
  $('soundButton').addEventListener('click',()=>{soundOn=!soundOn;$('soundButton').innerHTML=soundOn?'♫ <span>SOUND</span>':'♪ <span>MUTED</span>';if(soundOn)audioBeep(520)});
  $('actionButton').addEventListener('pointerdown',e=>{e.preventDefault();interact()});
  document.querySelectorAll('.dpad button').forEach(button=>{const key={up:'w',down:'s',left:'a',right:'d'}[button.dataset.dir];button.addEventListener('pointerdown',e=>{e.preventDefault();button.setPointerCapture(e.pointerId);keys.add(key)});for(const event of ['pointerup','pointercancel','lostpointercapture'])button.addEventListener(event,()=>keys.delete(key))});
  reset();drawMap();requestAnimationFrame(frame);
})();
