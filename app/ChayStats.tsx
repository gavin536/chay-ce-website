"use client"
import { useEffect } from "react"

export default function ChayStats(){
 useEffect(()=>{
  const canvas=document.createElement('canvas')
  const c=canvas.getContext('2d')
  if(!c)return
  canvas.id='ce-auto-sparks'
  canvas.setAttribute('aria-hidden','true')
  canvas.style.cssText='position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:2147483645;mix-blend-mode:screen;display:block'
  let id=0,last=-100,w=0,h=0
  const resize=()=>{
   w=innerWidth;h=innerHeight
   canvas.width=Math.min(w,1600);canvas.height=Math.round(h*canvas.width/Math.max(w,1))
   c.setTransform(canvas.width/Math.max(1,w),0,0,canvas.height/Math.max(1,h),0,0)
  }
  const sparks=Array.from({length:1080},(_,i)=>({
   x:Math.random(),offset:Math.random(),speed:55+Math.random()*95,
   phase:Math.random()*6.28,life:2.1+Math.random()*3.6,
   radius:.52+Math.random()*.67,group:i%360>=192
  }))
  const draw=(ms:number)=>{
   id=requestAnimationFrame(draw)
   if(ms-last<30)return
   last=ms
   const t=ms/1000
   c.clearRect(0,0,w,h)
   const wind=Math.sin(t*.65)*18
   const sparkEdgeWidth=w*.20
   for(let i=0;i<sparks.length;i++){
    if(i===360){
     c.save()
     c.beginPath()
     c.rect(0,0,sparkEdgeWidth,h)
     c.rect(w-sparkEdgeWidth,0,sparkEdgeWidth,h)
     c.clip()
    }
    const p=sparks[i]
    if(w<680&&i%2)continue
    const cycle=p.group?t/9+.28-p.offset*.12:t/(p.life+2)+p.offset
    const n=Math.floor(cycle)
    const u=(cycle-n)*(p.group?9/p.life:(p.life+2)/p.life)
    if(u>=1)continue
    const age=u*p.life,angle=p.phase+n*3.7
    const base=p.group?w*(.5+.28*Math.sin(n*4.7))+(p.x-.5)*w*.19:((p.x+n*.38197)%1)*w
    const x=base+wind+age*25*Math.sin(angle)+22*Math.sin(age*1.8+angle)
    if(i>=360&&x>sparkEdgeWidth+16&&x<w-sparkEdgeWidth-16)continue
    const y=(p.group?h+10:h*(.32+.8*((p.offset+n*.61)%1)))-age*p.speed
    const vx=wind*.25+25*Math.sin(angle)+40*Math.cos(age*1.8+angle)
    const len=(i%4===0?.104:.038)*(.8+.4*Math.sin(t*4+angle))
    c.globalAlpha=Math.sin(Math.PI*u)*(.65+.25*Math.sin(t*6+angle))
    const tail=c.createLinearGradient(x,y,x-vx*len,y+p.speed*len)
    tail.addColorStop(0,'#ffbb78');tail.addColorStop(.4,'#ff5821');tail.addColorStop(1,'#df240000')
    c.strokeStyle=tail;c.lineWidth=p.radius*1.5;c.lineCap='round'
    c.shadowColor='#ff4700';c.shadowBlur=3
    c.beginPath();c.moveTo(x,y);c.lineTo(x-vx*len,y+p.speed*len);c.stroke()
   }
   c.restore();c.globalAlpha=1;c.shadowBlur=0
  }
  document.body.appendChild(canvas)
  resize()
  window.addEventListener('resize',resize)
  draw(performance.now())
  return ()=>{cancelAnimationFrame(id);canvas.remove();window.removeEventListener('resize',resize)}
 },[])

 useEffect(()=>{
  if(!['chay-ce.com','www.chay-ce.com'].includes(location.hostname)||navigator.webdriver)return
  const key='chay-last-visit-v1'
  let last=0,busy=false
  function touch(){
   if(document.visibilityState!=='visible'||busy)return
   const now=Date.now()
   try{last=Math.max(last,Number(localStorage.getItem(key))||0)}catch{}
   if(now-last<1800000){
    if(now-last>30000){last=now;try{localStorage.setItem(key,String(last))}catch{}}
    return
   }
   busy=true
   fetch('/api/chay-stats',{method:'POST',headers:{'X-Chay-Visit':'1'},keepalive:true}).then(async r=>{
    if(!r.ok)return
    last=now
    try{localStorage.setItem(key,String(last))}catch{}
    const data=await r.json()
    document.querySelector<HTMLIFrameElement>('#chay-stats-frame')?.contentWindow?.postMessage({type:'chay-visits',...data},location.origin)
   }).catch(()=>{}).finally(()=>{busy=false})
  }
  touch()
  const timer=setInterval(touch,60000)
  document.addEventListener('visibilitychange',touch)
  return ()=>{clearInterval(timer);document.removeEventListener('visibilitychange',touch)}
 },[])
 useEffect(()=>{
  const frame=document.querySelector<HTMLIFrameElement>('#chay-stats-frame')
  if(!frame)return
  const fit=()=>{const h=frame.contentDocument?.querySelector('main')?.getBoundingClientRect().height;if(h)frame.style.height=Math.ceil(h+4)+'px'}
  const watch=new ResizeObserver(fit)
  function ready(){const m=frame?.contentDocument?.querySelector('main');if(m)watch.observe(m);fit()}
  ready();frame.addEventListener('load',ready)
  return ()=>{watch.disconnect();frame.removeEventListener('load',ready)}
 },[])
 return <><style>{`html:has(.site-shell),body:has(.site-shell){background:#030001!important}
body:has(.site-shell)::before{content:""!important;display:block!important;position:fixed!important;inset:0!important;width:100%!important;height:100%!important;background:linear-gradient(rgba(0,0,0,.48),rgba(0,0,0,.48)),url("/images/new-dragon.webp") center top/cover no-repeat!important;pointer-events:none!important;z-index:0!important;opacity:1!important;filter:none!important;transform:none!important}
body:has(.site-shell)::after{display:none!important}
main.site-shell{position:relative;z-index:1;background:transparent!important;text-shadow:0 1px 3px #000,0 2px 6px #000}
main.site-shell :is(section,article,aside,footer,form,.feature-panel,.character-profile-shell,.character-dashboard,.character-identity-panel,.character-stats-grid,.profile-stat,.recent-key-panel,.recent-key-content,.recent-activity-panel,.activity-row,.activity-list,.download-grid,.download-card,.card-image-wrap,.card-description,.card-label,.ca-wrap,.ca-gallery,.video-frame,.feedback-form,.site-footer,.character-tags span,details,summary,#chay-stats-frame),main.site-shell::before,main.site-shell::after,main.site-shell :is(section,article,aside,form,footer,.download-card,.profile-stat,.activity-row,.character-identity-panel,.recent-key-panel,.recent-activity-panel,.card-image-wrap,.ca-wrap,.feature-panel)::before,main.site-shell :is(section,article,aside,form,footer,.download-card,.profile-stat,.activity-row,.character-identity-panel,.recent-key-panel,.recent-activity-panel,.card-image-wrap,.ca-wrap,.feature-panel)::after{background:transparent!important;backdrop-filter:none!important;-webkit-backdrop-filter:none!important;box-shadow:none!important}
main.site-shell .scanline{display:none!important}
main.site-shell :is(p,h2,h3,small,label,strong,li){text-shadow:0 1px 3px #000,0 0 6px #000,0 2px 8px #000!important}
.site-header a[aria-label="CHAY_CE home" i]:has(img),.site-header a[href="#home"]:has(img[alt="CHAY_CE" i]){visibility:hidden!important}`}</style><iframe id="chay-stats-frame" title="Chay_CE downloads and website visits" src="/chay-stats.html?v=sparks3" style={{display:'block',width:'90%',maxWidth:1100,height:745,margin:'36px auto',border:0,position:'relative'}} /></>
}
