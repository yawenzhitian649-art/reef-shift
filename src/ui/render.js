const canvas=document.querySelector('canvas'),c=canvas.getContext('2d')
function box(x,y,w,h,r,color){
 c.fillStyle=color;c.beginPath();c.roundRect(x,y,w,h,r);c.fill()
}
function oval(x,y,w,h,color){
 c.fillStyle=color;c.beginPath();c.ellipse(x,y,w,h,0,0,Math.PI*2);c.fill()
}
function ray(x,y,size,t,face,beat){
 c.save();c.translate(x,y+Math.sin(t*3)*2);c.scale(size*face,size)
 const ink='#071832'
 c.lineWidth=4;c.strokeStyle=ink
 c.beginPath();c.moveTo(-11,6);c.quadraticCurveTo(-36,35,-53,15+beat);c.stroke()
 oval(-53,15+beat,5,5,'#66ffde')
 for(const s of [-1,1]){
  c.beginPath();c.moveTo(-18,0);c.lineTo(-30,s*(27+beat));c.quadraticCurveTo(4,s*23,17,0)
  c.fillStyle='#fb644d';c.fill();c.stroke()
 }
 oval(0,0,26,20,ink);oval(0,-1,23,17,'#ff9751')
 oval(5,1,19,13,'#ffe3a4');oval(7,0,17,11,ink)
 for(const s of [-1,1])oval(8,s*5,4,2,'#6ffff1')
 oval(-10,-10,6,2,'white');c.restore()
}
export function draw(t,p,m){
 const w=innerWidth,h=innerHeight,d=Math.min(devicePixelRatio,2)
 if(canvas.width!==Math.floor(w*d)||canvas.height!==Math.floor(h*d)){canvas.width=w*d;canvas.height=h*d}
 c.setTransform(d,0,0,d,0,0)
 const g=c.createRadialGradient(w*.74,h*.3,0,w*.74,h*.3,w)
 g.addColorStop(0,'#137d90');g.addColorStop(.55,'#082846');g.addColorStop(1,'#040d25')
 c.fillStyle=g;c.fillRect(0,0,w,h)
 for(let i=0;i<95;i++) oval((i*383.42)%w,h-((i*137+t*(i%9+4))%h),i%4+1,i%4+1,'#a5ffff40')
 if(!p){
  const u=Math.min(w,h*1.6)/1000
  for(let i=0;i<3;i++){
   c.strokeStyle='#97fff629';c.lineWidth=2;c.beginPath();c.arc(w*.73,h*.5,u*(142+i*74),0,7);c.stroke()
  }
  for(let i=0;i<16;i++){
   const a=i*2.4+t*.09
   ray(w*.73+Math.cos(a)*u*(183+i*10),h*.5+Math.sin(a)*u*(183+i*10),u*.34,t,Math.sign(-Math.sin(a)),3)
  }
  c.save();c.translate(w*.74,h*.5+12*Math.sin(t));c.rotate(-.28)
  ray(0,0,4.1*u,t,1,4*Math.sin(t*2));c.restore()
  return
 }
 const z=Math.max(.55,Math.min(w/920,h/560))
 c.translate(w/2,h/2);c.scale(z,z);c.translate(-p.x,-p.y)
 box(-24,-24,m.w+48,m.h+48,32,'#061329')
 box(-12,-12,m.w+24,m.h+24,22,'#60dccd')
 for(let x=0;x<m.w;x+=80)for(let y=0;y<m.h;y+=80){
  box(x,y,80,80,0,'#112e46');box(x+1,y+1,78,78,6,'#21475b');oval(x+8,y+8,2,2,'#487084')
 }
 c.strokeStyle='#76e6d455';c.lineWidth=4
 for(const r of [134,145]){c.beginPath();c.arc(720,480,r,0,7);c.stroke()}
 c.textAlign='center';c.fillStyle='#76e6d488';c.font='bold 23px monospace';c.fillText('BAY  /  07',720,405)
 for(const [x,y,a,b] of m.walls){
  box(x,y,a,b,13,'#07172c');box(x+4,y+4,a-8,b-22,10,'#487b90')
  box(x+11,y+11,a-22,b-37,8,'#123046')
  for(let i=20;i<a-22;i+=15)box(x+i,y+18,7,b-51,3,'#285269')
  box(x+20,y+b-13,40,5,2,'#ffae58')
 }
 if(p.wave){
  const age=t-p.wave.time
  if(age<1){c.strokeStyle='rgba(100,255,215,'+(1-age)+')';c.beginPath();c.arc(p.wave.x,p.wave.y,age*p.wave.range,0,7);c.stroke()}
 }
 oval(p.x,p.y+12,28,16,'#00173180')
 ray(p.x,p.y,1,t,p.face,4*Math.sin(p.steps/14))
 c.font='bold 15px sans-serif';c.fillStyle='white';c.fillText(p.name,p.x,p.y-38)
}
