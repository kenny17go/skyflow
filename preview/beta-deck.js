// The first five career stages keep the accepted Songshan simulation.
const {layouts,geometry,types,mission,milestones}=SkyFlowBeta;
let betaScene=null,betaTraffic=null, betaSnap=-1;
const legacyStart=$('start').onclick,legacyPointer={down:c.onpointerdown,move:c.onpointermove,up:c.onpointerup};
function record(){
  try{return JSON.parse(localStorage.getItem('skyflowBetaRecords')||'{}')||{}}catch{return {}}
}
function checkMission(){
  if(mode!=='career'||ended||completed||dep<goal)return;
  const {special,featured}=mission(level);
  if(featured&&!betaTraffic.departedTypes.has(featured))return;
  if(special==='types'&&betaTraffic.departedTypes.size<2)return;
  if(special==='lanes'&&betaTraffic.departedLanes.size<2)return;
  completed=true;run=false;
  const best=record();
  best[level]=Math.max(Number(best[level])||0,safety);
  try{localStorage.setItem('skyflowBetaRecords',JSON.stringify(best))}catch{}
  const bestRewardPreviously=readProgress()>level;
  saveProgress(Math.min(50,level+1));
  $('start').textContent='任務完成';
  $('successStats').textContent='第 '+level+' 關完成｜降落 '+arr+' 架｜離場 '+dep+' 架｜最佳安全值 '+best[level];
  const upcoming=level+1;
  const rewards=[...Object.values(layouts).filter(l=>l.level===upcoming).map(l=>l.name),
    ...(milestones.find(row=>row[0]===upcoming)?.slice(1)||[])];
  $('successQuestion').textContent=rewards.length?'解鎖 '+rewards.join('・'):level===50?'五十關生涯完成！':'前往第 '+upcoming+' 關';
  if(rewards.length && !bestRewardPreviously){
    $('unlockTitle').textContent=Object.values(layouts).some(l=>l.level===upcoming)?'新機場開放':'新機型加入';
    $('unlockItems').textContent=rewards.join('　・　');
    $('unlockPanel').showModal();
  }
  if(rewards.length)$('successQuestion').animate?.([{opacity:0,transform:'scale(.85)'},{opacity:1,transform:'scale(1)'}],650);
  $('nextLevel').hidden=level===50;$('success').hidden=false;tone('dep');
}
function setup(){
  mode=$('mode').value;
  if(mode==='career')$('airport').value=mission(level).airport;
  airport=$('airport').value;
  $('airport').disabled=mode==='career';$('stage').hidden=mode!=='career';
  $('airportName').textContent=layouts[airport].name+' '+airport;
  goal=mission(level).goal;
  const special=mission(level).special;
  updateLevelBadge();
  if(mode==='career'&&mission(level).featured)$('levelBadge').textContent+='｜指定 '+mission(level).featured;
  if(mode==='career'&&special!=='departures')$('levelBadge').textContent+=special==='types'?'｜含兩種機型':'｜兩跑道均須離場';
  const legacy=airport==='TSA'&&mode==='career'&&level<=5;
  betaScene=legacy?null:SkyFlowRoutes.build(geometry(airport),W,H);betaTraffic=null;
  if(betaScene){
    const data=geometry(airport);
    const roster=types(airport,mode==='career'?level:50).reverse();
    const featured=mode==='career'&&mission(level).featured;
    if(featured&&roster.includes(featured)){roster.splice(roster.indexOf(featured),1);roster.unshift(featured)}
    betaTraffic=SkyFlowTraffic.create(betaScene,{auto:mode==='watch',
      fleet:roster.map(t=>fleet.find(f=>f[0]===t)),
      holds:data.holds.map(r=>r.map(([x,y])=>[x*W,y*H])),
      interval:layouts[airport].interval,cap:mode==='career'?Math.min(6,2+Math.floor(level/8)):8});
  }
  $('gateStats').textContent='停機位 0/'+(betaScene?betaScene.gates.length:4);
  say(legacy?'從飛機畫線至綠色進場區':(airport==='TSA'?'':'測試底圖｜')+(mode==='watch'?'自動管制':'拖曳飛機至跑道入口'));
}
function stepBeta(dt){
  const s=betaTraffic, previous=arr, previousDepartures=dep, warning=s.warning;
  s.step(dt);P=s.planes;t=s.time;arr=s.arrivals;dep=s.departures;
  if(arr>previous)tone('land');if(dep>previousDepartures)tone('dep');
  if(s.warning&&!warning){tone('warn');say('航班接近，請調整航線')}
  if(s.collision){
    collide(P.find(p=>p.id===s.collision.first),P.find(p=>p.id===s.collision.second));return;
  }
  $('stats').textContent='降落 '+arr+'　離場 '+dep;
  $('gateStats').textContent='停機位 '+s.stands.filter(id=>id!==null).length+'/'+s.stands.length;
  if(mode==='career'){const kind=mission(level).special;
    $('levelBadge').textContent='第 '+level+' 關｜離場 '+Math.min(dep,goal)+'/'+goal+(kind==='types'?'｜機型 '+Math.min(2,s.departedTypes.size)+'/2':kind==='lanes'?'｜跑道 '+Math.min(2,s.departedLanes.size)+'/2':'');
    const featured=mission(level).featured;if(featured)$('levelBadge').textContent+='｜'+featured+(s.departedTypes.has(featured)?' ✓':' 待離場');}
  checkMission();
}
function drawBeta(){
  g.save();g.textAlign='center';
  if(airport==='TSA'&&img.naturalWidth)g.drawImage(img,0,0,W,H);
  else{g.fillStyle=layouts[airport].color||'#adc6ac';g.fillRect(0,0,W,H);
    g.fillStyle='#254354';g.font='bold 17px system-ui';g.fillText(layouts[airport].name+'｜配置測試底圖',W/2,29)}
  for(const gate of betaScene.gates){line(gate.taxi,'#526675',11);line(gate.taxi,'#edd07c',2);
    const [x,y]=gate.point;rr(x-19,y-10,38,20,5,'#173e50');g.fillStyle='white';g.font='bold 13px system-ui';g.fillText(gate.id,x,y+5)}
  for(const r of betaScene.runways){
    line([r.start,r.end],'#536471',24);g.setLineDash([19,13]);line([r.start,r.end],'white',2);g.setLineDash([]);
    oval(...r.entry,18,18,'#a5edd0');g.fillStyle='#183f45';g.fillText(r.id,...[r.entry[0],r.entry[1]+5]);
  }
  if(trace.length>1)line(trace,snap?'#96ffc7':'#fff',3);
  for(const p of betaTraffic.planes){if(p===sel&&p.route.length)line([[p.x,p.y],...p.route],'#ffffff99',2);plane(p)}
  g.restore();
}
$('stage').replaceChildren();
for(let i=1;i<=readProgress();i++)$('stage').add(new Option('第 '+i+' 關',String(i)));
$('stage').value=String(level);$('stage').onchange=()=>{level=Number($('stage').value);setup()};
$('mode').onchange=setup;$('airport').onchange=setup;
$('start').onclick=()=>{
  if(!betaScene||ended||completed){legacyStart();if(run)$('stage').disabled=true;return}
  unlock();run=!run;$('stage').disabled=$('airport').disabled=$('mode').disabled=true;
  $('start').textContent=run?'暫停':'繼續';
};
c.onpointerdown=ev=>{
  if(!betaScene)return legacyPointer.down(ev);
  if(!run||mode==='watch')return;
  const [x,y]=pos(ev);
  const p=P.filter(p=>p.state==='air').sort((a,b)=>Math.hypot(x-a.x,y-a.y)-Math.hypot(x-b.x,y-b.y))[0];
  if(!p||Math.hypot(x-p.x,y-p.y)>65)return;
  sel=drag=p;trace=[[p.x,p.y]];snap=false;betaSnap=-1;c.setPointerCapture(ev.pointerId);
};
function appendPoint(ev){
  if(!drag||snap)return;
  const q=pos(ev),a=trace.at(-1),dx=q[0]-a[0],dy=q[1]-a[1];
  const radius=Math.max(30,24/(c.getBoundingClientRect().width/W));
  betaSnap=betaScene.runways.findIndex(r=>{
    const u=Math.max(0,Math.min(1,((r.entry[0]-a[0])*dx+(r.entry[1]-a[1])*dy)/(dx*dx+dy*dy||1)));
    return Math.hypot(a[0]+dx*u-r.entry[0],a[1]+dy*u-r.entry[1])<radius;
  });
  if(betaSnap>=0){snap=true;trace.push(betaScene.runways[betaSnap].entry);tone('snap')}
  else if(Math.hypot(dx,dy)>4)trace.push(q);
}
c.onpointermove=ev=>betaScene?appendPoint(ev):legacyPointer.move(ev);
c.onpointerup=ev=>{
  if(!betaScene)return legacyPointer.up(ev);
  if(!drag)return;appendPoint(ev);
  const path=smooth(trace).slice(1);
  if(snap){betaTraffic.assign(drag,betaSnap,path);say('已申請進場，等待跑道許可')}
  else if(path.length){drag.route=path;drag.request=null;drag.custom=[];say('航線已更新')}
  drag=null;trace=[];snap=false;
};
$('clear').onclick=()=>{if(mode==='watch'||!sel||sel.state!=='air')return;sel.route=[];sel.land=false;sel.request=null;sel.custom=[]};
$('retry').onclick=()=>{
  try{sessionStorage.setItem('skyflowPreviewLevelReplay',String(level));sessionStorage.setItem('skyflowBetaRetry',JSON.stringify({airport,mode}))}catch{}
  location.reload();
};
try{
  const retry=JSON.parse(sessionStorage.getItem('skyflowBetaRetry'));
  sessionStorage.removeItem('skyflowBetaRetry');
  if(retry){$('airport').value=retry.airport;$('mode').value=retry.mode}
}catch{}
setup();

$('ackUnlock').onclick=()=>$('unlockPanel').close();
