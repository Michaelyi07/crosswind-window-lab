import fs from 'node:fs'
import vm from 'node:vm'
import assert from 'node:assert/strict'
const {base,field}=JSON.parse(fs.readFileSync('inputs/range.json'))
const {flight,solve,integrate}=vm.runInNewContext(fs.readFileSync('reference/physics.js','utf8')+';({flight,solve,integrate})')
const records=[]
function run(name,s){
 const {roots,feasible}=solve(s)
 const solutions=Array.from(roots,f=>{
  const path=integrate(s,f),end=path.at(-1)
  const delta=Math.hypot(f.point(f.stop).x-end.x,f.point(f.stop).y-end.y)
  assert.ok(delta<1e-8&&Math.abs(f.err)<1e-7)
  return {angle:f.angle,tangent:f.tangent,clear:f.clear,err:f.err,stop:f.stop,time:f.time,gap:f.gap,steps:path.length-1,end,delta}
 })
 records.push({name,solutions,feasible:feasible.length})
 return solutions
}
const ref=run('8 m',base)
const match=(a,b)=>a.length===2&&a.every((p,i)=>Math.abs(p.angle-b[i])<=.1)
assert.ok(match(ref,[26.565,63.435]))
const wrong=match(ref,[27.565,63.435]);assert.equal(wrong,false)
assert.ok(Math.abs(run('limit',{...base,d:10})[0].angle-45)<.001&&records.at(-1).solutions.length===1)
assert.ok(records.at(-1).solutions[0].tangent)
const single=run('domain',{...base,d:5,v:13,g:9})
assert.ok(single.length===1&&!single[0].tangent&&Math.abs(single[0].angle-7.72128)<.001)
assert.equal(run('11 m',{...base,d:11}).length,0);assert.equal(records.at(-1).feasible,0)
assert.equal(run('edge',{...base,d:10.1}).length,0);assert.ok(records.at(-1).feasible>0)
const windy=run('3 bands',field);assert.deepEqual(windy.map(q=>q.clear),[false,true])
for(const f of windy){
 let x=0,u=field.v*Math.cos(f.angle*Math.PI/180),t=0
 for(const [end,w] of field.wind){
  const distance=Math.min(field.d,end)-x
  const v=Math.sqrt(u*u+2*field.k*w*distance)
  t+=(v-u)/(field.k*w);x+=distance;u=v
 }
 assert.ok(Math.abs(t-f.time)<1e-9)
 assert.ok(Math.abs(field.v*Math.sin(f.angle*Math.PI/180)*t-field.g*t*t/2-field.h)<1e-8)
}
const narrow=run('thin',{...base,blocks:[[3.99999,4.00001,.99,1]]})
assert.deepEqual(narrow.map(q=>q.clear),[false,true])
assert.ok(Math.abs(narrow[0].end.x-3.99999)<1e-8)
const tangent=run('tangent',{...base,blocks:[[3.93,4.07,1,1.01]]})
assert.deepEqual(tangent.map(q=>q.clear),[false,true]);assert.ok(Math.abs(tangent[0].end.x-4)<1e-6)
const miss=run('above',{...base,blocks:[[3.93,4.07,1.001,1.01]]})
assert.ok(miss.every(q=>q.clear))
for(let v of [9,11,13])for(let d of [5,8,10,12])for(let h of [0,1,2.5]){
 const s={...base,v,d,h},k=s.g*d*d/(2*v*v),disc=d*d-4*k*(h+k)
 const angles=disc<0?[]:[-1,1].map(a=>Math.atan((d+a*Math.sqrt(disc))/(2*k))*180/Math.PI).filter(a=>a>=5&&a<=80)
 const got=solve(s).roots
 assert.equal(got.length,angles.length)
 assert.ok(angles.every((a,i)=>Math.abs(got[i].angle-a)<1e-6))
}
console.log(JSON.stringify({at:new Date(),records,wrongExpectationPass:wrong,analyticCases:36},null,2))