const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict');
function deck(saved='1',replay=null){
const nodes=new Map(),m=new Map([['skyflowPreviewLevel',saved]]),session=new Map(replay?[['skyflowPreviewLevelReplay',replay]]:[]);
const store=m=>({getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)});
const gradient={addColorStop(){}},ctx=new Proxy({},{get:(_,k)=>k==='measureText'?s=>({width:s.length*6}):['createRadialGradient','createLinearGradient'].includes(k)?()=>gradient:()=>{}});
const element=id=>{if(!nodes.has(id))nodes.set(id,{value:id==='mode'?'career':id==='airport'?'TSA':'',style:{},width:1031,height:562,hidden:true,showModal(){this.hidden=false},close(){this.hidden=true},getContext:()=>ctx,add(){},replaceChildren(){},getBoundingClientRect:()=>({width:1031,height:562,left:0,top:0}),setPointerCapture(){},click(){this.onclick?.()}});return nodes.get(id)};
const env={document:{cookie:'',querySelector:s=>element(s==='canvas'?'c':s.replace('#','')),getElementById:element,createElement:element,addEventListener(){}},sessionStorage:store(session),localStorage:store(m),Image:class{},Option:class{},requestAnimationFrame(){},performance:{now:()=>100},location:{reload(){}},console,innerWidth:1031,innerHeight:562};
env.window=env;vm.createContext(env);
const run=s=>vm.runInContext(s,env);
for(const match of fs.readFileSync('preview/index.html','utf8').matchAll(/<script(?: src="([^"]+)")?>([\s\S]*?)<\/script>/g))run(match[1]?fs.readFileSync('preview/'+match[1],'utf8'):match[2]);
return {run,element,m,session};
}
for(let lv=1;lv<=50;lv++){
 let d=deck(String(lv));d.element('start').click();d.run('draw();step(.04);draw()');
 if(lv<=5){d.run("for(let i=0;i<96000&&!completed&&!ended;i++){for(const p of P){if(p.state==='air'&&!p.land&&owner===null&&t>=clear&&!P.some(q=>q!==p&&q.state==='air'&&q.land)){p.land=true;route(p,[entry(p)],'air')}}step(.05)}")}else{
 d.run("for(let i=0;i<72000&&!completed&&!ended;i++){for(const p of betaTraffic.planes)if(p.state==='air'&&p.request===null)betaTraffic.assign(p,p.lane);step(.05)}");
 }
 assert.ok(d.run('completed'),String(lv));assert.equal(d.m.get('skyflowPreviewLevel'),String(Math.min(50,lv+1)));
}
const d=deck('21','6');assert.equal(d.run('level'),6);assert.equal(d.m.get('skyflowPreviewLevel'),'21');console.log('Career goals, replay and persistence passed');
// Pointer mapping when a landscape canvas is letterboxed inside the viewport.
for(const [width,height] of [[844,390],[1180,820],[1440,900]]){
 const d=deck('11');const canvas=d.element('c');
 canvas.getBoundingClientRect=()=>({width,height,left:0,top:0});
 d.element('start').click();d.run('step(.04)');
 const point=d.run('[P[0].x,P[0].y]'),entry=d.run('betaScene.runways[0].entry');
 const scale=Math.min(width/1031,height/562);
 const event=([x,y])=>({clientX:(width-1031*scale)/2+x*scale,clientY:(height-562*scale)/2+y*scale,pointerId:1});
 canvas.onpointerdown(event(point));canvas.onpointermove(event(entry));canvas.onpointerup(event(entry));
 d.run('step(.04)');assert.equal(d.run('P[0].state'),'approach');
}
console.log('Landscape pointer mapping passed at three viewport sizes');
