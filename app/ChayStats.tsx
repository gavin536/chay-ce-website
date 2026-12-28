"use client"
import { useEffect } from "react"

export default function ChayStats(){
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
