const el=k=>document.getElementById(k),cv=el('chart')
let input,s,solutions,selected,path=[],tick=0,hover=null,transform,active='',frame=0,stamp=0,startTick=0
const vars=[['d','投掷距离','m',5,12,.1],['h','窗口中心高度','m',0,2.5,.05],['v','初速度','m/s',9,13,.1],['g','重力加速度','m/s²',9,11,.1]]
const fmt=x=>(Math.abs(x)<1e-8?0:x).toFixed(3)
function draw(){
 if(!s)return
 const pos=path[tick]
 transform=paint(cv,s,solutions,selected,pos,hover)
 for(const [name,value] of Object.entries({
  time:pos?fmt(pos.t)+' s':'—',px:pos?fmt(pos.x)+' m':'—',py:pos?fmt(pos.y)+' m':'—',
  gap:!selected?'—':selected.gap!=null?fmt(selected.gap)+' m':'无障碍',
  phase:!pos?'无弹道':tick===path.length-1?selected.clear?'到达窗口':'撞击停止':frame?'演算中':tick?'暂停':'待发射'
 }))el(name).textContent=value
 el('seek').value=tick;el('play').textContent=frame?'Ⅱ　暂停':'▶　播放'
 el('step').disabled=!pos||tick>=path.length-1
}
function stop(){cancelAnimationFrame(frame);frame=0}
function setTick(t){stop();tick=t;draw()}
function play(now){
 tick=Math.min(path.length-1,startTick+Math.floor((now-stamp)/1000/s.dt))
 if(tick===path.length-1)frame=0;else frame=requestAnimationFrame(play)
 draw()
}
function select(i){
 stop();selected=solutions[i];path=selected?integrate(s,selected):[]
 for(let k of ['play','rewind','seek'])el(k).disabled=!selected
 el('seek').max=Math.max(0,path.length-1)
 Array.from(el('choices').children).forEach((b,j)=>b.setAttribute('aria-pressed',j===i))
 el('band').querySelector('b')?.remove()
 if(selected){
  const pin=document.createElement('b')
  pin.style.left=((selected.angle-s.angles[0])*100/(s.angles[1]-s.angles[0]))+'%';el('band').append(pin)
 }
 setTick(0)
}
function refresh(){
 hover=null
 for(let k of ['field','base','far'])el(k).setAttribute('aria-pressed',active===k)
 for(const [k,name,unit] of vars){
  el(k).value=s[k];el(k+'Val').textContent=s[k]+' '+unit
 }
 s.wind.forEach((pair,i)=>{el('wind'+i).value=pair[1];el('wind'+i+'Val').textContent=pair[1].toFixed(1)})
 el('barrier').checked=!!s.blocks.length
 const {roots,feasible}=solve(s)
 const pass=roots.filter(q=>q.clear),blocked=roots.length-pass.length
 solutions=[...roots]
 if(!pass.length&&feasible.length)solutions.push(feasible.reduce((a,b)=>Math.abs(a.err)<Math.abs(b.err)?a:b))
 const ok=pass.length||feasible.length
 el('status').textContent=pass.length?'中心可达 · '+pass.length+' 解':feasible.length?'仅窗口可达':'不可达'
 el('status').style.color=ok?'var(--green)':'var(--orange)'
 el('reason').textContent=blocked?'有 '+blocked+' 条中心轨迹与障碍相交。'+(ok?'可选通行轨迹，或回放撞击。':'角带采样未找到穿窗解。'):
  pass[0]?.tangent?'相切重根。中心恰在当前射程包络上。':pass.length?'中心命中，角带显示落入高度窗口的可行采样角。':ok?'中心超出射程，仍有角度可从窗口内通过。':'当前角域内无中心解，角带采样也未命中。试着增大初速或缩短距离。'
 el('choices').replaceChildren()
 solutions.forEach((q,i)=>{
  const b=document.createElement('button')
  b.id='arc'+i;b.className=q.clear?'':'hit'
  b.innerHTML=(i>=roots.length?'窗内':q.tangent?'相切':roots.length===1?'域内单解':i?'高弧':'低弧')+'<strong>'+fmt(q.angle)+'°</strong>'+(q.clear?fmt(q.time)+' s':'受阻 · '+fmt(q.stop)+' s')
  b.onclick=()=>select(i);el('choices').append(b)
 })
 const bands=[]
 for(let q of feasible){
  if(!bands.length||q.angle-bands.at(-1)[1]>.101)bands.push([q.angle,q.angle])
  else bands.at(-1)[1]=q.angle
 }
 el('band').replaceChildren()
 for(const [a,b] of bands){
  const mark=document.createElement('span')
  mark.style.left=(a-5)/.75+'%';mark.style.width=(b-a)/.75+'%';el('band').append(mark)
 }
 el('zone').textContent=bands.map(([a,b])=>a.toFixed(1)+'–'+b.toFixed(1)+'°').join('　')||'无可行采样角'
 select(Math.max(0,solutions.findIndex(q=>q.clear)))
}
function preset(k){
 active=k;s=structuredClone(input[k==='far'?'base':k]);if(k==='far')s.d=11
 refresh()
}
function init(data){
 input=data
 for(const [k,name,unit,min,max,step] of vars){
  let label=document.createElement('label')
  label.innerHTML='<div class="row">'+name+'<output id="'+k+'Val"></output></div><input type="range" id="'+k+'" min="'+min+'" max="'+max+'" step="'+step+'" aria-label="'+name+'">'
  el('knobs').append(label)
  el(k).oninput=e=>{active='';s[k]=+e.target.value;refresh()}
 }
 input.field.wind.forEach(([x],i)=>{
  let label=document.createElement('label'),id='wind'+i
  label.innerHTML=(i?input.field.wind[i-1][0]:0)+'–'+x+' m<output id="'+id+'Val"></output><input type="range" min="-2" max="2" step="0.1" aria-label="第'+(i+1)+'段风速" id="'+id+'">'
  el('winds').append(label)
  el(id).oninput=e=>{active='';s.wind[i][1]=+e.target.value;refresh()}
 })
 for(let k of ['field','base','far','reset'])el(k).onclick=()=>preset(k==='reset'?'field':k)
 el('barrier').onchange=e=>{active='';s.blocks=e.target.checked?structuredClone(input.field.blocks):[];refresh()}
 el('play').onclick=()=>{
  if(frame){setTick(tick);return}
  if(tick>=path.length-1)tick=0
  startTick=tick;stamp=performance.now();frame=requestAnimationFrame(play)
 }
 el('step').onclick=()=>setTick(Math.min(path.length-1,tick+1))
 el('rewind').onclick=()=>setTick(0)
 el('seek').oninput=e=>setTick(+e.target.value)
 cv.onpointerdown=cv.onpointermove=e=>{hover=e.offsetX;draw()}
 cv.onpointerleave=e=>{if(e.pointerType!=='touch'){hover=null;draw()}}
 cv.onpointercancel=()=>{hover=null;draw()}
 document.addEventListener('pointerdown',e=>{if(e.target!==cv&&hover!==null){hover=null;draw()}})
 preset('field');new ResizeObserver(draw).observe(cv)
}
fetch('inputs/range.json').then(r=>r.json()).then(init)