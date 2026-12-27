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
