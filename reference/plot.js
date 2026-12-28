function paint(cv,s,list,f,p,hover){
 const c=cv.getContext('2d'),w=cv.clientWidth,h=cv.clientHeight,d=Math.min(2,devicePixelRatio)
 cv.width=w*d;cv.height=h*d;c.scale(d,d)
 const L=w<500?36:48,R=w-55,B=h-62,T=58
 const xmax=Math.max(10,s.d+.65)
 const ymax=Math.max(5,Math.ceil(Math.max(0,...list.map(q=>q.vy**2/(2*s.g)))+.5))
 const X=x=>L+(R-L)*x/xmax,Y=y=>B-(B-T)*y/ymax
 const green='#a9ef9c',ice='#99d9ff',orange='#ffac77',text='#94b0be'
 function line(x,y,a,b,col,l=1,dash=[]){
  c.beginPath();c.moveTo(x,y);c.lineTo(a,b);c.lineWidth=l;c.strokeStyle=col;c.setLineDash(dash);c.stroke();c.setLineDash([])
 }
 function box(x,y,a,b,col){c.fillStyle=col;c.fillRect(x,y,a,b)}
 function dot(x,y,r,col){c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill()}
 function label(t,x,y,col=text,align='center',size=12){
  c.textAlign=align;c.fillStyle=col;c.font=size+'px Consolas,"Microsoft YaHei",sans-serif';if(col!==text){c.lineWidth=3;c.strokeStyle='#112330';c.strokeText(t,x,y)}
  c.fillText(t,x,y)
 }
 for(let i=0;i<=Math.min(12,xmax);i++){
  line(X(i),T,X(i),B,'#273b48')
  if(w>490||i%2===0)label(i,X(i),B+49)
 }
 for(let i=0;i<=ymax;i++){
  line(L,Y(i),R,Y(i),'#273b48');label(i,L-19,Y(i)+4,text,'right')
 }
 label('y / m',12,39,text,'left',11);label('x / m',w-6,B+49,text,'right',11)
 line(L,B,R,B,'#698898')
 let from=0
 for(const [end,wind] of s.wind){
  let x=X(from),u=X(Math.min(xmax,end)),middle=(x+u)/2
  box(x,9,u-x-1,33,wind>=0?'#193745':'#29323a')
  if(wind)box(x,T,u-x,B-T,wind>0?'#318aaf0c':'#ffbe6e0a')
  label((wind<0?'← ':wind>0?'→ ':'')+Math.abs(wind).toFixed(1)+(w>500?' m/s':''),middle,30,wind<0?orange:ice)
  if(end<xmax)line(u,42,u,B,'#598294',1,[3,5])
  from=end
 }
 for(let j=0;j<4;j++){
  c.beginPath()
  for(let i=0;i<=w;i+=2)c.lineTo(i,B+21+j*4+Math.sin(i/13+j)*1.7)
  c.strokeStyle='#305265';c.lineWidth=1;c.stroke()
 }
 for(const [a,b,bot,top] of s.blocks){
  let x=X(a),r=X(b),y=Y(top),z=Math.min(h-24,Y(bot))
  box(x+6,y+6,r-x,z-y,'#08131b99');box(x,y,r-x,z-y,'#394e59')
  c.save();c.beginPath();c.rect(x,y,r-x,z-y);c.clip()
  for(let i=y;i<z+r-x;i+=8)line(x,i,r,i-r+x,'#788993',2)
  c.restore();line(x,y,r,y,orange,2)
  label(top.toFixed(2)+' m',(x+r)/2,y-10,orange)
 }
 let tx=X(s.d),ty=Y(s.h)
 line(tx,T,tx,B+13,'#abbfce',1,[4,4])
 box(tx-6,Y(s.h+s.half),12,Y(s.h-s.half)-Y(s.h+s.half),'#b3ffe844')
 for(let sign of [-1,1])line(tx-10,Y(s.h+sign*s.half),tx+10,Y(s.h+sign*s.half),green,2)
 label('目标 '+s.d+' m',tx,T+15,green)
 for(let q of list){
  let color=q.clear?(q===f?green:ice):orange
  c.beginPath()
  for(let i=0;i<=220;i++){
   let t=q.time*i/220,a=q.point(t);c.lineTo(X(a.x),Y(a.y))
  }
  c.lineWidth=q===f?2.7:1.7;c.strokeStyle=color;c.setLineDash(q.clear?[]:[6,5]);c.stroke();c.setLineDash([])
  if(!q.clear){
   let hit=q.point(q.stop),x=X(hit.x),y=Y(hit.y)
   dot(x,y,8,'#502b20');line(x-4,y-4,x+4,y+4,orange,2);line(x-4,y+4,x+4,y-4,orange,2)
  }
  let a=q.point(q.time*.28)
  if(list.length<=2||q===f)label(q.angle.toFixed(3)+'°',X(a.x),Y(a.y)-11,color,'center',w<500?11:14)
 }
 dot(tx,ty,5,green);dot(tx,ty,2,'#142532')
 box(L-15,B+3,30,11,'#7995a3');box(L-10,B+14,5,12,'#7995a3')
 if(p){
  let x=X(p.x),y=Y(p.y)
  dot(x,y,14,'#ff99543d');c.save();c.translate(x,y);c.rotate(-.33)
  box(-9,-6,18,12,'#ff934c');box(-6,-6,3,12,'#ffdda7');box(3,-6,3,12,'#ffdda7');c.restore()
 }
 const tip=document.getElementById('tip');tip.hidden=true
 if(hover&&f){
  const xx=Math.max(0,Math.min(s.d,(hover-L)*xmax/(R-L)))
  const t=f.timeAt(xx),yy=f.y(t),x=X(xx),y=Y(yy)
  line(x,T,x,B,'#d7eef9',1,[3,4]);dot(x,y,5,'white')
  const gaps=s.blocks.filter(([l,r])=>l<=xx&&xx<=r).map(([l,r,b,a])=>Math.max(yy-a,b-yy))
  tip.textContent=(t>f.stop+1e-6?'碰撞后延长线\n':'')+'t '+t.toFixed(3)+' s   y '+yy.toFixed(2)+' m\n局部净空 '+(gaps.length?Math.min(...gaps).toFixed(3)+' m':'无障碍')
  tip.hidden=false;tip.style.left=Math.min(w-tip.offsetWidth-6,Math.max(4,x+12))+'px'
  tip.style.top=Math.max(4,y-68)+'px'
 }
 return {X,Y}
}