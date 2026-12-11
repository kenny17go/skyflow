const assert=require('node:assert/strict');
global.window=global;
for(const f of ['airport-geometry','airport-routes','airport-traffic','beta-airports'])require('../'+f+'.js');
const {types,mission,geometry,layouts}=SkyFlowBeta;
const {fleet}=SkyFlowBeta;
for(let level=1;level<=50;level++){
  const m=mission(level);assert.ok(layouts[m.airport].level<=level);
  assert.equal(types(m.airport,level).length,[3,5,7,9,10,11,12][[5,10,20,30,40,45,50].findIndex(n=>level<=n)]);
}
for(const airport of Object.keys(layouts)){
  const g=geometry(airport),e=SkyFlowRoutes.build(g,1031,562);
  e.gates.forEach((gate,i)=>{const r=e.routes(i);assert.deepEqual(r.landing.at(-1),r.taxi[0]);assert.deepEqual(r.taxi.at(-1),gate.point);assert.deepEqual(r.push.at(-1),r.backtrack[0]);assert.deepEqual(r.backtrack.at(-1),r.takeoff[0]);assert.deepEqual(r.takeoff[1],e.runways[gate.lane].end)});
  const sim=SkyFlowTraffic.create(e,{auto:true,sharedRunwayTaxi:airport==='SIN',cap:8,interval:layouts[airport].interval,fleet:types(airport,50).reverse().map(t=>fleet.find(f=>f[0]===t)),holds:g.holds.map(r=>r.map(([x,y])=>[x*1031,y*562]))});
  let last=0,total=0,maxAir=0,maxGround=0;
  for(let i=0;i<36000;i++){
    sim.step(.05);
    const air=sim.planes.filter(p=>['air','approach'].includes(p.state)).length;
    maxAir=Math.max(maxAir,air);maxGround=Math.max(maxGround,sim.planes.length-air);
    assert.equal(sim.collision,null,airport+' collision');if(total!==sim.departures){total=sim.departures;last=sim.time}
    assert.ok(sim.time-last<220,airport+' stalled');
  }
  console.log(airport,sim.arrivals,sim.departures,{maxAir,maxGround},sim.maxDepartureWait.toFixed(1));
}
