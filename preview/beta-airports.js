// Simplified design-space layouts for preview use only (1031 × 562).
(function(root){
  const fleet=[['ATR72',.78,.94,2,1,36,8],['A320',1,1,2,0,46,10],['B737',1.08,.94,2,0,49,10],['A321neo',1.22,1,2,0,47,11],['A330',1.35,1.22,2,0,44,14],['B777',1.48,1.25,2,0,45,15],['E190',.91,.83,2,0,48,9],['B787',1.36,1.3,2,0,46,14],['A350',1.45,1.34,2,0,46,14],['B747-8',1.62,1.42,4,0,43,18],['B777F',1.48,1.25,2,0,44,16],['A380',1.7,1.55,4,0,42,20]];
  const layouts={
    TSA:{name:'台北松山',level:1,allowed:['ATR72','A320','B737','A321neo','E190'],lanes:[[72,297,930,297,395,[355,520,680,845]]],interval:45},
    MLE:{name:'馬爾地夫維拉納',level:6,allowed:['ATR72','A320','B737','E190','A321neo','A330','B777'],lanes:[[85,290,933,260,393,[325,495,677]]],interval:41,color:'#8accca'},
    TPE:{name:'桃園國際',level:11,interval:34,color:'#a7c2a1'},
    HND:{name:'東京羽田',level:21,lanes:[[75,150,925,120,230,[305,465,630]],[930,395,75,425,320,[355,540,740]]],interval:31,color:'#b9c7ce'},
    HKG:{name:'香港國際',level:31,lanes:[[900,130,85,155,226,[340,530,720]],[84,424,937,415,324,[285,475,665]]],interval:29,color:'#9cc6cd'},
    SIN:{name:'新加坡樟宜',level:41,lanes:[[65,143,960,178,245,[350,505,685]],[76,445,910,406,329,[285,465,650]]],interval:27,color:'#a0c7ab'}
  };
  const milestones=[[1,'ATR72','A320','B737'],[6,'E190','A321neo'],[11,'A330','B777'],[21,'B787','A350'],[31,'B777F'],[41,'B747-8'],[46,'A380']];
  const all=milestones.flatMap(row=>row.slice(1));
  function geometry(id){
    if(root.SkyFlowGeometry[id])return root.SkyFlowGeometry[id];
    const g={runways:[],gates:[],taxiways:[],holds:[]},norm=(x,y)=>[x/1031,y/562];
    layouts[id].lanes.forEach(([x,y,end,ey,gy,stands],lane)=>{
      const exit=end+(x-end)*.09, exitY=ey+(y-ey)*.09, spine=(gy+exitY)/2;
      g.runways.push({id:'R'+(lane+1),entry:norm(x,y),start:norm(x,y),end:norm(end,ey),exit:norm(exit,exitY)});
      for(const gx of stands){
        const point=norm(gx,gy);
        g.gates.push({id:String.fromCharCode(65+lane)+(g.gates.filter(q=>q.lane===lane).length+1),lane,point});
        g.taxiways.push([norm(exit,exitY),norm(exit,spine),norm(gx,spine),point]);
      }
      const hy=lane?506:56,dir=x<500?1:-1;
      g.holds.push([norm(x,hy),norm(x+dir*155,hy+12),norm(x+dir*90,hy+40)]);
    });
    return g;
  }
  function airportAt(level){return Object.keys(layouts).filter(k=>layouts[k].level<=level).pop()}
  function types(id,level){return milestones.filter(row=>row[0]<=level).flatMap(row=>row.slice(1)).filter(t=>(layouts[id].allowed||all).includes(t))}
  function mission(level){
    const airport=airportAt(level),stage=level-layouts[airport].level;
    const featured={MLE:'E190',TPE:'A330',HND:'B787',HKG:'B777F',SIN:level>=46?'A380':'B747-8'};
    return {airport,featured:stage%4===0?featured[airport]:null,goal:level<=5?level+1:2+Math.min(4,Math.floor(stage/2)),special:level>5&&stage%3===2?'types':level>10&&stage%3===1?'lanes':'departures'};
  }
  root.SkyFlowBeta={layouts,geometry,airportAt,types,mission,milestones,fleet};
})(typeof window==='undefined'?globalThis:window);
