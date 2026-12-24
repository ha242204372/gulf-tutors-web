import {useEffect,useRef} from 'react'
export function Orbit(){
 const ref=useRef<HTMLCanvasElement>(null)
 useEffect(()=>{
  const el=ref.current!,ctx=el.getContext('2d')!
  const reduce=matchMedia('(prefers-reduced-motion: reduce)')
  let frame=0,angle=0,last=0,target=0
  function render(now:number){
   if(!reduce.matches)frame=requestAnimationFrame(render)
   if(now-last<33&&last)return
   if(el.getBoundingClientRect().bottom<0)return
   last=now;angle+=.004
   ctx.clearRect(0,0,800,600)
   const light=ctx.createRadialGradient(320,180,4,400,300,220)
   light.addColorStop(0,'#1b4754');light.addColorStop(1,'#090d16')
   ctx.fillStyle=light;ctx.beginPath();ctx.arc(400,300,220,0,7);ctx.fill()
   for(let i=0;i<3200;i++){
    const y=1-i/1600,r=Math.sqrt(1-y*y),a=i*2.39996,x=r*Math.cos(a),z=r*Math.sin(a)
    if(Math.cos(7*x+y*4)+Math.sin(10*y+3*z)+Math.cos(14*z-3*x)<-.4)continue
    const front=r*Math.sin(a+angle+target)
    if(front<=0)continue
    ctx.fillStyle='rgba(162,226,219,'+front*.85+')'
    ctx.beginPath();ctx.arc(400+220*r*Math.cos(a+angle+target),300+220*y,1.9,0,7);ctx.fill()
   }
   for(let i=0;i<3;i++){
    const a=angle*3+i*2
    ctx.save();ctx.translate(400,300);ctx.rotate(i*.85-1)
    ctx.strokeStyle='#ffbe5899';ctx.lineWidth=1.6;ctx.beginPath();ctx.ellipse(0,0,305,118,0,0,7);ctx.stroke()
    ctx.fillStyle='#ffb337';ctx.shadowColor='#ffad33';ctx.shadowBlur=18;ctx.beginPath();ctx.arc(305*Math.cos(a),118*Math.sin(a),8,0,7);ctx.fill();ctx.restore()
   }
  }
  el.onpointermove=e=>target=e.offsetX/el.clientWidth-.5
  render(0);return()=>cancelAnimationFrame(frame)
 },[])
 return <canvas aria-hidden ref={ref} width="800" height="600" className="hidden lg:block absolute end-0 top-3 w-[36%]"/>
}
