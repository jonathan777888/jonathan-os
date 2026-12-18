'use strict';
// Walk the real parent edges. A drag can stop halfway along a curve.
// Geometry is independent of pixels, so both eyes use the same position.
const SynapseTravel=(()=>{
  function route(graph,from,t,target){
    const up=new Map(graph.edges.map(edge=>[edge.b,edge]));
    const chain=node=>{
      const result=[];
      while(up.has(node)&&result.length<graph.nodes.length){
        const edge=up.get(node);result.push(edge);node=edge.a;
      }
      return {root:node,edges:result};
    };
    const start=chain(from.b),finish=chain(target);
    if(start.root!==finish.root)return [];
    let a=start.edges,b=finish.edges;
    while(a.length&&b.length&&a.at(-1)===b.at(-1)){a.pop();b.pop()}
    const steps=[];
    if(!a.length)steps.push({edge:from,begin:t,end:1});
    else a.forEach((edge,i)=>steps.push({edge,begin:i?1:t,end:0}));
    for(const edge of b.reverse())steps.push({edge,begin:0,end:1});
    return steps.filter(s=>s.begin!==s.end);
  }
  function follow(graph,edge,t,project){
    let best={edge,...project(edge)};
    // Only change links at a junction. A nearby crossing is not a junction.
    const junction=t<=.15?edge.a:t>=.85?edge.b:null;
    if(junction!==null){
      for(const e of graph.edges){
        if(e===edge||e.a!==junction&&e.b!==junction)continue;
        const n=project(e);
        if(n.d<best.d*.88)best={edge:e,...n};
      }
    }
    return {edge:best.edge,t:best.t<.025?0:best.t>.975?1:best.t};
  }
  function nearestNode(nodes,px,py,point,radius){
    let hit=null,best=radius*radius;
    for(const item of nodes){
      const p=point(item),d=(px-p.x)**2+(py-p.y)**2;
      if(d<=best){hit=item;best=d}
    }
    return hit;
  }
  return {route,follow,nearestNode};
})();
if(typeof module!=='undefined')module.exports=SynapseTravel;
