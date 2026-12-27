/* SkyFlow original arcade simulation. All distances are fictional game units. */
(function(root){
'use strict';
const W=1000,H=620,TAU=Math.PI*2,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y),angle=(a,b)=>Math.atan2(b.y-a.y,b.x-a.x),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const RUNWAYS=[{id:'A',entry:{x:325,y:220},end:{x:785,y:220},approach:{x:215,y:220},heading:0,color:'#f9c875'},{id:'B',entry:{x:675,y:425},end:{x:215,y:425},approach:{x:785,y:425},heading:Math.PI,color:'#e9a5cb'}];
const TYPES=[{name:'JET',speed:53,turn:1.7,radius:11,color:'#f9c875',runways:[0]},{name:'REG',speed:43,turn:2.15,radius:10,color:'#85d9e8',runways:[0,1]},{name:'PROP',speed:32,turn:2.6,radius:9,color:'#e9a5cb',runways:[1]}];
function smooth(points){let a=points;for(let k=0;k<2;k++){let b=[a[0]];for(let i=1;i<a.length;i++){const p=a[i-1],q=a[i];b.push({x:.75*p.x+.25*q.x,y:.75*p.y+.25*q.y},{x:.25*p.x+.75*q.x,y:.25*p.y+.75*q.y})}b.push(a.at(-1));a=b}let out=[a[0]];for(let p of a.slice(1))if(dist(p,out.at(-1))>=5)out.push(p);if(dist(out.at(-1),a.at(-1))>.01)out.push(a.at(-1));return out}
function routeFor(p,points,lane=null){const a=[{x:p.x,y:p.y},...points.filter(q=>Number.isFinite(q.x)&&Number.isFinite(q.y)).map(q=>({x:clamp(q.x,18,W-18),y:clamp(q.y,18,H-18)}))];if(lane!==null){const r=RUNWAYS[lane];if(!p.type.runways.includes(lane))return null;while(a.length>1&&dist(a.at(-1),r.entry)<100)a.pop();a.push({x:r.approach.x-Math.cos(r.heading)*75,y:r.approach.y});const b=smooth(a).slice(1);b.push(r.approach,r.entry);return b}return smooth(a).slice(1)}
function advance(p,dt){
 if(p.state==='landing'){p.x+=Math.cos(p.a)*p.speed*dt;p.y+=Math.sin(p.a)*p.speed*dt;p.remaining-=dt;return}
 let target=p.route[0];while(target&&dist(p,target)<Math.max(14,p.speed/p.type.turn*1.35)&&p.route.length>1){p.route.shift();target=p.route[0]}
 if(target&&p.route.length===1&&p.lane===null&&dist(p,target)<12){p.route.shift();target=null}
 let desired=p.a;
 if(target){let look=target;for(let i=1;i<p.route.length&&dist(p,look)<Math.max(20,p.speed*.45);i++)look=p.route[i];desired=angle(p,look)}else{
 // Unassigned aircraft continue forward, turning gently back before reaching the boundary.
 const m=65+p.speed*.4;if((p.x<m&&Math.cos(p.a)<0)||(p.x>W-m&&Math.cos(p.a)>0)||(p.y<m&&Math.sin(p.a)<0)||(p.y>H-m&&Math.sin(p.a)>0))desired=angle(p,{x:W/2,y:H/2});
 }
 p.a=wrap(p.a+clamp(wrap(desired-p.a),-p.type.turn*dt,p.type.turn*dt));p.x+=Math.cos(p.a)*p.speed*dt;p.y+=Math.sin(p.a)*p.speed*dt;
 if(p.lane!==null&&p.route.length===1){const r=RUNWAYS[p.lane];if(dist(p,r.entry)<24&&Math.abs(wrap(p.a-r.heading))>=.65){p.route=[{x:r.approach.x-Math.cos(r.heading)*95,y:r.approach.y},r.approach,r.entry]}}
 // Edge guard keeps planes in the visible airspace instead of teleporting.
 if(p.x<12||p.x>W-12||p.y<12||p.y>H-12){p.x=clamp(p.x,12,W-12);p.y=clamp(p.y,12,H-12);if(!target)p.a=angle(p,{x:W/2,y:H/2})}
}
function arrival(p){if(p.lane===null||p.route.length>5)return false;const r=RUNWAYS[p.lane];return dist(p,r.entry)<21&&Math.abs(wrap(p.a-r.heading))<.65}
function copy(p){return {...p,route:p.route.slice()}}
function forecast(planes,seconds=4,runways=[0,0]){const busy=runways.slice();const sim=planes.filter(p=>p.state==='air').map(copy),risks=new Map();for(let t=0;t<=seconds;t+=.2){const airborne=sim.filter(p=>!p.predLanded);for(let i=0;i<airborne.length;i++)for(let j=i+1;j<airborne.length;j++){const a=airborne[i],b=airborne[j];if(dist(a,b)<a.type.radius+b.type.radius+11){const level=t<=1.2?3:t<=2.6?2:1;risks.set(a.id,Math.max(risks.get(a.id)||0,level));risks.set(b.id,Math.max(risks.get(b.id)||0,level));}}for(let i=0;i<2;i++)busy[i]=Math.max(0,busy[i]-.2);for(const p of airborne){advance(p,.2);if(arrival(p)){if(busy[p.lane]>0){p.route=[];p.a=RUNWAYS[p.lane].heading;p.lane=null}else{busy[p.lane]=4;p.predLanded=true}}}}return risks}
class Game{
 constructor(random=Math.random){this.random=random;this.reset()}
 reset(){this.planes=[];this.time=0;this.score=0;this.next=0;this.id=0;this.runway=[0,0];this.ended=false;this.events=[];this.level=1}
 interval(){const base=Math.max(2.9,8.2-this.time*.037);const wave=1+.15*Math.sin(this.time/12);return base*wave}
 spawn(){const type=TYPES[this.id===0?0:this.id===1?2:this.id===2?1:Math.floor(this.random()*3)];for(let k=0;k<16;k++){const edge=this.id===0?0:Math.floor(this.random()*4),s=.17+this.random()*.66;const pos=this.id===0?{x:48,y:220}:edge===0?{x:38,y:H*s}:edge===1?{x:W-38,y:H*s}:edge===2?{x:W*s,y:38}:{x:W*s,y:H-38};if(this.planes.some(p=>dist(p,pos)<105))continue;const a=this.id===0?0:angle(pos,{x:W*(.36+.28*this.random()),y:H*(.32+.36*this.random())});this.planes.push({...pos,a,speed:type.speed,type,id:++this.id,route:[],lane:null,state:'air'});this.events.push('spawn');return true}return false}
 assign(id,points,lane=null){const p=this.planes.find(p=>p.id===id&&p.state==='air');if(!p||points.length<1||points.length>400||lane!==null&&!RUNWAYS[lane])return false;const route=routeFor(p,points,lane);if(!route||route.length<1)return false;p.route=route;p.lane=lane;this.events.push('route');return true}
 step(dt){if(this.ended)return;this.time+=dt;this.level=Math.min(9,1+Math.floor(this.time/30));for(let i=0;i<2;i++)this.runway[i]=Math.max(0,this.runway[i]-dt);
 if(this.time>=this.next){if(this.spawn())this.next=this.time+this.interval();else this.next=this.time+.8}
 for(const p of this.planes){advance(p,dt);if(p.state==='air'&&arrival(p)){const r=RUNWAYS[p.lane];if(this.runway[p.lane]>0){p.route=[];p.lane=null;p.a=r.heading;p.x=r.entry.x;p.y=r.entry.y;this.events.push('goaround')}else{this.runway[p.lane]=4;p.state='landing';p.remaining=3.6;p.a=r.heading;p.x=r.entry.x;p.y=r.entry.y;p.speed=88;p.route=[];this.events.push('touchdown')}}}
 const air=this.planes.filter(p=>p.state==='air');for(let i=0;i<air.length;i++)for(let j=i+1;j<air.length;j++)if(dist(air[i],air[j])<air[i].type.radius+air[j].type.radius){this.ended=true;this.crash=[air[i].id,air[j].id];this.events.push('crash');return}
 this.planes=this.planes.filter(p=>{if(p.state==='landing'&&p.remaining<=0){this.score++;this.events.push('landed');return false}return true});
 }
}
const API={W,H,RUNWAYS,TYPES,Game,dist,angle,wrap,clamp,smooth,routeFor,forecast,advance,arrival};if(typeof module!=='undefined')module.exports=API;else root.Sky=API;
})(typeof window!=='undefined'?window:globalThis);
