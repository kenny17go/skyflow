// The first five career stages keep the accepted Songshan simulation.
const {layouts,geometry,types,mission,milestones}=SkyFlowBeta;
let betaScene=null,betaTraffic=null, betaSnap=-1, airMargin=0, camera=1;
function careerZoom(l){return l<=10?1:l<=20?.9:l<=30?.8:l<=40?.7:l<=45?.65:.6}
function screenPoint(x,y){return [W/2+(x-W/2)*camera,H/2+(y-H/2)*camera]}
function worldPoint(x,y){return [W/2+(x-W/2)/camera,H/2+(y-H/2)/camera]}
function worldBounds(){const a=worldPoint(0,0),b=worldPoint(W,H);return [a[0],a[1],b[0],b[1]]}
const basePos=pos, baseCrashDraw=crashDraw;
const tpeArt=new Image(),mleArt=new Image(),hndArt=new Image(),hkgArt=new Image(),sinArt=new Image();
// Loading screen is drawn without external assets.
function selectedArt(){return airport==='TSA'?img:airport==='TPE'?tpeArt:airport==='MLE'?mleArt:airport==='HND'?hndArt:airport==='HKG'?hkgArt:airport==='SIN'?sinArt:null}
function artReady(){const a=selectedArt();return !a||(a.complete&&a.naturalWidth>0)}
function loadingArt(){
 const a=selectedArt(),failed=a&&a.complete&&!a.naturalWidth;
 const w=c.width,h=H,now=performance.now()/1000;
 g.save();g.fillStyle='#e1f1f5';g.fillRect(0,0,w,h);g.translate(w/2,h/2);
 g.fillStyle='#fff';for(const [x,y] of [[-155,-90],[145,-120]]){oval(x,y,38,12,'#fff');oval(x-10,y-10,17,17,'#fff');oval(x+13,y-6,21,15,'#fff')}
 g.save();g.translate(Math.sin(now*1.8)*42,-105+Math.cos(now*1.8)*8);g.rotate(.65);
 g.fillStyle='#fff';g.strokeStyle='#477f99';g.lineWidth=2;g.beginPath();g.moveTo(0,-34);g.lineTo(7,-12);g.lineTo(34,12);g.lineTo(34,20);g.lineTo(7,9);g.lineTo(5,26);g.lineTo(15,34);g.lineTo(0,30);g.lineTo(-15,34);g.lineTo(-5,26);g.lineTo(-7,9);g.lineTo(-34,20);g.lineTo(-34,12);g.lineTo(-7,-12);g.closePath();g.fill();g.stroke();g.restore();
 g.textAlign='center';g.fillStyle='#285b73';g.font='italic bold 36px system-ui';g.fillText('SkyFlow',0,-30);g.font='bold 24px system-ui';g.fillText(layouts[airport].name+' · '+airport,0,10);
 g.fillStyle='#477f99';g.font='18px system-ui';g.fillText(failed?'機場圖片載入失敗，請重新整理':'機場準備中，請稍候…',0,48);
 rr(-120,70,240,6,3,'#c0dce5');if(!failed)rr(-120+(Math.sin(now*2)+1)*85,70,70,6,3,'#56a7bd');
 g.font='14px system-ui';g.fillText('Get ready for takeoff!',0,105);g.restore();
}
const originalDraw=draw;
draw=function(){if(!artReady()){loadingArt();return}originalDraw()};

