const ids=[1681425,1469443,1553895,1710266,1587639,1469481,1799983,1785660,1785684,1681411,1785674]
async function json(url,options={}){
 const r=await fetch(url,{...options,signal:AbortSignal.timeout(8500)})
 if(!r.ok)throw Error('Data unavailable')
 return r.json()
}
async function installers(){
 let total=0
 for(let page=1;page<=50;page++){
  const releases=await json('https://api.github.com/repos/gavin536/chayfire-releases/releases?per_page=100&page='+page,{headers:{'User-Agent':'Chay-CE-Site','Accept':'application/vnd.github+json'}})
  if(!Array.isArray(releases)||(!releases.length&&page===1))throw Error()
  for(const r of releases)if(!r.draft)for(const a of r.assets){
   if(/^(Chay_AI-Setup|EmberSetup)\.exe$/i.test(a.name)){if(!Number.isSafeInteger(a.download_count))throw Error();total+=a.download_count}
  }
  if(releases.length<100)return total
 }
 throw Error()
}
async function addons(env){
 const counts={}
 if(env.CURSEFORGE_KEY){
  try{
   const r=await json('https://api.curseforge.com/v1/mods',{method:'POST',headers:{'x-api-key':env.CURSEFORGE_KEY,'Content-Type':'application/json'},body:JSON.stringify({modIds:ids})})
   for(const a of r.data)if(ids.includes(a.id)&&Number.isSafeInteger(a.downloadCount))counts[a.id]=a.downloadCount
  }catch{}
 }
 const missing=ids.filter(id=>counts[id]===undefined)
 await Promise.allSettled(missing.map(async id=>{
  const r=await json('https://api.cfwidget.com/'+id)
  const n=r.downloads?.total
  if(Number(r.id)===id&&Number.isSafeInteger(n)&&n>=0)counts[id]=n
 }))
 return counts
}
async function visits(db,write){
 if(!db)return {}
 await db.prepare("CREATE TABLE IF NOT EXISTS ce_daily(day TEXT PRIMARY KEY,hits INTEGER NOT NULL)").run()
 if(write)await db.prepare("INSERT INTO ce_daily(day,hits) VALUES(date('now'),1) ON CONFLICT(day) DO UPDATE SET hits=hits+1").run()
 return await db.prepare("SELECT COALESCE(SUM(hits),0) AS visits,(SELECT min(day) FROM ce_daily) AS firstDay,date('now') AS today FROM ce_daily WHERE day BETWEEN date('now','-29 days') AND date('now')").first()
}
const reply=(o,status=200)=>Response.json(o,{status,headers:{'Cache-Control':'no-store'}})
export async function onRequestPost({request,env}){
 const url=new URL(request.url)
 if(request.headers.get('Origin')!==url.origin||request.headers.get('X-Chay-Visit')!=='1'||!['chay-ce.com','www.chay-ce.com'].includes(url.hostname))return reply({},403)
 if(!env.CHAY_STATS)return reply({},503)
 return reply(await visits(env.CHAY_STATS,true))
}
export async function onRequestGet({request,env,waitUntil}){
 const db=env.CHAY_STATS
 const cache=caches.default,key=new URL('/api/chay-stats?cache=downloads-v4',request.url).href
 const saved=await cache.match(key)
 const traffic=visits(env.CHAY_STATS,false).catch(()=>({}))
 let downloads
 if(saved)downloads=await saved.json()
 else{
  const [counts,bot]=await Promise.all([addons(env),installers().catch(()=>null)])
  downloads={counts,bot,asOf:Date.now()}
  waitUntil(cache.put(key,Response.json(downloads,{headers:{'Cache-Control':'public,max-age='+(bot===null?90:1800)+''}})))
 }
 if(db){
  try{
   await db.prepare("CREATE TABLE IF NOT EXISTS ce_bot_cache(id INTEGER PRIMARY KEY,n INTEGER,stamp INTEGER)").run()
   if(Number.isSafeInteger(downloads.bot)){
    await db.prepare("INSERT INTO ce_bot_cache VALUES(1,?,?) ON CONFLICT(id) DO UPDATE SET n=excluded.n,stamp=excluded.stamp WHERE excluded.stamp>stamp").bind(downloads.bot,downloads.asOf).run()
   }else{
    const prior=await db.prepare("SELECT n,stamp FROM ce_bot_cache WHERE id=1").first()
    if(prior)downloads={...downloads,bot:prior.n,botSaved:prior.stamp}
   }
  }catch{}
 }
 return reply({...downloads,...await traffic})
}
