// Shared image-space route engine. Candidate geometry only.
(function(root){
function build(geometry,w,h){
 const xy=p=>[p[0]*w,p[1]*h];
 const runways=geometry.runways.map(r=>({id:r.id,start:xy(r.start),end:xy(r.end),entry:xy(r.entry),exit:xy(r.exit)}));
 const gates=geometry.gates.map((g,i)=>({id:g.id,lane:g.lane,point:xy(g.point),taxi:geometry.taxiways[i].map(xy)}));
 function routes(i){const g=gates[i],r=runways[g.lane];if(!r)throw Error('Invalid runway');const dx=r.end[0]-r.start[0],dy=r.end[1]-r.start[1],len=Math.hypot(dx,dy);if(!len)throw Error('Zero runway length');const u=[dx/len,dy/len];return {lane:g.lane,landing:[r.entry,r.exit],taxi:g.taxi.slice(),push:g.taxi.slice().reverse(),backtrack:[r.exit,r.entry],takeoff:[r.entry,r.end,[r.end[0]+u[0]*Math.max(w,h),r.end[1]+u[1]*Math.max(w,h)]]}}
 function advance(p,route,distance){if(!Number.isFinite(distance)||distance<0)throw Error('Invalid distance');let left=distance;while(route.length){const q=route[0],dx=q[0]-p.x,dy=q[1]-p.y,d=Math.hypot(dx,dy);if(d>0)p.a=Math.atan2(dy,dx);if(d>left){p.x+=dx/d*left;p.y+=dy/d*left;return false}p.x=q[0];p.y=q[1];left-=d;route.shift()}return true}
 return {runways,gates,routes,advance};
}
root.SkyFlowRoutes={build};
})(typeof window!=='undefined'?window:globalThis);

