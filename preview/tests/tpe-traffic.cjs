// Run from any directory with node preview/tests/tpe-traffic.cjs.
const assert = require('node:assert/strict');
global.window = global;
for (const name of ['geometry','routes','traffic']) require('../airport-'+name+'.js');
const geometry=SkyFlowGeometry.TPE, e=SkyFlowRoutes.build(geometry,1031,562);
const options={auto:true,cap:8,interval:16,fleet:[['A320',1,1,2,0,46,10]],
  holds:geometry.holds.map(r=>r.map(([x,y])=>[x*1031,y*562]))};
const sim=SkyFlowTraffic.create(e,options);
let lastDeparture=0, previous=0;
for(let i=0;i<36000;i++){
  sim.step(.05);
  assert.equal(sim.collision,null);
  const stands=sim.stands.filter(id=>id!==null);
  assert.equal(new Set(stands).size,stands.length);
  if(sim.departures!==previous){previous=sim.departures;lastDeparture=sim.time}
  assert.ok(sim.time-lastDeparture<200,'departures stalled');
}
assert.ok(sim.overlap && sim.parallel && sim.departures>0);
const crash=SkyFlowTraffic.create(e,{...options,auto:false});
crash.step(.05);
Object.assign(crash.planes[1],{x:crash.planes[0].x,y:crash.planes[0].y});
crash.step(.05);
assert.ok(crash.collision);
console.log({arrivals:sim.arrivals,departures:sim.departures,maxTraffic:sim.maxTraffic,
  maxDepartureWait:sim.maxDepartureWait,collision:sim.collision});
