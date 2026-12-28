"use client"
import { useEffect } from "react"

export default function ChayStats(){
 useEffect(()=>{
  const style=document.createElement('style')
  style.textContent=[
   '[data-chay-glass]{text-shadow:0 1px 3px #000,0 0 5px #000,0 2px 8px #000}',
   '[data-chay-glass="section"]{background-color:rgba(5,2,4,.04)!important}',
   '[data-chay-glass="panel"]{background-color:rgba(7,3,5,.22)!important}',
   '[data-chay-glass="inner"]{background-color:rgba(4,2,4,.09)!important}',
   '[data-chay-glass][data-chay-gradient]{background-image:linear-gradient(125deg,rgba(116,11,19,.04),transparent 62%)!important}',
   '@media(prefers-contrast:more){[data-chay-glass]{background-color:rgba(4,2,4,.88)!important}}'
  ].join(' ')
  document.head.appendChild(style)
  const changed=new Set<HTMLElement>()
  function applyGlass(){
   for(const box of Array.from(document.querySelectorAll<HTMLElement>('section,article,aside,div,li,details,form,footer,dl,fieldset,figure,a'))){
    if(changed.has(box)||box.closest('nav,[role="navigation"],button,dialog,[role="dialog"],[role="button"],[class*="button"],[class*="modal"],[class*="overlay"],[class*="lightbox"]'))continue
    const art=box.matches('figure,div')&&box.children.length===1&&box.firstElementChild?.matches('img,picture')
    if((!art&&!box.textContent?.trim())||box.querySelector('#chay-stats-frame'))continue
    const css=getComputedStyle(box)
    if(css.backgroundClip==='text'||['fixed','sticky'].includes(css.position)||css.backgroundImage.includes('url('))continue
    const card=box.matches('article,aside,details,form,fieldset,figure')||/(card|panel|dossier|profile|metric|tile|activity|score|rank|raid|rio-|recent|widget|stat|feature|item|row|box|download|support|feedback|addon|clip|community|contact)/i.test(box.className)
    const border=parseFloat(css.borderTopWidth)>0||parseFloat(css.borderLeftWidth)>0||parseFloat(css.borderRadius)>0
    const section=box.matches('section,footer')
    if(!art&&!section&&!card&&!border)continue
    if(box.matches('a')&&!box.querySelector('h2,h3,h4,p,div'))continue
    const color=css.backgroundColor.match(/[\d.]+/g)?.map(Number)
    const gradient=css.backgroundImage.includes('gradient(')
    if(!art&&!gradient&&(!color||(color[3]??1)<.35||Math.max(...color.slice(0,3))>105))continue
    if(gradient&&/button|badge|progress|accent|bar-fill/i.test(box.className))continue
    if(box.matches('div')&&box.querySelector('section'))continue
    if(box.offsetWidth&&box.offsetWidth<92)continue
    const inner=box.parentElement?.closest('[data-chay-glass="panel"],[data-chay-glass="inner"]')
    box.dataset.chayGlass=art?'inner':section?'section':inner?'inner':'panel'
    if(gradient)box.dataset.chayGradient='yes'
    changed.add(box)
   }
  }
  applyGlass()
  let frame=0
  const schedule=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(applyGlass)}
  const observer=new MutationObserver(schedule)
  observer.observe(document.body,{childList:true,subtree:true})
  window.addEventListener('resize',schedule)
  return ()=>{
   observer.disconnect();cancelAnimationFrame(frame);window.removeEventListener('resize',schedule)
   changed.forEach(box=>{delete box.dataset.chayGlass;delete box.dataset.chayGradient})
   style.remove()
  }
 },[])



 useEffect(()=>{
  const bg=document.createElement('div')
  bg.setAttribute('aria-hidden','true')
  bg.id='chay-dragon-stage'
  let url='',best=0,size='cover',pos='center center'
  const candidates=document.querySelectorAll<HTMLElement>('html,body,main,section,div,img')
  candidates.forEach(el=>{
   if(el.closest('nav,article,dialog,button,video,figure'))return
   const rect=el.getBoundingClientRect()
   if(rect.width<innerWidth*.48&&rect.height<innerHeight*.5)return
   for(const pseudo of [null,'::before','::after']){
    const cs=getComputedStyle(el,pseudo)
    if(pseudo&&cs.content==='none')continue
    const img=!pseudo&&el instanceof HTMLImageElement
    const src=img?(el.currentSrc||el.src):cs.backgroundImage.match(/url\(["']?([^"')]+)["']?\)/)?.[1]
    if(!src)continue
    const fixed=cs.position==='fixed'||cs.backgroundAttachment.includes('fixed')
    const named=/dragon|chay|backdrop|background|wallpaper/i.test(src+' '+el.className)
    const score=(fixed?12:0)+(named?6:0)+(el.matches('html,body,main')?7:0)+(rect.width>=innerWidth*.85?3:0)
    if(score<=best||score<6)continue
    best=score;url=src
    size=img?(cs.objectFit==='contain'?'contain':'cover'):cs.backgroundSize.split(',').pop()?.trim()||'cover'
    if(size==='auto')size='cover'
    pos=img?cs.objectPosition:cs.backgroundPosition.split(',').pop()?.trim()||'center'
   }
  })
  const layout=document.createElement('style')
  layout.textContent='[data-chay-glass]{backdrop-filter:none!important;-webkit-backdrop-filter:none!important;box-shadow:none!important} [data-chay-glass="panel"]{background-color:rgba(8,2,4,.14)!important} [data-chay-glass="inner"]{background-color:rgba(4,1,2,.05)!important} [data-chay-glass="section"]{background:transparent!important} [data-chay-glass]::before,[data-chay-glass]::after{backdrop-filter:none!important} @media(prefers-contrast:more){[data-chay-glass]{background-color:#090506eb!important}}'
  document.head.appendChild(layout)
  if(url){
   bg.style.cssText='position:fixed;inset:0;pointer-events:none;z-index:0;background-repeat:no-repeat;opacity:.38'
   bg.style.backgroundImage='url('+JSON.stringify(url)+')'
   bg.style.backgroundPosition=pos
   bg.style.backgroundSize=size
   const main=document.querySelector('main')
   if(main){
    bg.style.zIndex='-1'
    const scope='main[data-ce-stage]'
    layout.textContent+=scope+'{isolation:isolate!important;background:#030001!important}' +scope+'::before,'+scope+'::after,'+scope+' section::after,'+scope+' section::before{background-color:transparent!important;background-image:none!important;backdrop-filter:none!important}'+scope+' section{background-color:transparent!important;background-image:none!important;backdrop-filter:none!important}'
    const image=new Image()
    image.onload=()=>{if(layout.isConnected){main.dataset.ceStage='yes';main.prepend(bg)}}
    image.src=url
   }
  }
  return ()=>{bg.remove();layout.remove();document.querySelector('main')?.removeAttribute('data-ce-stage')}
 },[])
 useEffect(()=>{
  const canvas=document.createElement('canvas')
  const c=canvas.getContext('2d')
  if(!c)return
  canvas.id='ce-living-fire'
  canvas.setAttribute('aria-hidden','true')
  canvas.style.cssText='position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:9999;mix-blend-mode:screen;display:block'
  const motion=matchMedia('(prefers-reduced-motion: reduce)')
  let id=0,last=-100,w=0,h=0
  const resize=()=>{
   w=innerWidth;h=innerHeight
   canvas.width=Math.min(w,1600);canvas.height=Math.round(h*canvas.width/Math.max(w,1))
   c.setTransform(canvas.width/Math.max(1,w),0,0,canvas.height/Math.max(1,h),0,0)
  }
  const sparks=Array.from({length:145},()=>({x:Math.random(),y:Math.random(),speed:32+Math.random()*58,size:.7+Math.random()*1.4,phase:Math.random()*6.28}))
  const draw=(ms:number)=>{
   id=requestAnimationFrame(draw)
   if(ms-last<32)return
   last=ms
   const time=ms/1000
   c.clearRect(0,0,w,h)
   for(let i=0;i<14;i++){
    const side=i%2===0?1:-1
    const f=time*(.8+i*.036)+i*4.3
    const x=(side===1?0:w)+side*w*(.015+.021*(i%7)+.025*Math.sin(f))
    const y=h*(1.12-((time*.095+i*.381)%1.45))
    c.save()
    c.translate(x,y);c.rotate(.15*Math.sin(f))
    c.scale(Math.min(170,w*.1),h*.42)
    const glow=c.createRadialGradient(0,0,0,0,0,1)
    glow.addColorStop(0,'rgba(210,19,3,'+(.20+.08*Math.sin(f))+')')
    glow.addColorStop(1,'rgba(130,0,0,0)')
    c.fillStyle=glow;c.fillRect(-1,-1,2,2);c.restore()
   }
   for(let k=0;k<2;k++){
    c.save()
    if(k){c.translate(w,0);c.scale(-1,1)}
    const width=Math.min(115,w*.095)
    for(let j=0;j<3;j++){
     const g=c.createLinearGradient(0,0,width*1.45,0)
     g.addColorStop(0,'rgba(255,55,6,.32)')
     g.addColorStop(.5,'rgba(210,12,0,.15)')
     g.addColorStop(1,'rgba(190,0,0,0)')
     c.fillStyle=g;c.beginPath();c.moveTo(0,h)
     for(let y=h;y>=-6;y-=5){
      const f=time*(2+j*.42)+y*.021+k*6+j*3
      const x=width*(.64+.31*Math.sin(f)+.18*Math.sin(f*2.3)+.15*Math.sin(y*.053+time*3))*(1-j*.26)
      c.lineTo(x,y)
     }
     c.lineTo(0,0);c.closePath();c.fill()
    }
    c.restore()
   }
   for(let side=0;side<2;side++){
    c.save()
    c.translate(side?w:0,h);c.scale(side?-1:1,-1)
    const span=Math.min(w*.24,310)
    for(let j=0;j<27;j++){
     const seed=j*17.13+side*8.1
     const phase=(time*(.42+.13*Math.sin(seed))+j*.618+side*.31)%1
     const x=span*(j%9)/9
     const height=(.55+.45*Math.sin(seed+2))*(1-x/span*.8)*Math.min(h*.52,450)
     const width=span*(.072+.034*Math.cos(seed))
     const drift=Math.sin(phase*5+seed)*width
     c.save();c.translate(x,phase*height*.36-10)
     c.globalAlpha=Math.sin(phase*Math.PI)*.72
     const length=height*(.6+phase*.58)
     const g=c.createLinearGradient(0,0,0,length)
     g.addColorStop(0,'#ff260000');g.addColorStop(.18,'#ff5100');g.addColorStop(.54,'#ff1800bb');g.addColorStop(1,'#ae000000')
     c.fillStyle=g;c.beginPath();c.moveTo(-width,0)
     c.bezierCurveTo(-width*1.4,length*.32,drift+width,length*.46,drift*1.8,length)
     c.bezierCurveTo(drift+width*2,length*.52,width*.55,length*.35,width,0)
     c.closePath();c.fill();c.restore()
    }
    c.restore()
   }
   for(const p of sparks.slice(0,Math.min(145,Math.ceil(w*h/10000)+22))){
    const u=(p.y+time*p.speed/(h+70))%1
    const x=p.x*w+Math.sin(time*1.3+p.phase)*16+Math.cos(time*.55+p.phase)*21
    const y=h+35-u*(h+70)
    const power=(.64+.29*Math.sin(time*3+p.phase))*Math.min(1,8*u,8*(1-u))*(p.x>.22&&p.x<.78?.49:1)
    const r=p.size*1.35
    c.globalAlpha=power
    const halo=c.createRadialGradient(x,y,0,x,y,r*5)
    halo.addColorStop(0,'#ff3000aa');halo.addColorStop(1,'#ff180000')
    c.fillStyle=halo;c.fillRect(x-5*r,y-5*r,10*r,10*r)
    c.fillStyle='#ff6937';c.beginPath();c.ellipse(x,y,r*.65,r*1.65,.35*Math.sin(time+p.phase),0,Math.PI*2);c.fill()
   }
   c.globalAlpha=1
  }
  let override:boolean|null=null
  try{const value=localStorage.getItem('ce-fire-choice');if(value!==null)override=value==='on'}catch{}
  const enabled=()=>override??(!motion.matches)
  const toggle=document.createElement('button')
  toggle.type='button'
  toggle.style.cssText='position:fixed;bottom:16px;right:16px;z-index:10001;border:1px solid #ed433d;border-radius:22px;background:#140406ed;color:white;font:bold 13px Arial;padding:10px 16px;cursor:pointer;box-shadow:0 2px 14px #0009'
  document.body.appendChild(toggle)
  toggle.onclick=()=>{
   override=!enabled()
   try{localStorage.setItem('ce-fire-choice',override?'on':'off')}catch{}
   sync()
  }
  const report=()=>document.querySelector<HTMLIFrameElement>('#chay-stats-frame')?.contentWindow?.postMessage({fire:enabled()},location.origin)
  const receive=(e:MessageEvent)=>{
   if(e.origin!==location.origin||e.source!==document.querySelector<HTMLIFrameElement>('#chay-stats-frame')?.contentWindow)return
   if(e.data==='ce-toggle-fire'){
    override=!enabled()
    try{localStorage.setItem('ce-fire-choice',override?'on':'off')}catch{}
    sync()
   }else if(e.data==='ce-fire-state')report()
  }
  window.addEventListener('message',receive)
  const sync=()=>{
   toggle.textContent=enabled()?'Pause flames':'▶ Play flames'
   report()
   cancelAnimationFrame(id)
   if(document.hidden){canvas.remove();return}
   document.body.appendChild(canvas);resize();last=-100;if(enabled())id=requestAnimationFrame(draw);else if(override===null){draw(1500);cancelAnimationFrame(id)}else canvas.remove()
  }
  window.addEventListener('resize',sync)
  motion.addEventListener('change',sync)
  document.addEventListener('visibilitychange',sync)
  sync()
  return ()=>{toggle.remove();window.removeEventListener("message",receive);cancelAnimationFrame(id);canvas.remove();window.removeEventListener('resize',sync);motion.removeEventListener('change',sync);document.removeEventListener('visibilitychange',sync)}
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
 return <iframe id="chay-stats-frame" title="Chay_CE downloads and website visits" src="/chay-stats.html" style={{display:'block',width:'90%',maxWidth:1100,height:745,margin:'36px auto',border:0,position:'relative'}} />
}
