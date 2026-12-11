// Routes and distances use the airport scene's design coordinates.
(function(root) {
  const distance = (a,b) => Math.hypot(a[0]-b[0],a[1]-b[1]);
  const key = p => p.join(',');
  const airborne = p => ['air','approach'].includes(p.state);
  function resources(points) {
    const ids = points.map(p => 'node/'+key(p));
    points.slice(1).forEach((q,i) => ids.push('edge/'+[key(points[i]),key(q)].sort().join('/')));
    return ids;
  }
  // Include physical crossings even when intersecting paths have no shared waypoint.
  function nearSegments(a,b,c,d) {
    const cross=(p,q,r)=>(q[0]-p[0])*(r[1]-p[1])-(q[1]-p[1])*(r[0]-p[0]);
    if(cross(a,b,c)*cross(a,b,d)<0 && cross(c,d,a)*cross(c,d,b)<0)return true;
    function near(p,start,end){
      const dx=end[0]-start[0],dy=end[1]-start[1];
      const u=Math.max(0,Math.min(1,((p[0]-start[0])*dx+(p[1]-start[1])*dy)/(dx*dx+dy*dy||1)));
      return distance(p,[start[0]+dx*u,start[1]+dy*u])<32;
    }
    return near(a,c,d)||near(b,c,d)||near(c,a,b)||near(d,a,b);
  }
  function taxiBlocks(gates){
    const paths=gates.map(g=>resources(g.taxi));
    for(let i=0;i<gates.length;i++)for(let j=i+1;j<gates.length;j++){
      const a=gates[i].taxi,b=gates[j].taxi;
      for(let m=1;m<a.length;m++)for(let n=1;n<b.length;n++){
        if(!nearSegments(a[m-1],a[m],b[n-1],b[n]))continue;
        const id='junction/'+i+'/'+m+'/'+j+'/'+n;
        paths[i].push(id);paths[j].push(id);
      }
    }
    return paths;
  }
  // Round polyline corners without moving the final destination.
  function roundRoute(start,points,radius=40){
    const path=[start,...points].filter((p,i,a)=>!i||distance(p,a[i-1])>.01);
    const out=[];
    for(let i=1;i<path.length-1;i++){
      const a=path[i-1],b=path[i],c=path[i+1],u=distance(a,b),v=distance(b,c);
      const cut=Math.min(radius,u*.45,v*.45);
      const p=[b[0]+(a[0]-b[0])*cut/u,b[1]+(a[1]-b[1])*cut/u];
      const q=[b[0]+(c[0]-b[0])*cut/v,b[1]+(c[1]-b[1])*cut/v];
      out.push(p);
      for(let j=1;j<=12;j++){const t=j/12,k=1-t;out.push([k*k*p[0]+2*k*t*b[0]+t*t*q[0],k*k*p[1]+2*k*t*b[1]+t*t*q[1]])}
    }
    if(path.length>1)out.push(path.at(-1));
    return out;
  }
  function turnSize(type){return ({ATR72:24,E190:32,A320:40,B737:40,A321neo:44,A330:52,B777:56,B787:52,A350:56,A380:70,'B747-8':70,B777F:64})[type]??40}
  function alignedApproach(start,points,runway,radius,bounds){
    const entry=runway.entry,exit=runway.exit,len=distance(entry,exit);
    const u=[(exit[0]-entry[0])/len,(exit[1]-entry[1])/len];
    let lead=Math.max(100,radius*2);
    if(bounds){const [l,t,r,b]=bounds;for(let i=0;i<2;i++){const lo=i?t:l,hi=i?b:r;if(u[i]>0)lead=Math.min(lead,(entry[i]-lo-5)/u[i]);else if(u[i]<0)lead=Math.min(lead,(hi-5-entry[i])/-u[i]);}}
    lead=Math.max(0,lead);
    const fix=[entry[0]-u[0]*lead,entry[1]-u[1]*lead];
    const route=roundRoute(start,[...points.filter(p=>distance(p,entry)>Math.max(95,lead)),fix,entry],radius);
    return route;
  }
  function create(e, options={}) {
    const sim = {time:0, planes:[], arrivals:0, departures:0, collision:null, timeout:null, warning:false,
      owners:e.runways.map(()=>null), clear:e.runways.map(()=>0), stands:e.gates.map(()=>null),
      departedTypes:new Set(), departedLanes:new Set(), maxTraffic:0, maxAirborne:0, overlap:false, parallel:false, maxDepartureWait:0};
    const blocks = new Map(), due=e.runways.map(()=>0);
    const paths=taxiBlocks(e.gates);
    let serial=0;
    function reserve(p,gate) {
      const ids=paths[gate];
      if(ids.some(id=>blocks.has(id)&&blocks.get(id)!==p.id)) return false;
      ids.forEach(id=>blocks.set(id,p.id));
      return true;
    }
    function release(p) {
      for(const [id,owner] of blocks) if(owner===p.id) blocks.delete(id);
    }
    function move(p,state,route) {p.state=state;p.route=route.slice()}
    function releaseRunway(p) {
      sim.owners[p.lane]=null;
      sim.clear[p.lane]=sim.time+(p.spec[6]>=15?5:3);
    }
    function availableHold(lane,air) {
      const source=options.holdSlots?.[lane]??[options.holds[lane]];
      const offset=options.variedEntry&&source.length?serial%source.length:0;
      const rings=source.slice(offset).concat(source.slice(0,offset));
      return rings.find(ring=>ring.length>=2 &&
        !air.some(p=>p.ring===ring || distance([p.x,p.y],ring[0])<Math.max(95,options.spawnClearance??120) || (options.auto&&p.state==='approach'&&[[p.x,p.y],...p.route].slice(1).some((v,i)=>ring.some((q,j)=>nearSegments([[p.x,p.y],...p.route][i],v,q,ring[(j+1)%ring.length]))))));
    }
    function spawn(lane,ring=options.holds[lane]) {
      const id=++serial;
      if(options.auto&&options.smoothWatch){const closed=roundRoute(ring.at(-1),[...ring,ring[0]],24);ring=closed.slice(0,-1);}
      const spec=options.fleet[(id-1)%options.fleet.length];
      const cruise=options.cruiseBounds&&!options.auto?buildCruise(options.cruiseBounds,id,options.entryDirections??8,spec[0]):null;
      const entry=cruise?cruise[0]:options.entryBounds&&!options.auto?boundaryEntry(options.entryBounds,ring[0],id,options.entryDirections??1):null;
      const target=entry??ring[0],next=cruise?cruise[1]:entry?ring[0]:ring[1];
      let start=target;
      if((options.watchBounds&&options.auto)||cruise){
        const [l,t,r,b]=cruise?options.cruiseBounds:options.watchBounds;
        const edges=[[l-45,target[1]],[r+45,target[1]],[target[0],t-45],[target[0],b+45]];
        start=edges.sort((a,b)=>distance(a,target)-distance(b,target))[0];
      }
      const initial=start===target?next:target;
      if(entry&&sim.planes.some(p=>airborne(p)&&distance([p.x,p.y],start)<120)){serial--;return;}
      if(cruise){
        const candidate={x:start[0],y:start[1]},path=start!==target?cruise.slice():cruise.slice(1);
        const others=sim.planes.filter(airborne).map(p=>({x:p.x,y:p.y,speed:p.spec[5],path:p.route.slice(),loop:p.state==='air'?(p.cruise??p.ring):null}));
        for(let k=0;k<80;k++){
          if(e.advance(candidate,path,spec[5]*.25))path.push(...cruise);
          for(const q of others){
            if(e.advance(q,q.path,q.speed*.25)&&q.loop)q.path.push(...q.loop);
            if(distance([candidate.x,candidate.y],[q.x,q.y])<75){serial--;return;}
          }
        }
      }
      const p={id,lane,origin:lane,i:null,spec,type:spec[0],name:'SF'+String(id).padStart(3,'0'),
        x:start[0],y:start[1],a:Math.atan2(initial[1]-start[1],initial[0]-start[0]),route:start!==target?(cruise?cruise.slice():[target,...ring.slice(1)]):cruise?cruise.slice(1):entry?ring.slice():ring.slice(1),state:'air',request:options.auto?sim.time:null,
        ring,cruise,custom:[],service:0,waitSince:sim.time,waitLimit:options.holdLimit&&cruise?options.holdLimit*cruise.reduce((sum,q,i)=>sum+distance(q,cruise[(i+1)%cruise.length]),0)/spec[5]:null};
      sim.planes.push(p);
      due[lane]=sim.time+options.interval;
    }
    function dispatch(lane,held) {
      if(sim.owners[lane]!==null||sim.time<sim.clear[lane]) return;
      if(options.sharedRunwayTaxi&&sim.planes.some(p=>['approach','landing','taxi','push','backtrack','takeoff'].includes(p.state)))return;
      const queue=sim.planes.filter(p=>p!==held&&p.lane===lane&&p.request!==null&&['air','ready'].includes(p.state))
        .sort((a,b)=>{const urgency=p=>p.state==='air'&&p.waitLimit&&p.waitLimit-(sim.time-p.waitSince)<=p.waitLimit*.1?0:1;return urgency(a)-urgency(b)||a.request-b.request||a.id-b.id;});
      for(const p of queue) {
        if(p.state==='ready') {
          if(!reserve(p,p.i)) continue;
          sim.maxDepartureWait=Math.max(sim.maxDepartureWait,sim.time-p.request);
          move(p,'push',p.r.push);
        } else {
          // Optional automatic approach spacing; manual routes retain collision risk.
          if(options.airCap&&options.auto){
            const start=[p.x,p.y],end=e.runways[lane].entry;
            const conflict=sim.planes.some(q=>{
              if(q===p||!airborne(q))return false;
              const path=[[q.x,q.y],...q.route];
              if(q.state==='air'&&q.ring)path.push(...q.ring,q.ring[0]);
              return path.slice(1).some((v,i)=>nearSegments(start,end,path[i],v));
            });
            if(conflict)continue;
          }
          const gate=e.gates.findIndex((g,i)=>g.lane===lane&&sim.stands[i]===null&&reserve(p,i));
          if(gate<0) continue;
          p.i=gate;p.r=e.routes(gate);sim.stands[gate]=p.id;
          sim.overlap ||= sim.planes.some(q=>q.lane===lane&&q.state==='service');
          const approach=[...(p.manualPending?p.route:p.custom),p.r.landing[0]];
          move(p,'approach',options.cruiseBounds&&!options.auto?alignedApproach([p.x,p.y],approach.slice(0,-1),e.runways[lane],turnSize(p.type),options.cruiseBounds):approach);p.manualPending=false;
        }
        p.request=null;sim.owners[lane]=p.id;return;
      }
    }
    sim.assign=(p,lane,points=[])=>{
      if(p.state!=='air'||!e.runways[lane]) return false;
      p.lane=lane;p.custom=points.slice();p.request=p.request??sim.time;
      // Follow the drawn approach while queued, stopping short of the runway.
      if(points.length){const entry=e.runways[lane].entry;const safe=points.filter(q=>distance(q,entry)>95);p.route=options.cruiseBounds?roundRoute([p.x,p.y],safe,turnSize(p.type)):safe.slice();p.custom=p.route.slice();p.manualPending=true;}
      return true;
    };
    sim.redirect=(p,points)=>{if(p.state!=='air')return false;p.route=options.cruiseBounds?roundRoute([p.x,p.y],points,turnSize(p.type)):points.slice();p.request=null;p.custom=[];p.manualPending=false;return true;};
    function update(p,dt) {
      const r=e.runways[p.lane];
      if(p.state==='ready') return;
      if(p.state==='service') {
        p.service-=dt;
        if(p.service<=0){p.state='ready';p.readyAt=sim.time;p.request=sim.time}
        return;
      }
      const speed={air:p.spec[5],approach:p.spec[5],landing:65,taxi:34,push:32,backtrack:45,takeoff:110};
      let v=speed[p.state];
      if(p.state==='landing'||p.state==='takeoff'){
        const total=distance(r.entry,r.exit)||1;
        const progress=Math.max(0,Math.min(1,distance([p.x,p.y],r.entry)/total));
        v=p.state==='landing'?85-40*progress:55+85*progress;
      }
      const finished=e.advance(p,p.route,v*dt);
      if(p.state==='taxi'&&sim.owners[p.lane]===p.id&&distance([p.x,p.y],r.exit)>40)releaseRunway(p);
      if(!finished)return;
      switch(p.state){
        case 'air':p.showManualRoute=false;const loop=p.cruise??p.ring;const nearest=loop.reduce((best,q,i)=>distance([p.x,p.y],q)<distance([p.x,p.y],loop[best])?i:best,0);p.route=loop.slice(nearest).concat(loop.slice(0,nearest));if(p.manualPending){p.custom=[];p.manualPending=false;}break;
        case 'approach':move(p,'landing',p.r.landing);break;
        case 'landing':sim.arrivals++;move(p,'taxi',p.r.taxi);break;
        case 'taxi':release(p);p.state='service';p.service=p.spec[6];break;
        case 'push':release(p);sim.stands[p.i]=null;move(p,'backtrack',p.r.backtrack);break;
        case 'backtrack':move(p,'takeoff',p.r.takeoff);break;
        case 'takeoff':releaseRunway(p);p.state='gone';sim.departures++;sim.departedTypes.add(p.type);sim.departedLanes.add(p.lane);break;
      }
    }
    sim.step=(dt,held=null)=>{
      if(sim.collision||sim.timeout)return;
      sim.time+=dt;
      e.runways.forEach((_,lane)=>{
        if(sim.time<due[lane])return;
        const air=sim.planes.filter(airborne);
        if(!options.airCap){
          if(!air.some(p=>p.origin===lane)&&sim.planes.length<options.cap)spawn(lane);
          return;
        }
        const ground=sim.planes.length-air.length;
        if(air.length>=options.airCap||ground>=(options.groundCap??options.cap))return;
        if(air.filter(p=>p.origin===lane).length>=(options.perOriginCap??1))return;
        const ring=availableHold(lane,air);
        if(ring)spawn(lane,ring);
      });
      if(options.sharedRunwayTaxi){
        // The shared corridor serves the oldest pending runway request first.
        const oldest=e.runways.map(()=>Infinity);
        for(const p of sim.planes){
          if(p!==held&&p.request!==null&&['air','ready'].includes(p.state))
            oldest[p.lane]=Math.min(oldest[p.lane],p.request);
        }
        const order=e.runways.map((_,lane)=>lane).sort((a,b)=>oldest[a]-oldest[b]);
        for(const lane of order)dispatch(lane,held);
      }else{
        e.runways.forEach((_,lane)=>dispatch(lane,held));
      }
      for(const p of sim.planes){if(p.state!=='air'||!p.waitLimit)continue;p.waitRemaining=Math.max(0,p.waitLimit-(sim.time-p.waitSince));if(p.waitRemaining<=0){sim.timeout={id:p.id,name:p.name,type:p.type};return;}}
      sim.parallel ||= sim.owners.filter(x=>x!==null).length>1;
      sim.planes.forEach(p=>{if(p!==held)update(p,dt)});
      sim.planes=sim.planes.filter(p=>p.state!=='gone');
      sim.maxTraffic=Math.max(sim.maxTraffic,sim.planes.length);
      sim.maxAirborne=Math.max(sim.maxAirborne,sim.planes.filter(airborne).length);
      sim.warning=false;
      for(let i=0;i<sim.planes.length;i++) for(const q of sim.planes.slice(i+1)){
        const p=sim.planes[i];if(airborne(p)!==airborne(q))continue;
        const d=distance([p.x,p.y],[q.x,q.y]);
        if(airborne(p)&&d<65)sim.warning=true;
        if(d<30){sim.collision={first:p.id,second:q.id,x:(p.x+q.x)/2,y:(p.y+q.y)/2};return}
      }
    };
    return sim;
  }
  // Independent holding cells in visible world bounds; no airport art changes.
  function buildHoldSlots(bounds,laneCount,target,{radius=55,gap=75,margin=35,entryAngles=1}={}){
    const [left,top,right,bottom]=bounds;
    if(!bounds.every(Number.isFinite)||right<=left||bottom<=top||
       !Number.isInteger(laneCount)||laneCount<1||!Number.isInteger(target)||target<0||
       !Number.isFinite(radius)||radius<30||!Number.isFinite(gap)||gap<65||
       !Number.isFinite(margin)||margin<0)throw new RangeError('Invalid holding layout');
    const slots=Array.from({length:laneCount},()=>[]);
    const pitch=2*radius+gap;
    const cols=Math.max(0,Math.floor((right-left-2*margin+gap)/pitch));
    const rows=Math.max(0,Math.floor((bottom-top-2*margin+gap)/pitch));
    let count=0;
    for(let row=0;row<rows&&count<target;row++){
      for(let col=0;col<cols&&count<target;col++){
        const x=(left+right)/2+(col-(cols-1)/2)*pitch;
        const y=(top+bottom)/2+(row-(rows-1)/2)*pitch;
        const ring=Array.from({length:12},(_,i)=>{
          const angle=(i+(count%Math.max(1,entryAngles))*Math.floor(12/Math.max(1,entryAngles)))*Math.PI/6;
          return [x+radius*Math.cos(angle),y+radius*Math.sin(angle)];
        });
        slots[count%laneCount].push(ring);count++;
      }
    }
    return slots;
  }
  function boundaryEntry(bounds,target,id,directions=1){
    const [l,t,r,b]=bounds,m=20,x=(l+r)/2,y=(t+b)/2;
    const points=[[x,t+m],[r-m,y],[l+m,y],[x,b-m],[r-m,t+m],[l+m,b-m],[l+m,t+m],[r-m,b-m]];
    return points[(id-1)%Math.max(1,Math.min(8,directions))];
  }
  function buildCruise(bounds,id,directions=8,type='A320'){
    const [l,t,r,b]=bounds,cx=(l+r)/2,cy=(t+b)/2;
    const factor=({ATR72:.55,E190:.64,A320:.76,B737:.76,A321neo:.78,A330:.87,B777:.88,B787:.87,A350:.89,A380:1,'B747-8':1,B777F:.96})[type]??.8;
    const rx=((r-l)/2-32)*factor,ry=((b-t)/2-32)*factor;
    const phase=-Math.PI/2+((id-1)%Math.max(1,directions))*2*Math.PI/Math.max(1,directions);
    const direction=1;
    return Array.from({length:120},(_,i)=>{
      const a=phase+direction*i*Math.PI/60;
      return [cx+rx*Math.cos(a),cy+ry*Math.sin(a)];
    });
  }
  root.SkyFlowTraffic={create,buildHoldSlots,boundaryEntry,buildCruise,roundRoute,turnSize,alignedApproach};
})(typeof window==='undefined'?globalThis:window);
