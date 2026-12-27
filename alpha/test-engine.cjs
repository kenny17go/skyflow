const assert=require('node:assert/strict'),S=require('./engine.js');
const {Game,TYPES,RUNWAYS,forecast,routeFor}=S;
function make(type,x,y,a,id=1){return {id,type,x,y,a,speed:type.speed,state:'air',route:[],lane:null}}
for(const [ti,lane] of [[0,0],[1,0],[1,1],[2,1]]){let g=new Game();g.next=Infinity; const r=RUNWAYS[lane],p=make(TYPES[ti],lane===0?80:920,r.entry.y-90,lane===0?0:Math.PI);g.planes=[p];assert(g.assign(p.id,[{x:r.approach.x,y:r.approach.y-30},r.entry],lane)); for(let i=0;i<60*40&&!g.score;i++)g.step(1/60);assert.equal(g.score,1,'successful approach '+ti+'/'+lane);}
let g=new Game();g.next=Infinity;g.planes=[make(TYPES[0],100,100,0)];assert.equal(g.assign(1,[RUNWAYS[1].entry],1),false);assert(g.assign(1,[{x:220,y:300}],null));assert(g.assign(1,[{x:250,y:100}],null));assert.equal(g.planes[0].route.at(-1).x,250);
const a=make(TYPES[0],300,100,0),b=make(TYPES[0],500,100,Math.PI,2);assert(forecast([a,b]).get(1)>=1);assert.equal(a.x,300);g.planes=[a,b];for(let i=0;i<600&&!g.ended;i++)g.step(1/60);assert(g.ended);g.reset();assert.equal(g.score,0);assert(!g.ended);
let h=new Game();h.time=180;assert(h.interval()<new Game().interval());console.log('PASS: 4 approach/type combinations, wrong runway, reroute, forecast purity, collision, reset, difficulty');
let seed=20261227;const rng=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
for(let i=0;i<300;i++){let g=new Game(rng);g.next=Infinity;let type=TYPES[i%3],lane=type.runways[i%type.runways.length];g.planes=[make(type,40+rng()*920,40+rng()*540,rng()*2*Math.PI)];assert(g.assign(1,[RUNWAYS[lane].entry],lane));for(let n=0;n<3600&&!g.score;n++)g.step(1/60);assert.equal(g.score,1,'random approach '+i)}
console.log('PASS: 300 seeded direct approaches from randomized position and heading');
// Regression: the reported approach from the wrong side must never receive a fixed upstream fix.
for(const lane of [0,1]){
 const r=RUNWAYS[lane],t=TYPES[1],dir=lane===0?1:-1;
 const p=make(t,r.entry.x+dir*220,r.entry.y-120,lane===0?Math.PI:0);
 const hand=[{x:r.entry.x+dir*110,y:r.entry.y-70},{x:r.entry.x+dir*40,y:r.entry.y-18},r.entry];
 const route=routeFor(p,hand,lane);assert.deepEqual(route.at(-1),r.entry);
 assert(route.every(q=>(q.x-r.entry.x)*dir>=-0.001),'no forced upstream waypoint');
 const before=JSON.stringify(p),path=S.previewPath(p,route,lane);assert.equal(JSON.stringify(p),before);
 assert(path.some(q=>S.dist(q,r.entry)<S.captureRadius(p)+5),'preview reaches local capture');
 let g=new Game();g.next=Infinity;g.planes=[p];assert(g.assign(p.id,hand,lane));
 let n=0;while(!g.score&&n++<3600)g.step(1/60);assert.equal(g.score,1);
}
let multi=new Game();multi.next=Infinity;
multi.planes=[make(TYPES[0],75,120,0,1),make(TYPES[2],900,540,Math.PI,2)];
assert(multi.assign(1,[{x:170,y:130},RUNWAYS[0].entry],0));assert(multi.assign(2,[{x:830,y:510},RUNWAYS[1].entry],1));
for(let i=0;i<60;i++)multi.step(1/60);
assert(multi.assign(1,[{x:210,y:145},RUNWAYS[0].entry],0));assert(multi.assign(2,[{x:800,y:495},RUNWAYS[1].entry],1));
for(let i=0;i<2400&&multi.score<2;i++)multi.step(1/60);
assert.equal(multi.score,2);assert.equal(multi.ended,false);
let busy=new Game();busy.next=Infinity;busy.runway=[4,0];busy.planes=[make(TYPES[0],270,220,0,9)];busy.assign(9,[RUNWAYS[0].entry],0);
for(let i=0;i<120&&!busy.events.includes('goaround');i++)busy.step(1/60);
assert(busy.events.includes('goaround'));assert.equal(busy.planes[0].state,'air');assert.equal(busy.planes[0].lane,null);
console.log('PASS: no fixed upstream point, both-direction preview/landing, two-plane reroute and occupied runway go-around');
// Pointer magnet contract: measured CSS pixels rather than device or world pixels.
const {magnetState,touchPoint,updateGesture}=S;
for(const scale of [.34,.6,.85,1.33,2])for(const lane of [0,1]){
 const r=RUNWAYS[lane],t=TYPES[1],q=px=>({x:r.entry.x+px/scale,y:r.entry.y});
 assert.equal(magnetState(q(42),scale,t,-1,'touch').lane,lane);
 assert.equal(magnetState(q(44),scale,t,-1,'touch').lane,-1);
 assert.equal(magnetState(q(57),scale,t,lane,'touch').lane,lane);
 assert.equal(magnetState(q(63),scale,t,lane,'touch').lane,-1);
 assert.equal(magnetState(q(37),scale,t,-1,'mouse').lane,lane);
 assert.equal(magnetState(q(39),scale,t,-1,'mouse').lane,-1);
 assert.equal(magnetState(q(53),scale,t,lane,'mouse').lane,lane);
}
for(const portrait of [false,true])for(const r of RUNWAYS){
 const u=portrait?1-r.entry.y/S.H:r.entry.x/S.W,v=portrait?r.entry.x/S.W:r.entry.y/S.H;
 const q=touchPoint(u,v,portrait);assert(S.dist(q,r.entry)<1e-8);
}
// Full synthetic touch sequence: acquire, jitter, release, re-acquire,
// release inside the hysteresis zone; an incompatible target never locks.
const point=(lane,dx,dy=0)=>({x:RUNWAYS[lane].entry.x+dx,y:RUNWAYS[lane].entry.y+dy});
const makeDrag=q=>({points:[q],tip:q,rawTip:q,snap:-1,blocked:-1,revision:0,moved:false,pointerType:'touch'});
let d=makeDrag({x:90,y:180}),scale=.6;
updateGesture(d,{x:150,y:190},scale,TYPES[0]);let len=d.points.length;
assert(updateGesture(d,point(0,-65),scale,TYPES[0]).acquired);assert.equal(d.snap,0);assert.deepEqual(d.tip,RUNWAYS[0].entry);
for(const dx of [-85,-95,-80]){updateGesture(d,point(0,dx),scale,TYPES[0]);assert.equal(d.snap,0);assert.equal(d.points.length,len);assert.deepEqual(d.tip,RUNWAYS[0].entry)}
assert(updateGesture(d,point(0,-110),scale,TYPES[0]).released);assert.equal(d.snap,-1);
assert(updateGesture(d,point(0,-65),scale,TYPES[0]).acquired);
updateGesture(d,point(0,-95),scale,TYPES[0]);assert.equal(d.snap,0);
const touchGame=new Game();touchGame.next=Infinity;touchGame.planes=[make(TYPES[0],90,180,0,10)];assert(touchGame.assign(10,[...d.points.slice(1),d.tip],d.snap));assert.deepEqual(touchGame.planes[0].route.at(-1),RUNWAYS[0].entry);
let bad=makeDrag({x:500,y:400});updateGesture(bad,point(1,0),scale,TYPES[0]);assert.equal(bad.snap,-1);assert.equal(bad.blocked,1);
assert.equal(touchGame.planes[0].lane,0,'invalid target preserves previous route');
let trace=S.previewPath(touchGame.planes[0]);assert(Number.isInteger(trace.captureIndex));assert(S.dist(trace[trace.captureIndex],RUNWAYS[0].entry)<=S.captureRadius(touchGame.planes[0])+1);
console.log('PASS: CSS-pixel magnet across 5 scales, both orientations, both runways, mouse/touch thresholds, jitter, unlock, hysteresis release, invalid runway and connected trace');
// Alpha.4: preview ends at the exact gate and never includes landing roll.
for(let i=0;i<300;i++){
 const type=TYPES[i%3],lane=type.runways[i%type.runways.length],r=RUNWAYS[lane];
 const p=make(type,40+rng()*920,40+rng()*540,rng()*Math.PI*2);
 const route=routeFor(p,[r.entry],lane),path=S.previewPath(p,route,lane);
 assert(Number.isInteger(path.captureIndex),'trace reaches capture '+i);
 assert.deepEqual(path.at(-1),r.entry);
 assert(path.length<=path.captureIndex+2,'no landing rollout in preview');
 assert(path.every(q=>q.x>=0&&q.x<=S.W&&q.y>=0&&q.y<=S.H));
 const sim={...p,route:route.slice(),lane};let n=0;
 while(!S.arrival(sim)&&n++<4500)S.advance(sim,1/60);
 assert(S.arrival(sim));assert(S.dist(sim,path[path.captureIndex])<1e-6);
 assert.deepEqual(S.visibleTrace(p,path).at(-1),r.entry);
}
const moving=S.visibleTrace({x:8,y:0},[{x:0,y:0},{x:4,y:0},{x:9,y:0},{x:20,y:0}]);
assert.deepEqual(moving,[{x:8,y:0},{x:9,y:0},{x:20,y:0}]);
for(const portrait of [false,true])for(const scale of [.34,.55,1,1.33]){
 const w=portrait?S.H:S.W,h=portrait?S.W:S.H;
 for(const x of [0,w/2,w])for(const y of [0,h/2,h]){
  const b=S.labelBox(x,y,80/scale,13/scale,portrait,3/scale);
  assert(b.left>=-1e-8&&b.right<=w+1e-8&&b.top>=-1e-8&&b.bottom<=h+1e-8);
 }
}
console.log('PASS: 300 exact gate endpoints, no landing-roll overlay, actual capture agreement, stale trace trimming and safe labels in both orientations');
