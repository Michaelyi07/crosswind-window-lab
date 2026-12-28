// Forward motion in each uniform band. Split exactly at band boundaries.
function flight(s,angle){
 const a=angle*Math.PI/180,vy=s.v*Math.sin(a),span=[]
 let x=0,t=0,u=s.v*Math.cos(a)
 for(const [end,w] of s.wind){
  const right=Math.min(end,s.d),acc=w*s.k
  if(right<=x)continue
  const v2=u*u+2*acc*(right-x)
  if(v2<=0)return null
  const dt=2*(right-x)/(u+Math.sqrt(v2))
  span.push({x,t,u,acc,right,end:t+dt})
  t+=dt;x=right;u=Math.sqrt(v2)
  if(x>=s.d)break
 }
 if(x<s.d)return null
 const y=time=>vy*time-s.g*time*time/2
 function timeAt(x){
  const b=span.find(b=>x<=b.right)||span.at(-1)
  return b.t+2*(x-b.x)/(b.u+Math.sqrt(b.u*b.u+2*b.acc*(x-b.x)))
 }
 function point(time){
  const b=span.find(b=>time<=b.end)||span.at(-1),h=time-b.t
  return {x:b.x+b.u*h+b.acc*h*h/2,y:y(time),t:time}
 }
 // Continuous vertical range on the intersection with the slab.
 function test([l,r,bottom,top]){
  if(l>s.d||r<0)return null
  const i=timeAt(Math.max(0,l)),j=timeAt(Math.min(s.d,r))
  const low=Math.min(y(i),y(j)),high=y(Math.max(i,Math.min(j,vy/s.g)))
  const gap=Math.max(low-top,bottom-high)
  const contact=[i,j]
  for(const h of [bottom,top]){
   const q=vy*vy-2*s.g*h
   if(q>=-1e-9)for(const sign of [-1,1])contact.push((vy+sign*Math.sqrt(Math.max(0,q)))/s.g)
  }
  const hit=gap<=1e-9
  return {gap,hit,first:hit?Math.min(...contact.filter(v=>v>=i-1e-8&&v<=j+1e-8&&y(v)>=bottom-1e-8&&y(v)<=top+1e-8)):null}
 }
 const check=s.blocks.map(test).filter(Boolean)
 const hits=check.filter(o=>o.hit)
 return {angle,span,vy,time:t,point,timeAt,y,end:y(t),err:y(t)-s.h,clear:!hits.length,
   stop:hits.length?Math.min(...hits.map(o=>o.first)):t,gap:check.length?Math.min(...check.map(o=>o.gap)):null}
}
// Exact constant-acceleration integration, at fixed ticks with substeps for events.
function integrate(s,f){
 let path=[{x:0,y:0,t:0}],x=0,y=0,v=f.vy,t=0,u=f.span[0].u
 for(let n=1;t<f.stop-1e-10;n++){
  const end=Math.min(f.stop,n*s.dt)
  for(const b of f.span){
   if(b.end<=t)continue
   const next=Math.min(end,b.end),h=next-t
   x+=u*h+b.acc*h*h/2;u+=b.acc*h
   y+=v*h-s.g*h*h/2;v-=s.g*h;t=next
   if(t>=end)break
  }
  path.push({x,y,t})
 }
 return path
}
function solve(s){
 const [lo,hi]=s.angles,step=.1,grid=[],roots=[]
 const sample=a=>flight(s,a)
 const add=f=>{if(f&&Math.abs(f.err)<1e-7&&!roots.some(q=>Math.abs(q.angle-f.angle)<1e-5))roots.push(f)}
 for(let i=0;i<=Math.round((hi-lo)/step);i++)grid.push(sample(lo+i*step))
 // Refine interior maxima so a double root or two roots in a single cell survive.
 let nodes=[...grid]
 for(let i=1;i<grid.length-1;i++){
  let f=grid[i]
  if(!f||!grid[i-1]||!grid[i+1]||f.err<grid[i-1].err||f.err<grid[i+1].err)continue
  let l=grid[i-1].angle,r=grid[i+1].angle
  for(let j=0;j<50;j++){
   let a=(2*l+r)/3,b=(l+2*r)/3
   if(sample(a).err<sample(b).err)l=a;else r=b
  }
  nodes.push(sample((l+r)/2))
 }
 nodes=nodes.filter(Boolean).sort((a,b)=>a.angle-b.angle)
 for(let i=0;i<nodes.length;i++){
  let a=nodes[i],b=nodes[i+1]
  if(Math.abs(a.err)<1e-10)add(a)
  if(!b||a.err*b.err>=0||Math.min(Math.abs(a.err),Math.abs(b.err))<1e-10)continue
  for(let j=0;j<46;j++){
   const c=sample((a.angle+b.angle)/2)
   if(c.err*a.err<=0)b=c;else a=c
  }
  add(b)
 }
 const feasible=grid.filter(f=>f&&f.clear&&Math.abs(f.err)<=s.half+1e-9)
 for(const f of roots){
  // An isolated envelope contact touches zero without changing sign.
  const left=sample(f.angle-0.001),right=sample(f.angle+0.001)
  f.tangent=roots.length===1&&!!left&&!!right&&left.err<0&&right.err<0&&Math.abs(f.err)<1e-9
 }
 return {roots:roots.sort((a,b)=>a.angle-b.angle),feasible,grid}
}