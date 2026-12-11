const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
function deck(saved='1',replay=null){
const nodes=new Map(),m=new Map([['skyflowPreviewLevel',saved]]),session=new Map(replay?[['skyflowPreviewLevelReplay',replay]]:[]);
const store=m=>({getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)});
const gradient={addColorStop(){}},ctx=new Proxy({},{get:(_,k)=>k==='measureText'?s=>({width:s.length*6}):['createRadialGradient','createLinearGradient'].includes(k)?()=>gradient:()=>{}});
const element=id=>{if(!nodes.has(id))nodes.set(id,{value:id==='mode'?'career':id==='airport'?'TSA':'',style:{},addEventListener(){},animate(){},width:1031,height:562,hidden:true,showModal(){this.hidden=false},close(){this.hidden=true},getContext:()=>ctx,add(){},replaceChildren(){},getBoundingClientRect:()=>({width:1031,height:562,left:0,top:0}),setPointerCapture(){},click(){this.onclick?.()}});return nodes.get(id)};
const env={document:{cookie:'',querySelector:s=>element(s==='canvas'?'c':s.replace('#','')),getElementById:element,createElement:element,addEventListener(){}},sessionStorage:store(session),localStorage:store(m),Image:class{complete=true;naturalWidth=1031;getAttribute(k){return this[k]}},matchMedia:()=>({matches:false}),Option:class{},requestAnimationFrame(){},performance:{now:()=>100},location:{reload(){}},console,innerWidth:1031,innerHeight:562};
env.window=env;vm.createContext(env);
const run=s=>vm.runInContext(s,env);
for(const match of fs.readFileSync('preview/index.html','utf8').matchAll(/<script(?: src="([^"]+)")?>([\s\S]*?)<\/script>/g))run(match[1]?fs.readFileSync('preview/'+match[1].split('?')[0],'utf8'):match[2]);
return {run,element,m,session};
}

for(let lv=1;lv<=50;lv++){
 let d=deck(String(lv));assert.equal(d.run('camera'),lv<=10?1:lv<=20?.9:lv<=30?.8:lv<=40?.7:lv<=45?.65:.6);d.element('start').click();d.run('draw();step(.04);draw()');
 if(lv<=5){d.run("for(let i=0;i<96000&&!completed&&!ended;i++){for(const p of P){if(p.state==='air'&&!p.land&&owner===null&&t>=clear&&!P.some(q=>q!==p&&q.state==='air'&&q.land)){p.land=true;route(p,[entry(p)],'air')}}step(.05)}")}else{
 d.run("for(let i=0;i<72000&&!completed&&!ended;i++){for(const p of betaTraffic.planes)if(p.state==='air'&&p.request===null)betaTraffic.assign(p,p.lane);step(.05)}");
 }
 assert.ok(d.run('completed'),String(lv));assert.equal(d.m.get('skyflowPreviewLevel'),String(Math.min(50,lv+1)));
}
const d=deck('21','6');assert.equal(d.run('level'),6);assert.equal(d.m.get('skyflowPreviewLevel'),'21');console.log('Career goals, replay and persistence passed');
// The canvas fills its bounds; pointer coordinates also include the career zoom.
for(const [width,height] of [[844,390],[1180,820],[1440,900]]){
 const d=deck('11');const canvas=d.element('c');
 canvas.getBoundingClientRect=()=>({width,height,left:0,top:0});
 d.element('start').click();d.run('step(.04)');
 const point=d.run('[P[0].x,P[0].y]'),entry=d.run('betaScene.runways[0].entry');
 const zoom=d.run("camera");
 const event=([x,y])=>({clientX:width*(.5+(x/1031-.5)*zoom),clientY:height*(.5+(y/562-.5)*zoom),pointerId:1});
 canvas.onpointerdown(event(point));
 const midpoint=[(point[0]+entry[0])/2,(point[1]+entry[1])/2];
 const second={...event(midpoint),pointerId:2,isPrimary:false};
 canvas.onpointerdown(second);canvas.onpointermove(second);canvas.onpointerup(second);
 assert.equal(d.run('activePointer'),1);
 canvas.onpointermove({...event(entry),getCoalescedEvents:()=>[event(midpoint)]});
 assert.ok(d.run('trace.length')>=3);canvas.onpointerup(event(entry));
 d.run('step(.04)');assert.equal(d.run('P[0].state'),'approach');
}
console.log('Landscape pointer mapping passed at three viewport sizes');

const speedDeck=deck('11');
for(let expected of [2,3,4,5,1]){
 speedDeck.element('speed').click();
 assert.equal(speedDeck.run('speed'),expected);
}
console.log('Speed selector 1–5× cycle passed');

// Drag across the upper threshold on the way to the lower one at desktop zoom.
for(const level of [41,50]){
 const d=deck(String(level)),canvas=d.element('c');
 canvas.getBoundingClientRect=()=>({width:1440,height:900,left:0,top:0});
 d.element('start').click();d.run('step(.04)');
 const event=expr=>{
   const [x,y]=d.run('screenPoint(...('+expr+'))');
   return {clientX:x*1440/1031,clientY:y*900/562,pointerId:1,pointerType:'mouse'};
 };
 canvas.onpointerdown(event('[P[0].x,P[0].y]'));
 canvas.onpointermove(event('betaScene.runways[0].entry'));assert.equal(d.run('betaSnap'),0);
 const lower=event('betaScene.runways[1].entry');
 canvas.onpointermove(lower);assert.equal(d.run('betaSnap'),1);
 canvas.onpointerup(lower);assert.equal(d.run('P[0].lane'),1);
 d.run('step(.04)');assert.equal(d.run('P[0].state'),'approach');
}
console.log('Changi desktop lower threshold passed at both career zooms');

// Recreate a taxiing A1 arrival after both runway thresholds have cleared.
{
 const d=deck('41');d.element('start').click();d.run('step(.04)');
 const state=d.run(`(()=>{
   const first=P[0],next=P[1];
   betaTraffic.assign(first,0);
   for(let i=0;i<4000 && !(first.state==='taxi' && betaTraffic.owners[0]===null && t>=betaTraffic.clear[0]);i++)step(.05);
   const fills=[];const original=oval;
   try{oval=(x,y,rx,ry,color)=>{if(rx===24&&ry===24)fills.push([x,y,color]);};drawBeta()}finally{oval=original}
   const colors=betaScene.runways.map(r=>fills.find(f=>f[0]===r.entry[0]&&f[1]===r.entry[1])?.[2]);
   sel=next;betaTraffic.assign(next,1);step(.05);
   const waiting=next.state==='air' && next.request!==null;
   for(let i=0;i<4000 && next.state==='air';i++)step(.05);
   return [colors.join(','),waiting,next.state,$('msg').textContent];
 })()`);
 assert.equal(state[0],'#a5edd0,#a5edd0');assert.equal(state[1],true);
 assert.equal(state[2],'approach');assert.match(state[3],/已放行 02R\/20L/);
}
