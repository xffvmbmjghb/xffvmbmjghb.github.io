import {icon} from './icons.js'

// The game never proxies an address or reads the contents of another origin.
const sponsor='https://arozma.com/'
const landing='https://taipei-bus-ride.pages.dev/land.html#cabin'
const home=()=>({entries:[''],at:0})
const special=new Set(['www.youbike.com.tw','tip.railway.gov.tw','www.thsrc.com.tw','apps.apple.com','arozma.com','www.arozma.com','ebus.gov.taipei','www.google.com','google.com','youtube.com','www.youtube.com','m.youtube.com','youtu.be','taipei-main-station.pages.dev'])
const primary='taipei-main-station.pages.dev'
const mark=href=>href?new URL(href).hostname.replace(/^www\./,''):'起始頁'
const external=url=>special.has(url.hostname)||((url.hostname===primary||url.hostname==='taipei-bus-ride.vercel.app'||url.origin===location.origin)&&!/^\/land(?:\.html)?\/?$/.test(url.pathname))

// Host names, international domain names, paths and pasted links. A search
// is explicit in the UI and never runs on a partial keystroke.
export function destination(text){
 let raw=text.trim()
 if(!raw||raw.length>4096||/[\u0000-\u001f\u007f]/.test(raw))return
 if(/^arozma$/i.test(raw))raw=sponsor
 if(/^bus\+$/i.test(raw))raw='https://apps.apple.com/tw/app/id967861325'
 if(/^\/\//.test(raw))raw='https:'+raw
 if(/^[a-z][\w+.-]*:/i.test(raw)&&!/^https?:\/\//i.test(raw)&&!/^[\w.-]+:\d+(?:\/|$)/.test(raw))return
 if(!/^https?:\/\//i.test(raw)){
   const host=raw.split(/[/?#]/)[0]
   if(!/[.。]/.test(host)&&!/^localhost(?::\d+)?$/.test(host)||/\s/.test(host)){
     return 'https://www.google.com/search?q='+encodeURIComponent(raw)
   }
   raw='https://'+raw
 }
 try{
   const u=new URL(raw)
   if(!['https:','http:'].includes(u.protocol)||u.username||u.password||!u.hostname)return
   if(u.protocol==='http:'&&location.protocol==='https:')u.protocol='https:'
   return u.href
 }catch{}
}

const paths={
 next:'M9 5l7 7-7 7',
 external:'M14 3h7v7M21 3 10 14m0-9H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-5',
 tabs:'M7 7V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-2M5 7h10a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V9a2 2 0 0 1 2-2Z',
 add:'M12 3v18M3 12h18',star:'m12 3 2.8 5.8 6.4.9-4.6 4.6 1 6.4-5.6-3-5.6 3 1-6.4-4.6-4.6 6.4-.9Z'
}
const glyph=(id,on)=>paths[id]?'<svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.75" fill="'+(on?'currentColor':'none')+'" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[id]+'"/></svg>':icon(id)
const button=(k,g,t)=>'<button type="button" data-web="'+k+'" aria-label="'+t+'" title="'+t+'">'+glyph(g)+'</button>'
function row(to,text,detail,action){
 const btn=document.createElement('button')
 btn.type='button'
 const b=document.createElement('b'),small=document.createElement('small')
 b.textContent=text;small.textContent=detail
 btn.append(b,small)
 btn.onclick=action
 to.append(btn)
 return btn
}
function launch(url){
 // Synchronous with a user tap so the OS can open the storefront even
 // when the site disallows third-party frames. Never retain window.opener.
 window.open(url,'_blank','noopener,noreferrer')
}

export class HandsetBrowser{
 constructor(phone){
   this.phone=phone;this.tabs=[home()];this.i=0
   this.stars=[]
   try{
     const stored=JSON.parse(localStorage.getItem('ride.links')||'[]')
     if(Array.isArray(stored))this.stars=stored.filter(s=>typeof s==='string'&&destination(s)===s).slice(0,32)
   }catch{}
 }
 get tab(){return this.tabs[this.i]}
 get href(){return this.tab.entries[this.tab.at]}
 open(sponsored=false){
   const a=this.phone.app
   if(sponsored&&this.href!==sponsor)this.push(sponsor)
   a.innerHTML='<div class="stack voyager"><div class="viewport"></div>'+
     '<div class="glass"><form id="locationBox" autocomplete="off">'+button('star','star','加入常用網站')+
     '<input type="search" name="address" aria-label="搜尋或輸入網址" placeholder="搜尋或輸入網址" autocomplete="off" enterkeyhint="go" autocapitalize="off" autocorrect="off" spellcheck="false" inputmode="url" maxlength="4096">'+
     button('reload','refresh','重新整理')+'<button class="send" type="submit" aria-label="前往">'+glyph('next')+'</button><progress max="100" value="10"></progress></form>'+
     '<nav>'+button('back','back','上一頁')+button('forward','next','下一頁')+button('home','home','起始頁')+button('out','external','在新分頁打開')+button('tabs','tabs','分頁')+'</nav></div></div>'
   this.root=a.firstElementChild
   this.port=this.root.firstElementChild
   this.form=this.root.querySelector('form')
   this.field=this.form.querySelector('input')
   this.meter=this.form.querySelector('progress')
   this.root.onclick=e=>{
     let target=e.target.closest('[data-web]')
     if(!target)return
     this.phone.a.sound.play('ui')
     const k=target.dataset.web
     if(k==='tabs'||k==='add'||k==='closeTabs')return this.manage(k)
     if(k==='out'){if(this.href)launch(this.href);return}
     if(k==='star')return this.favorite()
     if(k==='home')return this.navigate('')
     if(k==='back'&&this.tab.at>0)this.tab.at--
     if(k==='forward'&&this.tab.at<this.tab.entries.length-1)this.tab.at++
     this.paint()
   }
   this.form.onsubmit=e=>{
     e.preventDefault()
     const link=destination(this.field.value)
     if(!link){this.phone.toast('請輸入有效的網址');return}
     this.field.blur()
     this.navigate(link)
   }
   this.field.onfocus=()=>{
     this.field.value=this.href
     this.root.classList.add('typing')
     this.field.select()
     this.fit()
   }
   this.field.onpointerup=()=>{
     if(this.field.value===this.href)this.field.select()
   }
   this.field.onblur=()=>{
     this.root?.classList.remove('typing')
     if(this.field)this.field.value=this.href
     this.fit()
   }
   this.field.onkeydown=e=>{
      if(e.code==='Escape'){e.stopPropagation();this.field.blur()}
   }
   // A submit button must not dismiss the keyboard and discard the
   // draft address on pointerdown, before the form sees its submit.
   this.root.querySelector('.send').onpointerdown=e=>e.preventDefault()
   this.resize=()=>this.fit()
   window.visualViewport?.addEventListener('resize',this.resize)
   window.visualViewport?.addEventListener('scroll',this.resize)
   this.paint()
 }
 fit(){
   if(!this.root?.isConnected)return
   const v=window.visualViewport,s=this.root
   const room=v&&s.classList.contains('typing')?Math.max(0,innerHeight-v.height-v.offsetTop):0
   const edge=innerHeight-document.getElementById('surface').getBoundingClientRect().bottom
   const rise=room>60?Math.min(s.offsetHeight*.78,Math.max(0,room-edge+4)):0
   s.style.setProperty('--kbd',rise+'px')
   if(!this.frame)return
   const box=this.port,w=box.clientWidth,h=box.clientHeight
   if(!w||!h)return
   const z=Math.min(1,w/390)
   this.frame.style.cssText='width:'+Math.round(w/z)+'px;height:'+Math.ceil(h/z)+'px;transform:scale('+z+')'
 }
 close(){
   this.dispose()
   if(this.resize){
     window.visualViewport?.removeEventListener('resize',this.resize)
     window.visualViewport?.removeEventListener('scroll',this.resize)
   }
   this.root=this.port=this.field=this.form=this.meter=null
 }
 dispose(){
   clearTimeout(this.timer);clearTimeout(this.fallback)
   this.frame?.remove()
   this.frame=null
   if(this.meter)this.meter.hidden=true
 }
 push(href){
   const t=this.tab
   if(this.href===href)return
   t.entries=t.entries.slice(0,t.at+1)
   t.entries.push(href)
   if(t.entries.length>48)t.entries.shift()
   t.at=t.entries.length-1
 }
 navigate(href){
   this.push(href)
   this.paint()
   if(href&&external(new URL(href)))launch(href)
 }
 favorite(){
   const href=this.href
   if(!href)return
   const i=this.stars.indexOf(href)
   if(i>=0)this.stars.splice(i,1)
   else{
     this.stars.unshift(href)
     this.stars.length=Math.min(32,this.stars.length)
   }
   this.controls()
   try{localStorage.setItem('ride.links',JSON.stringify(this.stars))}catch{}
   this.phone.toast(i<0?'已加入常用網站':'已從常用網站移除')
 }
 controls(){
   const find=k=>this.root.querySelector('[data-web="'+k+'"]')
   find('back').disabled=this.tab.at===0
   find('forward').disabled=this.tab.at+1===this.tab.entries.length
   for(const k of ['star','out','reload'])find(k).disabled=!this.href
   const starred=this.stars.includes(this.href)
   find('star').innerHTML=glyph('star',starred)
   find('star').setAttribute('aria-pressed',starred)
   find('star').title=starred?'從常用網站移除':'加入常用網站'
   find('star').setAttribute('aria-label',find('star').title)
   this.field.value=this.href
   this.field.title=this.href
   this.form.classList.toggle('hasText',!!this.href)
 }
 paint(){
   this.dispose()
   this.controls()
   const site=this.href
   this.root.classList.remove('tabbed','typing')
   this.port.innerHTML=''
   this.port.className='viewport'
   this.fit()
   if(!site)return this.start()
   if(external(new URL(site)))return this.separate(site)
   this.meter.hidden=false;this.meter.value=20
   const box=document.createElement('iframe')
   this.frame=box
   box.referrerPolicy='no-referrer'
   box.title='網頁 · '+mark(site)
   // External pages keep their own origin so their normal scripts, styles,
   // cookies and API calls can work. Local documents stay origin-isolated.
   const remote=new URL(site).origin!==location.origin
   box.sandbox='allow-forms allow-scripts allow-popups allow-popups-to-escape-sandbox'+(remote?' allow-same-origin':'')
   box.setAttribute('allow',"camera 'none'; microphone 'none'; geolocation 'none'; payment 'none'")
   this.timer=setTimeout(()=>{if(this.frame===box)this.meter.value=72},420)
   // Browsers intentionally do not tell a cross-origin parent whether an
   // iframe was refused. The external link is available for every address.
   this.fallback=setTimeout(()=>{if(this.frame===box)this.phone.toast('無法顯示時，點下方的 ↗ 開啟網站',4000)},7200)
   box.onload=()=>{
     if(this.frame!==box)return
     clearTimeout(this.timer);clearTimeout(this.fallback)
     this.meter.value=100
     this.timer=setTimeout(()=>{if(this.frame===box)this.meter.hidden=true},280)
   }
   box.src=site
   this.port.append(box)
   this.fit()
 }
 start(){
   this.port.classList.add('webStart','scroll')
   this.port.innerHTML='<h2>常用網站</h2><div class="sites"></div><section class="stars"></section><h2>來自月台</h2>'+
     '<button class="nightAd"><img src="phone/Midnight.webp" alt="夜花森林"><span>AROZMA <small>arozma.com　↗</small></span></button>'+
     '<button class="nightAd" data-do="bus"><img src="phone/campaign.webp" alt="Bus+"><span>Bus+ <small>打開 App　›</small></span></button>'
   const sites=this.port.querySelector('.sites')
   const items=[
     ['維基百科','https://www.wikipedia.org/','<b>W</b>'],
     ['台北公車',new URL(landing,location.origin).href,'<img src="phone/bus.webp" alt="">'],
     ['台北車站','https://taipei-main-station.pages.dev/','<b>BL<span>12</span></b>'],
     ['AROZMA',sponsor,'<b>A</b>']
   ]
   for(const [title,url,art] of items){
     const go=document.createElement('button')
     go.innerHTML='<i>'+art+'</i><span>'+title+'</span>'
     go.onclick=()=>this.navigate(url)
     sites.append(go)
   }
   this.port.querySelector('.nightAd').onclick=()=>this.navigate(sponsor)
   const list=this.port.querySelector('.stars')
   for(const site of this.stars)row(list,mark(site),site,()=>this.navigate(site))
 }
 separate(site){
   const isArozma=['arozma.com','www.arozma.com'].includes(new URL(site).hostname)
   this.port.classList.add('webAway','mini','scroll')
   const a=document.createElement('a')
   a.href=site;a.target='_blank';a.rel='noopener noreferrer'
   if(isArozma)a.innerHTML='<img src="phone/Midnight.webp" alt="AROZMA 夜花森林">'
   const span=document.createElement('span')
   span.textContent=mark(site)
   a.append(span)
   a.insertAdjacentHTML('beforeend','<b>在新分頁打開 '+glyph('external')+'</b>')
   this.port.append(a)
 }
 manage(k){
   if(k==='closeTabs')return this.paint()
   if(k==='add'){
     this.tabs.push(home());this.i=this.tabs.length-1
     return this.paint()
   }
   this.dispose()
   this.root.classList.add('tabbed')
   this.port.className='viewport webTabs'
   this.port.innerHTML='<header>分頁</header><section class="scroll"></section><footer>'+button('add','add','新增分頁')+'<button data-web="closeTabs">完成</button></footer>'
   const list=this.port.querySelector('section')
   this.tabs.forEach((tab,i)=>{
     const div=document.createElement('div')
     const url=tab.entries[tab.at]
     if(this.i===i)div.className='current'
     row(div,mark(url),url||'常用網站',()=>{this.i=i;this.paint()})
     const close=document.createElement('button')
     close.innerHTML=icon('cross');close.setAttribute('aria-label','關閉分頁 '+(i+1))
     close.onclick=()=>{
       this.tabs.splice(i,1)
       if(i<this.i||this.i===this.tabs.length)this.i=Math.max(0,this.i-1)
       if(!this.tabs.length){this.tabs.push(home());this.paint()}
       else this.manage('tabs')
     }
     div.append(close);list.append(div)
   })
 }
}
