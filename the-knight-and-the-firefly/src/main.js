import {Input} from './input.js?v=4';
import * as audio from './audio.js';
import * as art from './art.js';
const $=id=>document.getElementById(id),canvas=$('world'),c=canvas.getContext('2d'),input=new Input();
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), approach=(v,target,d)=>v<target?Math.min(v+d,target):Math.max(v-d,target);
const overlap=(a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y;
const platforms=[{x:0,y:610,w:530,h:110},{x:670,y:610,w:610,h:110},{x:260,y:460,w:155,h:28},{x:760,y:460,w:180,h:28},{x:1000,y:340,w:180,h:28}];
let k,f,crate,berries,particles,pulses,state='TITLE',last=0,clock=0;
function reset(){k={x:100,y:540,w:48,h:64,vx:0,vy:0,ground:false,coyote:0,buffer:0,boost:0,sx:1,sy:1,safe:[100,540],rescue:0};f={x:200,y:430,vx:0,vy:0};crate={x:370,y:550,w:60,h:60,vy:0};berries=[[320,360],[850,280],[1130,200]].map(([x,y])=>({x,y,got:false}));particles=[];pulses=[]}
reset();
const menuIds=['start','swap','mode'];let selection=0,navLatch=0;function highlight(){menuIds.forEach((id,i)=>$(id).classList.toggle('selected',i===selection))}function navigate(a){const axis=Math.abs(a.menuX)>=Math.abs(a.menuY)?a.menuX:a.menuY;const dir=Math.abs(axis)>.55?Math.sign(axis):0;if(dir&&!navLatch){selection=(selection+dir+menuIds.length)%menuIds.length;highlight();audio.sound('berry')}navLatch=dir;if(a.confirm&&!input.joined)$(menuIds[selection]).click()}function menu(){selection=0;navLatch=0;highlight(); $('menu').hidden=state==='PLAYING';$('subtitle').textContent=state==='TITLE'?'Press any button on each controller to join':'Paused — swap roles or keep playing';$('start').textContent=state==='TITLE'?'▶ Play':'▶ Resume'}
function start(){audio.unlock();state='PLAYING';menu()}
function pause(){if(state==='TITLE')return;state=state==='PLAYING'?'PAUSE':'PLAYING';menu()}
function swap(){input.swap();audio.sound('join')}
function mode(){input.sparkle=!input.sparkle;$('mode').textContent=input.sparkle?'✨ Sparkle':'⚡ Trickster'}
function mute(){ $('mute').textContent=audio.toggle()?'🔇':'♫'}
$('quickSwap').onclick=swap;$('start').onclick=start;$('pause').onclick=pause;$('swap').onclick=swap;$('mode').onclick=mode;$('mute').onclick=mute;
window.addEventListener('pointerdown',audio.unlock);window.addEventListener('keydown',audio.unlock);
canvas.addEventListener('pointermove',e=>{if(e.pointerType!=='mouse')return;const r=canvas.getBoundingClientRect();input.mouse=[(e.clientX-r.left)*1280/r.width,(e.clientY-r.top)*720/r.height]});
canvas.addEventListener('pointerleave',()=>input.mouse=null);canvas.addEventListener('pointerdown',()=>{input.click=true});
function burst(x,y,n=12){for(let i=0;i<n;i++){const a=Math.random()*Math.PI*2,s=30+Math.random()*110;particles.push({x,y,vx:Math.cos(a)*s,vy:Math.sin(a)*s,life:.6+Math.random()*.4})}}
function pulse(){pulses.push({x:f.x,y:f.y,age:0});burst(f.x,f.y);audio.sound('pulse');if(Math.hypot(f.x-k.x-k.w/2,f.y-k.y-k.h/2)<95)k.boost=2.5;if(k.rescue)restore()}
function restore(){[k.x,k.y]=k.safe;k.vx=k.vy=0;k.rescue=0;burst(k.x+24,k.y+32);audio.sound('bubble')}
function horizontal(body,dx,solids){body.x+=dx;for(const p of solids)if(overlap(body,p)){body.x=dx>0?p.x-body.w:p.x+p.w;body.vx=0}body.x=clamp(body.x,0,1280-body.w)}
function vertical(body,dt,solids){const old=body.y;body.y+=body.vy*dt;let landed=false;for(const p of solids)if(overlap(body,p)){if(body.vy>=0&&old+body.h<=p.y+2){body.y=p.y-body.h;landed=true;body.vy=0}else if(body.vy<0&&old>=p.y+p.h-2){body.y=p.y+p.h;body.vy=0}}return landed}
function step(dt,a){
 if(a.fx||a.fy)input.mouse=null;
 let fx=a.fx,fy=a.fy;if(input.mouse){fx=clamp((input.mouse[0]-f.x)/45,-1,1);fy=clamp((input.mouse[1]-f.y)/45,-1,1)}
 const mag=Math.max(1,Math.hypot(fx,fy));f.vx=approach(f.vx,fx/mag*340,1800*dt);f.vy=approach(f.vy,fy/mag*340,1800*dt);f.x=clamp(f.x+f.vx*dt,25,1255);f.y=clamp(f.y+f.vy*dt,25,695);
 if(a.pulse)pulse();k.boost=Math.max(0,k.boost-dt);if(Math.hypot(f.x-k.x-24,f.y-k.y-32)<95)k.boost=2.5;
 for(const b of berries)if(!b.got&&Math.hypot(f.x-b.x,f.y-b.y)<(a.pulse?90:48)){b.got=true;burst(b.x,b.y);audio.sound('berry')}
 if(k.rescue){k.rescue-=dt;const q=Math.min(1,dt*7);k.x+=(k.safe[0]-k.x)*q;k.y+=(k.safe[1]-k.y)*q;if(k.rescue<=0)restore()}
 else{
 k.buffer=a.jump?.14:Math.max(0,k.buffer-dt);k.coyote=k.ground?.14:Math.max(0,k.coyote-dt);
 if(k.buffer>0&&k.coyote>0){k.vy=-590*Math.sqrt(k.boost>0?1.35:1);k.ground=false;k.coyote=k.buffer=0;k.sx=.85;k.sy=1.18;audio.sound('jump');burst(k.x+24,k.y+64,5)}
 if(!a.hold&&k.vy< -220)k.vy=-220;
 k.vx=approach(k.vx,a.kx*300,(a.kx?1700:2200)*dt);
 const dx=k.vx*dt;const probe={...k,x:k.x+dx};if(overlap(probe,crate)&&dx){horizontal(crate,dx,platforms)}
 horizontal(k,dx,[...platforms,crate]);
 const was=k.ground;k.vy=Math.min(k.boost>0?260:850,k.vy+1500*dt);k.ground=vertical(k,dt,[...platforms,crate]);if(k.ground&&!was){k.sx=1.2;k.sy=.8;burst(k.x+24,k.y+64,5)}
 if(k.ground&&platforms.some(p=>Math.abs(k.y+k.h-p.y)<1&&k.x>p.x+5&&k.x+k.w<p.x+p.w-5))k.safe=[k.x,k.y];
 if(k.y>730){k.rescue=.8;k.y=690;k.vx=k.vy=0;audio.sound('bubble')}
 }
 crate.vy=Math.min(800,crate.vy+1500*dt);vertical(crate,dt,platforms);if(crate.y>740){crate.x=370;crate.y=550;crate.vy=0}
 k.sx=approach(k.sx,1,2*dt);k.sy=approach(k.sy,1,2*dt);
 for(const p of particles){p.x+=p.vx*dt;p.y+=p.vy*dt;p.life-=dt}particles=particles.filter(p=>p.life>0);for(const p of pulses)p.age+=dt;pulses=pulses.filter(p=>p.age<.55)
}
function draw(){art.background(c,clock);c.fillStyle='#72c7dc';c.fillRect(530,660,140,60);for(let x=535;x<670;x+=28){c.strokeStyle='#d5faff';c.beginPath();c.arc(x,670+Math.sin(clock*3+x)*3,10,0,Math.PI);c.stroke()}
 for(const p of platforms)art.platform(c,p);art.crate(c,crate);for(const b of berries)if(!b.got)art.berry(c,b.x,b.y,clock);art.knight(c,k,clock);if(k.rescue)art.bubble(c,k.x+24,k.y+32);art.firefly(c,f,clock);
 for(const p of pulses){c.beginPath();c.arc(p.x,p.y,8+82*Math.min(1,p.age/.35),0,Math.PI*2);c.strokeStyle='rgba(255,210,75,'+(1-p.age/.55)+')';c.lineWidth=5;c.stroke()}
 for(const p of particles){c.globalAlpha=Math.min(1,p.life*2);c.fillStyle='#ffda69';c.beginPath();c.arc(p.x,p.y,3,0,Math.PI*2);c.fill()}c.globalAlpha=1;
 c.font='bold 28px system-ui';c.fillStyle='#36516a';c.fillText('★ '+berries.filter(b=>b.got).length+' / 3',1090,105);
}
function frame(now){const dt=Math.min(.033,(now-last)/1000||0);last=now;clock+=dt;const a=input.poll();if(input.joined){audio.unlock();audio.sound('join')}const before=state;if(input.swapEdge)swap();if(state==='PLAYING'){if(input.pauseEdge)pause()}else if(input.pauseEdge&&!input.joined){start()}else{navigate(a)}if(a.mute)mute();if(a.reset)reset();
 if(state==='TITLE')$('subtitle').textContent=input.slots.some(x=>x!==null)?'🎮 Stick / D-pad: choose · A: confirm · Start: play':'Press any button to join · One or two controllers';
 for(const [i,id] of ['k','f'].entries()){ $(id+'status').textContent=input.slots[i]!==null?'🎮 ✓':'🎮 …';$(i?'flyCard':'knightCard').style.transform=a.active[i]?'scale(1.05)':'none'}
 $('status').textContent=(input.slots.filter(x=>x!==null).length===1?(input.slots[0]!==null?'🛡️ Knight':'✨ Firefly')+' · Select / L3 to swap': '')+' '+input.slots.map((s,i)=>s===null&&input.ever[i]?(i?'✨':'🛡️')+' controller sleeping — press to wake':'').filter(Boolean).join(' · ');
 if(state==='PLAYING'&&before==='PLAYING')step(dt,input.swapEdge?{...a,kx:0,fx:0,fy:0,jump:false,pulse:false}:a);draw();requestAnimationFrame(frame)}
menu();requestAnimationFrame(frame);