function previewScale(){const b=c.getBoundingClientRect();return Math.min(b.width/c.width,b.height/H)}
pos=function(ev){if(['TPE','TSA','MLE','HND','HKG','SIN'].includes(airport)){const b=c.getBoundingClientRect();return worldPoint((ev.clientX-b.left)*W/b.width,(ev.clientY-b.top)*H/b.height)}if(!airMargin)return basePos(ev);const b=c.getBoundingClientRect(),z=previewScale();return [(ev.clientX-b.left-(b.width-c.width*z)/2)/z-airMargin,(ev.clientY-b.top-(b.height-H*z)/2)/z]};
crashDraw=function(now){g.save();g.translate(airMargin+W*(1-camera)/2,H*(1-camera)/2);g.scale(camera,camera);baseCrashDraw(now);g.restore()};
const legacyStart=$('start').onclick,legacyPointer={down:c.onpointerdown,move:c.onpointermove,up:c.onpointerup};
function record(){
  try{return JSON.parse(localStorage.getItem('skyflowBetaRecords')||'{}')||{}}catch{return {}}
}
function careerFinished(){return Number(record()[50])>0||record()[50]===0}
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
  if(level===50){const option=Array.from($('stage').options).find(o=>o.value==='50');if(option)option.textContent='第 50 關 ✓ 生涯完成';}
  $('nextLevel').hidden=level===50;$('success').hidden=false;tone('dep');
}
function setup(){
  mode=$('mode').value;
  camera=mode==='career'?careerZoom(level):1;
  if(mode==='career')$('airport').value=mission(level).airport;
  airport=$('airport').value;
  if(airport==='TSA')camera=1;
  if(airport==='MLE'&&mode!=='career')camera=.75;
  if(airport==='SIN'&&!sinArt.getAttribute('src'))sinArt.src='assets/SIN.webp';
  if(airport==='HKG'&&!hkgArt.getAttribute('src'))hkgArt.src='assets/HKG.webp';
  if(airport==='HND'&&!hndArt.getAttribute('src'))hndArt.src='assets/HND.webp';
  if(airport==='MLE'&&!mleArt.getAttribute('src'))mleArt.src='assets/MLE-play.webp';
  if(airport==='TPE'&&!tpeArt.getAttribute('src'))tpeArt.src=geometry('TPE').image;
  if(airport==='TSA'&&!img.getAttribute('src'))img.src='assets/TSA.webp';
  $('stage').hidden=mode!=='career';
  const rect=c.getBoundingClientRect();
  c.style.objectFit=['TPE','TSA','MLE','HND','HKG','SIN'].includes(airport)?'fill':'contain';
  airMargin=airport!=='TSA'&&airport!=='TPE'&&airport!=='MLE'&&airport!=='HND'&&airport!=='HKG'&&airport!=='SIN'&&mode==='free'&&matchMedia('(orientation: landscape)').matches?Math.max(0,Math.min(650,Math.floor((rect.width/Math.max(1,rect.height)*H-W)/2))):0;
  c.width=W+2*airMargin;
  $('airport').disabled=mode==='career';$('stage').hidden=mode!=='career';
  $('airportName').textContent=airport==='MLE'?'🇲🇻 維拉納 MLE':layouts[airport].name+' '+airport;
  goal=mission(level).goal;
  const special=mission(level).special;
  updateLevelBadge();
  if(mode==='career'&&mission(level).featured)$('levelBadge').textContent+='｜指定 '+mission(level).featured;
  if(mode==='career'&&special!=='departures')$('levelBadge').textContent+=special==='types'?'｜含兩種機型':'｜兩跑道均須離場';
  const legacy=airport==='TSA'&&mode==='career'&&level<=5;
  betaScene=legacy?null:SkyFlowRoutes.build(geometry(airport),W,H);betaTraffic=null;
  if(betaScene){
    const data=geometry(airport);
    const fleetLevel=mode==='career'?level:(airport==='TSA'?readProgress():50);
    const roster=types(airport,fleetLevel);
    if(airport!=='TSA')roster.reverse();
    const featured=mode==='career'&&mission(level).featured;
    if(featured&&roster.includes(featured)){roster.splice(roster.indexOf(featured),1);roster.unshift(featured)}
    const multi=mode==='career'&&level>=6;
    const airCap=level<=10?3+(level>=9?1:0):level<=20?4+(level>=16?1:0):level<=30?5+(level>=26?1:0):level<=40?6+Math.floor((level-31)/4):level<=45?8+(level>=44?1:0):9+(level>=48?1:0);
    const holdSlots=multi?SkyFlowTraffic.buildHoldSlots(worldBounds(),betaScene.runways.length,airCap,{radius:level>=46?75:55,entryAngles:level<=10?1:level<=20?2:level<=30?3:level<=40?4:6}):null;
    betaTraffic=SkyFlowTraffic.create(betaScene,{auto:mode==='watch',smoothWatch:mode==='watch',watchBounds:mode==='watch'?worldBounds():null,sharedRunwayTaxi:airport==='SIN',
      fleet:roster.map(t=>fleet.find(f=>f[0]===t)),
      holds:(airport!=='TSA'&&mode==='free'?[[[.12,.12],[.28,.08],[.55,.08],[.78,.09],[.88,.16],[.70,.22],[.40,.24],[.19,.21]],[[.12,.89],[.28,.82],[.55,.76],[.78,.73],[.88,.82],[.76,.90],[.45,.92],[.23,.93]]]:data.holds).map(r=>r.map(([x,y])=>[x*W+(airport!=='TSA'&&mode==='free'?(x-.5)*2*airMargin:0),y*H]).map(([x,y])=>worldPoint(x,y))),
      cruiseBounds:mode!=='watch'?worldBounds():null,
      holdLimit:multi?(level<=10?5:level<=20?4:level<=40?3:2):0,
      interval:layouts[airport].interval,cap:mode==='career'?Math.min(6,2+Math.floor(level/8)):8,
      ...(multi?{airCap,holdSlots,perOriginCap:airCap,groundCap:8,variedEntry:level>=11,entryBounds:worldBounds(),entryDirections:level<=10?1:level<=20?2:level<=30?4:level<=40?6:8}: {})});
  }
  $('gateStats').textContent='停機位 0/'+(betaScene?betaScene.gates.length:4);
  say(legacy?'從飛機畫線至綠色進場區':(mode==='watch'?'自動管制':'拖曳飛機至跑道入口'));
}
function stepBeta(dt){
  const s=betaTraffic, previous=arr, previousDepartures=dep, warning=s.warning;
  const pending=airport==='SIN'&&sel?.state==='air'&&sel.request!=null;
  s.step(dt,drag);P=s.planes;t=s.time;arr=s.arrivals;dep=s.departures;
  if(arr>previous)tone('land');if(dep>previousDepartures)tone('dep');
  if(pending&&sel.state==='approach')say(sel.name+' 已放行 '+betaScene.runways[sel.lane].id);
  if(s.warning&&!warning){tone('warn');say('航班接近，請調整航線')}
  if(s.timeout){tone('fuel');fail(s.timeout.name+' '+s.timeout.type+' 空中等待超時');return;}
  for(const p of P){if(p.state==='air'&&p.waitLimit&&p.waitRemaining<=p.waitLimit*.3&&!p.waitAlert){p.waitAlert=true;tone('fuel');say(p.name+' 剩餘一圈等待時間，請優先安排降落')}}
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
function routeColor(p){return p.spec[5]<=40?'#2563eb':p.spec[5]<=43?'#06b6d4':p.spec[5]<=45?'#eab308':p.spec[5]<=47?'#f97316':'#ef4444'}
function drawBeta(){
  g.save();g.fillStyle=layouts[airport].color||'#adc6ac';g.fillRect(0,0,c.width,H);g.translate(airMargin,0);g.textAlign='center';
  if(camera<1&&airport!=='MLE'&&artReady()){
    const image=selectedArt(),iw=image.naturalWidth,ih=image.naturalHeight;
    const x=W*(1-camera)/2,y=H*(1-camera)/2,w=W*camera,h=H*camera;
    // Extend only the peripheral scenery, preserving the calibrated central art.
    g.save();
    for(const [dx,dy,sx,sy,sw,sh,dw,dh] of [
      [0,y,0,0,iw*Math.min(.45,x/w),ih,x,h],
      [x+w,y,iw*(1-Math.min(.45,x/w)),0,iw*Math.min(.45,x/w),ih,x,h],
      [x,0,0,0,iw,ih*Math.min(.45,y/h),w,y],
      [x,y+h,0,ih*(1-Math.min(.45,y/h)),iw,ih*Math.min(.45,y/h),w,y]
    ]){g.save();g.translate(dx+dw/2,dy+dh/2);g.scale(dw===x?-1:1,dh===y?-1:1);g.drawImage(image,sx,sy,sw,sh,-dw/2,-dh/2,dw,dh);g.restore();}
    for(const ix of [0,1])for(const iy of [0,1]){const sw=iw*Math.min(.45,x/w),sh=ih*Math.min(.45,y/h);g.save();g.translate(ix?W-x/2:x/2,iy?H-y/2:y/2);g.scale(-1,-1);g.drawImage(image,ix?iw-sw:0,iy?ih-sh:0,sw,sh,-x/2,-y/2,x,y);g.restore();}
    g.restore();
  }
  g.save();g.translate(W*(1-camera)/2,H*(1-camera)/2);g.scale(camera,camera);
  const art=['TPE','MLE','HND','HKG','SIN'].includes(airport)&&artReady();
  if(airport==='MLE'&&art)g.drawImage(mleArt,-W/6,-112*H/675,W*4/3,H*4/3);
  else if(art)g.drawImage(selectedArt(),0,0,W,H);
  else if(airport==='TSA'&&img.naturalWidth)g.drawImage(img,0,0,W,H);
  else{g.fillStyle=layouts[airport].color||'#adc6ac';g.fillRect(0,0,W,H);
    g.fillStyle='#254354';g.font='bold 17px system-ui';g.fillText(layouts[airport].name+'｜配置測試底圖',W/2,29)}
  for(const gate of betaScene.gates){if(!art){line(gate.taxi,'#526675',11);line(gate.taxi,'#edd07c',2);}
    const [x,y]=gate.point,occupied=betaTraffic.stands[betaScene.gates.indexOf(gate)]!==null,col=occupied?'#f4d477':'#a5edd0';g.save();g.strokeStyle=col;g.lineWidth=1.5;g.setLineDash([4,3]);g.strokeRect(x-21,y-23,42,30);g.restore();rr(x-29,y+9,58,20,4,'#173e50');g.fillStyle=col;g.font='bold 11px system-ui';g.fillText(gate.id+' '+(occupied?'使用中':'空位'),x,y+23)}
  for(const r of betaScene.runways){
    if(!art){line([r.start,r.end],'#536471',24);g.setLineDash([19,13]);line([r.start,r.end],'white',2);g.setLineDash([]);}
    const dx=r.end[0]-r.start[0],dy=r.end[1]-r.start[1],len=Math.hypot(dx,dy),nx=-dy/len,ny=dx/len;
    g.save();g.shadowColor='#ffad45';g.shadowBlur=5;for(let d=12;d<len-10;d+=22){for(const side of [-1,1]){const x=r.start[0]+dx*d/len+nx*side*12,y=r.start[1]+dy*d/len+ny*side*12;oval(x,y,2.3,2.3,'#ffe4a0')}}g.restore();
    const lane=betaScene.runways.indexOf(r),available=betaTraffic.owners[lane]===null&&betaTraffic.time>=betaTraffic.clear[lane]&&(airport==='SIN'||betaScene.gates.some((q,i)=>q.lane===lane&&betaTraffic.stands[i]===null));if(drag){const rad=snapRadius(lane),active=snap&&betaSnap===lane;oval(...r.entry,rad,rad,active?(available?'#24e68b55':'#f4d47755'):(available?'#a0ffbd35':'#f4d47725'));}oval(...r.entry,24,24,available?'#a5edd0':'#f4d477');g.beginPath();g.arc(...r.entry,24,0,Math.PI*2);g.strokeStyle=snap&&betaSnap===lane?'#12e0ed':'white';g.lineWidth=snap&&betaSnap===lane?6:3;g.stroke();g.fillStyle='#183f45';g.font='bold 11px system-ui';g.fillText(r.id,r.entry[0],r.entry[1]+4);
  }
  if(trace.length>1){const visible=smooth(trace);line(visible,'#fff',8);line(visible,drag?routeColor(drag):'#26c8dd',4);}
  const aircraft=betaTraffic.planes;
  for(const p of aircraft){
    if(p!==drag&&['air','approach'].includes(p.state)&&(p.showManualRoute||p.manualPending||(p.state==='approach'&&mode!=='watch'))){const path=[[p.x,p.y],...p.route];if(p.state==='air'&&p.request!=null)path.push(betaScene.runways[p.lane].entry);line(path,'#fff',7);line(path,routeColor(p),4);}
    if((p===sel&&p.state==='air')||['approach','landing','taxi','push','backtrack','takeoff'].includes(p.state)){g.beginPath();g.arc(p.x,p.y,['air','approach'].includes(p.state)?34:24,0,Math.PI*2);g.strokeStyle='#ffe188';g.lineWidth=2.5;g.stroke();}
    const air=['air','approach'].includes(p.state),scale=air?Math.min(.92,.92/p.spec[1]):.45/Math.sqrt(p.spec[1]);
    g.save();g.translate(p.x,p.y);g.scale(scale,scale);g.translate(-p.x,-p.y);const heading=p.a;
    if(!Number.isFinite(p.visualHeading))p.visualHeading=heading;
    const turn=Math.atan2(Math.sin(heading-p.visualHeading),Math.cos(heading-p.visualHeading));
    const now=performance.now(),elapsed=Math.min(.05,Math.max(0,(now-(p.visualHeadingAt??now))/1000));p.visualHeadingAt=now;
    p.visualHeading+=Math.max(-9.6*elapsed,Math.min(9.6*elapsed,turn));
    p.a=p.visualHeading;try{plane(p,true)}finally{p.a=heading}g.restore();
    if(p.state==='service'){const f=Math.max(0,Math.min(1,1-p.service/p.spec[6])),vx=p.x+20+Math.sin(f*Math.PI)*12,vy=p.y+15;rr(vx,vy,15,8,2,'#f4d47c');rr(vx+2,vy+1,5,5,1,'#e6f6ff');oval(vx+3,vy+8,2,2,'#344653');oval(vx+12,vy+8,2,2,'#344653');rr(p.x-22,p.y+26,44,5,2,'#ffffffaa');rr(p.x-22,p.y+26,44*f,5,2,'#35c98a');}
    if(air){const d=Math.min(Infinity,...aircraft.filter(q=>q!==p&&['air','approach'].includes(q.state)).map(q=>Math.hypot(q.x-p.x,q.y-p.y)));if(d<65){g.beginPath();g.arc(p.x,p.y,d<45?38:52,0,Math.PI*2);g.strokeStyle=d<45?'#ff514d':'#ffd34f';g.lineWidth=4;g.stroke();}}
  }
  g.restore();
  const boxes=aircraft.map(p=>{const [x,y]=screenPoint(p.x,p.y);return {x:x-16*camera,y:y-16*camera,w:32*camera,h:32*camera}});
  const status={air:'盤旋',approach:'進場',landing:'降落',taxi:'滑行',ready:'待推出',push:'推出',backtrack:'回滑',takeoff:'起飛'};
  for(const p of aircraft)p.labelBox=null;
  for(const p of aircraft){
    const [sx,sy]=screenPoint(p.x,p.y);if(sx<0||sx>W||sy<0||sy>H)continue;
    const state=p.state==='service'?'地勤 '+Math.ceil(p.service)+'s':status[p.state];
    const label=p.name+' '+p.type+(p.state==='air'&&p.waitAlert?' · '+Math.ceil(p.waitRemaining)+'s':'')+(p.state==='air'?'': ' · '+(betaScene.gates[p.i]?.id||'')+' '+state);
    g.font='bold 12px system-ui';
    const w=Math.ceil(g.measureText(label).width)+20,h=20;
    const positions=[[0,-36],[0,36],[w/2+22,0],[-w/2-22,0],[0,-60],[0,60],[w/2+20,-32],[-w/2-20,32]];
    const candidates=positions.map(([dx,dy])=>({x:Math.max(1-airMargin,Math.min(W+airMargin-w-1,sx+dx-w/2)),y:Math.max(1,Math.min(H-h-1,sy+dy-h/2)),w,h}));
    const overlap=c=>boxes.reduce((sum,o)=>sum+Math.max(0,Math.min(c.x+c.w,o.x+o.w)-Math.max(c.x,o.x))*Math.max(0,Math.min(c.y+c.h,o.y+o.h)-Math.max(c.y,o.y)),0);
    const b=candidates.reduce((best,c)=>overlap(c)<overlap(best)?c:best);
    const [bx,by]=worldPoint(b.x,b.y);p.labelBox={x:bx,y:by,w:b.w/camera,h:b.h/camera};boxes.push(b);line([[sx,sy],[b.x+b.w/2,b.y+b.h/2]],'#33505c88',1);
    rr(b.x,b.y,w,h,5,'#faffffed');rr(b.x+2,b.y+2,5,h-4,2,routeColor(p));g.fillStyle=p.state==='air'&&p.waitAlert?'#b91c1c':'#173e50';g.fillText(label,b.x+w/2+3,b.y+14);
  }
  g.restore();
}
$('stage').replaceChildren();
for(let i=1;i<=readProgress();i++)$('stage').add(new Option('第 '+i+' 關'+(i===50&&careerFinished()?' ✓ 生涯完成':''),String(i)));
$('stage').value=String(level);$('stage').onchange=()=>{level=Number($('stage').value);setup()};
$('mode').onchange=setup;$('airport').onchange=setup;
$('start').onclick=()=>{
  if(!artReady()){say('機場準備中，請稍候…');return}
  if(!betaScene||ended||completed){legacyStart();if(run)$('stage').disabled=true;return}
  unlock();run=!run;$('stage').disabled=$('airport').disabled=$('mode').disabled=true;
  $('start').textContent=run?'暫停':'繼續';
};
let activePointer=null;
c.onpointerdown=ev=>{
  if(!betaScene)return legacyPointer.down(ev);
  if(!run||mode==='watch'||activePointer!==null||ev.isPrimary===false)return;
  const [x,y]=pos(ev);
  const eligible=P.filter(p=>{const [sx,sy]=screenPoint(p.x,p.y);return p.state==='air'&&sx>=0&&sx<=W&&sy>=0&&sy<=H;});
  const labelHit=eligible.filter(p=>{const b=p.labelBox;return b&&x>=b.x-8&&x<=b.x+b.w+8&&y>=b.y-8&&y<=b.y+b.h+8}).sort((a,b)=>Math.hypot(x-a.labelBox.x-a.labelBox.w/2,y-a.labelBox.y-a.labelBox.h/2)-Math.hypot(x-b.labelBox.x-b.labelBox.w/2,y-b.labelBox.y-b.labelBox.h/2))[0];
  const nearest=eligible.sort((a,b)=>Math.hypot(x-a.x,y-a.y)-Math.hypot(x-b.x,y-b.y))[0];
  const direct=nearest&&Math.hypot(x-nearest.x,y-nearest.y)<=18;
  const p=direct?nearest:labelHit||nearest;
  const rect=c.getBoundingClientRect(), touchScale=previewScale();
  if(!p||(!labelHit&&Math.hypot(x-p.x,y-p.y)>Math.max(75,32/(touchScale*camera))))return;
  activePointer=ev.pointerId;sel=drag=p;trace=[[p.x,p.y]];snap=false;betaSnap=-1;c.setPointerCapture(ev.pointerId);
};
function snapRadius(lane){
  if(airport==='SIN'){
    const [a,b]=betaScene.runways;
    return Math.max(.65*Math.hypot(a.entry[0]-b.entry[0],a.entry[1]-b.entry[1]),36/(previewScale()*camera));
  }
  return Math.max(95,42/(previewScale()*camera))*(airport==='TPE'&&lane===1?1.25:1)}
function appendPoint(ev){
  if(!drag||ev.pointerId!==activePointer)return;
  const raw=pos(ev),[left,top,right,bottom]=worldBounds(),q=[Math.max(left+20,Math.min(right-20,raw[0])),Math.max(top+20,Math.min(bottom-20,raw[1]))];
  if(snap)trace.pop();
  const previous=betaSnap;
  const a=trace.at(-1),dx=q[0]-a[0],dy=q[1]-a[1];
  const candidates=betaScene.runways.map((r,i)=>({i,d:Math.hypot(q[0]-r.entry[0],q[1]-r.entry[1])})).filter(v=>v.d<snapRadius(v.i)).sort((a,b)=>a.d-b.d);
  const retained=previous>=0&&Math.hypot(raw[0]-betaScene.runways[previous].entry[0],raw[1]-betaScene.runways[previous].entry[1])<snapRadius(previous)*1.25;
  betaSnap=retained&&(!candidates.length||candidates[0].i===previous||candidates[0].d+12>=Math.hypot(q[0]-betaScene.runways[previous].entry[0],q[1]-betaScene.runways[previous].entry[1]))?previous:candidates[0]?.i??-1;snap=betaSnap>=0;
  if(snap){if(Math.hypot(dx,dy)>4)trace.push(q);trace.push(betaScene.runways[betaSnap].entry);if(previous!==betaSnap){tone('snap');say('✓ 已吸附 '+betaScene.runways[betaSnap].id)}}
  else if(Math.hypot(dx,dy)>4)trace.push(q);
}
function samplePointer(ev){
  if(!drag||ev.pointerId!==activePointer)return;
  const samples=typeof ev.getCoalescedEvents==='function'?ev.getCoalescedEvents():[];
  for(const sample of samples)appendPoint({pointerId:ev.pointerId,clientX:sample.clientX,clientY:sample.clientY});
  appendPoint(ev);
}
c.onpointermove=ev=>betaScene?samplePointer(ev):legacyPointer.move(ev);
c.onpointerup=ev=>{
  if(!betaScene)return legacyPointer.up(ev);
  if(!drag||ev.pointerId!==activePointer)return;samplePointer(ev);
  const path=smooth(trace).slice(1);
  if(snap&&(!path.length||Math.hypot(path.at(-1)[0]-betaScene.runways[betaSnap].entry[0],path.at(-1)[1]-betaScene.runways[betaSnap].entry[1])>0.01))path.push(betaScene.runways[betaSnap].entry);
  if(snap){betaTraffic.assign(drag,betaSnap,path);drag.showManualRoute=true;const taxiBlocker=airport==='SIN'&&betaTraffic.planes.find(p=>p.state==='taxi'||p.state==='push');say('已申請 '+betaScene.runways[betaSnap].id+(taxiBlocker?'，等待 '+taxiBlocker.name+' 淨空共用滑行道':'，等待放行'))}
  else if(path.length){betaTraffic.redirect(drag,path);drag.showManualRoute=true;say('航線已更新')}
  activePointer=null;drag=null;trace=[];snap=false;
};
c.onpointercancel=ev=>{if(betaScene&&ev.pointerId!==activePointer)return;activePointer=null;drag=null;trace=[];snap=false;betaSnap=-1};
c.onlostpointercapture=ev=>{if(betaScene&&ev.pointerId===activePointer)c.onpointercancel(ev)};
$('clear').onclick=()=>{if(mode==='watch'||!sel||sel.state!=='air')return;sel.route=[];sel.showManualRoute=false;sel.land=false;sel.request=null;sel.custom=[];sel.manualPending=false};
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
