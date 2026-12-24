export const deadzone=(x,y)=>{const m=Math.hypot(x,y);if(m<=.24)return [0,0];const s=Math.min(1,(m-.24)/.76)/m;return [x*s,y*s]};
export const pressed=b=>!!b&&(b.pressed||b.value>.35);
export function direction(p){let [x,y]=deadzone(p.axes[0]||0,p.axes[1]||0);const b=p.buttons;let dx=+pressed(b[15])-+pressed(b[14]),dy=+pressed(b[13])-+pressed(b[12]);if(p.mapping!=='standard'&&p.axes.length>9){const h=p.axes[9];const n=Math.round((h+1)*3.5);if(h>=-1.01&&h<=1.01&&Math.abs(h-(-1+n*2/7))<.07){dx||=[0,1,1,1,0,-1,-1,-1][n]||0;dy||=[-1,-1,0,1,1,1,0,-1][n]||0;}}return [dx||x,dy||y]}
export class Input{
 constructor(){this.slots=[null,null];this.ids=[null,null];this.keys=new Set;this.edges=new Set;this.prev=new Map;this.ready=new Map;this.mouse=null;this.click=false;this.sparkle=true;this.swapEdge=false;this.pauseEdge=false;this.joined=false;this.ever=[false,false];
 window.addEventListener('keydown',e=>{if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Tab'].includes(e.code))e.preventDefault();if(!this.keys.has(e.code))this.edges.add(e.code);this.keys.add(e.code)});
 window.addEventListener('keyup',e=>this.keys.delete(e.code));window.addEventListener('blur',()=>{this.keys.clear();this.edges.clear()});
 window.addEventListener('gamepaddisconnected',e=>{this.drop(e.gamepad.index);this.prev.delete(e.gamepad.index);this.ready.delete(e.gamepad.index)});
 window.addEventListener('gamepadconnected',e=>{const p=e.gamepad;const i=this.ids.findIndex((id,j)=>id===p.id&&this.slots[j]===null);if(i>=0&&!this.slots.includes(p.index))this.slots[i]=p.index});
 }
 drop(index){const i=this.slots.indexOf(index);if(i>=0)this.slots[i]=null}
 swap(){this.slots.reverse();this.ids.reverse();this.ever.reverse()}
 poll(){const pads=Array.from(navigator.getGamepads?.()||[]).filter(p=>p&&p.connected);this.joined=false;this.startEdge=false;this.swapEdge=this.edges.has('Tab');this.pauseEdge=this.edges.has('KeyP')||this.edges.has('Escape');
 for(const index of this.slots)if(index!==null&&!pads.some(p=>p.index===index))this.drop(index);
 const data=new Map;
 for(const p of pads){const raw=p.buttons.map(pressed);let armed=this.ready.get(p.index);if(!armed){armed=raw.map(v=>!v);this.ready.set(p.index,armed); // first visible press can wake a controller
 if(raw.some(Boolean)&&!this.slots.includes(p.index)){let i=this.ids.findIndex((id,j)=>id===p.id&&this.slots[j]===null);if(i<0)i=this.slots.indexOf(null);if(i>=0){this.slots[i]=p.index;this.ids[i]=p.id;this.ever[i]=true;this.joined=true;}}
 }
 raw.forEach((v,i)=>{if(!v)armed[i]=true});const held=raw.map((v,i)=>v&&armed[i]);const old=this.prev.get(p.index)||[];const edge=held.map((v,i)=>v&&!old[i]);this.prev.set(p.index,held);
 if(edge.some(Boolean)&&!this.slots.includes(p.index)){let i=this.ids.findIndex((id,j)=>id===p.id&&this.slots[j]===null);if(i<0)i=this.slots.indexOf(null);if(i>=0){this.slots[i]=p.index;this.ids[i]=p.id;this.ever[i]=true;this.joined=true}}
 if(this.slots.includes(p.index)){this.swapEdge||=!!edge[8]||!!edge[10];this.pauseEdge||=!!edge[9];this.startEdge||=edge.slice(0,4).some(Boolean)||!!edge[9]}data.set(p.index,{held,edge,dir:direction(p)});
 }
 const k=data.get(this.slots[0]),f=data.get(this.slots[1]);const key=(...a)=>a.some(x=>this.keys.has(x)),edge=(...a)=>a.some(x=>this.edges.has(x));
 const any=(a,n)=>!!a?.slice(0,n).some(Boolean);
 const menuPad=k||f;const result={menuX:menuPad?.dir[0]||0,menuY:menuPad?.dir[1]||0,confirm:!!(k?.edge.slice(0,4).some(Boolean)||f?.edge.slice(0,4).some(Boolean))||edge('Enter','Space'),start:this.startEdge,kx:k?.dir[0]||(+key('KeyD')-+key('KeyA')),jump:any(k?.edge,4)||edge('KeyW','Space'),hold:any(k?.held,4)||key('KeyW','Space'),fx:f?.dir[0]||(+key('ArrowRight')-+key('ArrowLeft')),fy:f?.dir[1]||(+key('ArrowDown')-+key('ArrowUp')),pulse:any(f?.edge,this.sparkle?8:1)||edge('Enter','ShiftRight')||this.click,reset:edge('KeyR'),mute:edge('KeyM'),active:[k,f].map(v=>!!v&&(v.held.some(Boolean)||Math.hypot(...v.dir)>.1))};this.edges.clear();this.click=false;return result;
 }
}