// Only optional providers use these gates. Each URL owns one attempt at a
// time. Related callers (the trip, phone and traffic) share its result.
const entries=new Map(),providers=new Map()
export function retryDelay(response){
 const raw=response.headers.get('Retry-After')
 const ms=/^\d+$/.test(raw)?Number(raw)*1000:Date.parse(raw)-Date.now()
 return Number.isFinite(ms)&&ms>0?ms:0
}
export async function readLimited(response,limit){
 if(Number(response.headers.get('Content-Length'))>limit||!response.body)throw Error('Invalid response size')
 const reader=response.body.getReader(),parts=[]
 let n=0
 for(;;){
   const {value,done}=await reader.read()
   if(done)break
   if((n+=value.byteLength)>limit)throw Error('Response too large')
   parts.push(value)
 }
 const out=new Uint8Array(n)
 let i=0
 for(const p of parts){out.set(p,i);i+=p.length}
 return out
}
export async function optional(url,decode,{limit=256*1024,timeout=7500,interval=15000,capacity=6,successDelay=interval,cache='no-store',key=url}={}){
 const origin=new URL(url).origin,now=performance.now()
 if(!providers.has(origin))providers.set(origin,{busy:0,until:0})
 const source=providers.get(origin)
 let state=entries.get(key)
 if(state?.work)return state.work
 if(now<source.until||now<state?.due||source.busy>=capacity||globalThis.document?.hidden)throw Error('Provider cooling down')
 if(!state){
   if(entries.size>=128){
     for(const [k,v] of entries)if(!v.work&&v.due<=now){entries.delete(k);break}
     if(entries.size>=128)throw Error('Too many outstanding requests')
   }
   state={misses:0};entries.set(key,state)
 }
 const controller=new AbortController()
 let timer
 async function request(){
   const response=await fetch(url,{credentials:'omit',signal:controller.signal,cache})
   if(controller.signal.aborted)throw Error('Late response')
   if(!response.ok){
     const pause=retryDelay(response)
     if(pause||response.status===429)source.until=Math.max(source.until,performance.now()+Math.max(pause,interval))
     throw Error('HTTP '+response.status)
   }
   if(cache==='no-store'&&Number(response.headers.get('Age'))>60)throw Error('Stale response')
   const bytes=await readLimited(response,limit)
   if(controller.signal.aborted)throw Error('Late response')
   return decode(bytes,state)
 }
 source.busy++
 // Race the entire body as well as headers, even with a broken fetch shim
 // that ignores abort. A timed-out response can never publish later.
 const deadline=new Promise((_,reject)=>{timer=setTimeout(()=>reject(Error('Timeout')),timeout)})
 state.work=Promise.race([request(),deadline])
 try{
   const value=await state.work
   state.misses=0
   state.due=performance.now()+successDelay
   return value
 }catch(e){
   controller.abort()
   state.misses=Math.min(5,state.misses+1)
   state.due=performance.now()+Math.min(240000,interval*2**state.misses)*(1+Math.random()*.15)
   throw e
 }finally{
   clearTimeout(timer);state.work=null;source.busy--
 }
}
export const feed=(url,parse,options)=>optional(url,(bytes,state)=>parse(JSON.parse(new TextDecoder().decode(bytes)),state),options)
