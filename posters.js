// The player passes the front planes of the six active sheets once.
// Use the actual camera basis and occluders from the last rendered frame.
// No callbacks into WebAssembly in a Safari user gesture.
'use strict'
;(() => {
 const visit=document.getElementById('visit'),canvas=document.getElementById('game')
 const labels=['','Bus+ · App Store','AROZMA · 平衡之境護手霜']
 const links=['','https://apps.apple.com/us/app/bus-bus-railway-ubike/id967861325','https://arozma.com/balance-haven-hand-cream/']
 const key='bl12.mounts.1'
 let previous=[]
 try{const raw=localStorage.getItem(key);if(raw)previous=raw.split(',').map(Number)}catch{}
 let anchors=[],frame=new Float32Array(0),count=0,when=-1e4
 let onFrame
 const firstView=new Promise(resolve=>{onFrame=resolve})
 let hover=null,target=null,mouseAim=false,lastOpen=-1e4,lastPanel=null
 const locked=()=>document.pointerLockElement===canvas
 function prior(i){
   if(i<0){
      try{return crypto.getRandomValues(new Int32Array(1))[0]}catch{return Date.now()|0}
   }
   return Number.isInteger(previous[i])?previous[i]:-1
 }
 function install(order,data){
   anchors=[]
   for(let a=0;a+9<=data.length;a+=9){
      const [slot,link,x,y,z,nx,nz,w,h]=data.subarray(a,a+9)
      if(links[link])anchors.push({slot,link,x,y,z,nx,nz,w,h})
   }
   // No history of interactions. Only the previous print indices are
   // required to guarantee a different placement at the next page load.
   try{localStorage.setItem(key,order)}catch{}
 }
 function view(data){
    if(onFrame){requestAnimationFrame(onFrame);onFrame=null}
    if(frame.length<data.length)frame=new Float32Array(data.length+160)
    frame.set(data);count=data.length;when=performance.now()
    window.bl12Phone?.frame(data)
    hint()
 }
 // Cast from the eye through the clicked CSS pixel. Large, opaque objects
 // are tested before a link may be activated. The train panels ride with
 // their cars, and a visible train blocks the track wall behind it.
 function hit(px,py){
    if(window.bl12Phone?.open||!count||document.hidden||performance.now()-when>750)return null
    // Space and taps belong to the open bag or serving. A poster seen
    // through an open door must never take the player's first bite.
    if(window.bl12Trip?.[20]>=0)return null
    // Hands full with the fire extinguisher (src/player/extinguisher-ui.ts): clicks and Space spray.
    if(window.bl12Hands)return null
    const ox=frame[0],oy=frame[1],oz=frame[2]
    let dx=frame[3]+px*frame[6]+py*frame[9]
    let dy=frame[4]+px*frame[7]+py*frame[10]
    let dz=frame[5]+px*frame[8]+py*frame[11]
    const len=Math.sqrt(dx*dx+dy*dy+dz*dz)
    dx/=len;dy/=len;dz/=len
    let distance=10.6,panel=null
    for(const a of anchors){
       const den=dx*a.nx+dz*a.nz
       if(den>-.18)continue
       const t=((a.x-ox)*a.nx+(a.z-oz)*a.nz)/den
       if(t<.06||t>distance||Math.abs(oy+t*dy-a.y)>a.h-.009)continue
       if(Math.abs((ox+t*dx-a.x)*a.nz-(oz+t*dz-a.z)*a.nx)>a.w-.009)continue
       distance=t;panel=a
    }
    if(!panel)return null
    if(Math.abs(panel.x)>10){
       const sign=Math.sign(panel.x)
       const gate=(sign*7.92-ox)/dx
       if(gate>0&&gate<distance&&oy+gate*dy<1.465)return null
       const train=frame[sign<0?12:13]
       const a=oz+dz*((sign*8.155-ox)/dx),b=oz+dz*((sign*11.32-ox)/dx)
       if(Math.min(a,b)<train+70.54&&Math.max(a,b)>train-70.54)return null
    }
    // Slab and cylinder tests are in metres, matching the walk boundaries.
    const ix=1/(dx||1e-10),iz=1/(dz||1e-10),dd=Math.max(.00001,dx*dx+dz*dz)
    function blocked(x,z,halfX,halfZ,low=-1,high=4){
       const a=(x-halfX-ox)*ix,b=(x+halfX-ox)*ix
       const c=(z-halfZ-oz)*iz,d=(z+halfZ-oz)*iz
       const near=Math.max(.01,Math.min(a,b),Math.min(c,d))
       const far=Math.min(distance-.005,Math.max(a,b),Math.max(c,d))
       if(near>far)return false
       return oy+Math.max(near*dy,far*dy)>low&&oy+Math.min(near*dy,far*dy)<high
    }
    if(blocked(0,0,1.68,1.8))return null
    for(const bank of [-47.1,-15.7,15.7,47.1])if(blocked(0,bank,2.917,5.975))return null
    if(Math.max(oy,oy+distance*dy)>2.46){
       for(let i=-3;i<=3;i++){
          for(const s of [-1,1]){
             if(i<3&&blocked(5.425*s,i*24+4,1.654,.095,2.501))return null
             if(i>-3&&blocked(5.68*s,i*24-6.75,1.424,.079,2.566))return null
          }
       }
    }
    function cylinder(x,z,r,base,height){
       const t=((x-ox)*dx+(z-oz)*dz)/dd
       if(t<=.03||t>distance+.03)return false
       const h=oy+t*dy-base
       if(h<0||h>height+.01)return false
       let a=x-ox-t*dx,b=z-oz-t*dz
       if(height<2&&h>height-.237)r=.128
       return a*a+b*b<r*r
    }
    for(const i of [-7,-5,-4,-3,-1,1,3,4,5,7]){
       if(Math.abs(i*8-oz)>12)continue
       if(cylinder(3.13,i*8,.736,0,4)||cylinder(-3.13,i*8,.736,0,4))return null
    }
    for(let i=14;i<count;i+=4)
       if(cylinder(frame[i],frame[i+2],.219,frame[i+1],frame[i+3]))return null
    return panel
 }
 function point(x,y){
    if(locked())return hit(0,0)
    const r=canvas.getBoundingClientRect()
    return hit(2*(x-r.left)/r.width-1,1-2*(y-r.top)/r.height)
 }
 function aim(){return !locked()&&hover?point(hover.x,hover.y):hit(0,0)}
 function hint(){
    const a=aim()
    const byMouse=!!a&&!!hover&&!locked()
    if(a===target&&mouseAim===byMouse)return
    target=a;mouseAim=byMouse
    visit.hidden=!a
    canvas.classList.toggle('over-ad',byMouse)
    document.body.classList.toggle('aiming',!!a&&!byMouse)
    if(a){
       visit.querySelector('span').textContent=labels[a.link]
       visit.setAttribute('aria-label','在新分頁開啟 '+labels[a.link])
    }
 }
 function open(a){
    if(!a||!links[a.link])return false
    // When pointer lock ends the browser can deliver a second press at
    // the restored cursor. Also absorb double clicks on the same print.
    const now=performance.now()
    if(now-lastOpen<180||(lastPanel===a&&now-lastOpen<660))return true
    lastPanel=a;lastOpen=now
    if(locked())document.exitPointerLock?.()
    hover=null
    window.open(links[a.link],'_blank','noopener,noreferrer')
    return true
 }
 function reset(){
    count=0;hover=null;hint()
 }
 canvas.addEventListener('pointermove',e=>{
    if(e.pointerType==='mouse'&&!locked()&&!e.buttons)hover={x:e.clientX,y:e.clientY}
    else hover=null
 })
 canvas.addEventListener('pointerleave',()=>{hover=null})
 document.addEventListener('pointerlockchange',()=>{
    hover=null;hint()
 })
 visit.addEventListener('click',()=>{
    if(target&&target===aim())open(target)
    canvas.focus({preventScroll:true})
 })
 window.addEventListener('keydown',e=>{
    if(window.bl12Phone?.open||e.repeat||e.ctrlKey||e.metaKey||e.altKey||e.isComposing)return
    if(e.target!==canvas&&e.target!==document.body)return
    if(['Space','Enter','NumpadEnter'].includes(e.code)){
       if(open(aim())){e.preventDefault();e.stopImmediatePropagation()}
    }else if(!['KeyF','KeyV'].includes(e.code))hover=null
 },true)
 window.bl12Ads={
    prior,install,view,reset,firstView,
    leaving(){return performance.now()-lastOpen<180},
    point,
    touchDown(x,y){hover=null;return point(x,y)},
    tap(ad,x,y){if(ad&&point(x,y)===ad)return open(ad);return false}
 }
})()
