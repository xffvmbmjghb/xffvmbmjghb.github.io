// The browser synthesizes a click and native scrolling only for the
// primary touch. That can be the thumb walking, or a camera drag outside
// the phone. Track the starting button / scroll pane for each finger.
export function fingers(root,accept=()=>true){
 const held=new Map()
 const native='input,textarea,select,a,iframe'
 function clear(){held.clear()}
 root.addEventListener('pointerdown',e=>{
   if(e.pointerType==='mouse')blocks.clear()
   if(!accept(e)||e.button!==0)return
   if(e.target.closest(native)){
     // Text and sliders are normally handled by the user agent. A second
     // thumb may not generate its compatibility mouse events, though.
     if(e.pointerType==='touch'&&!e.isPrimary&&e.target.matches('input,textarea')){
       if(e.target.type!=='range'){e.target.focus({preventScroll:true});return}
       const input=e.target
       input.setPointerCapture(e.pointerId)
       const adjust=ev=>{
         const r=input.getBoundingClientRect()
         const f=r.height>r.width?(r.bottom-ev.clientY)/r.height:(ev.clientX-r.left)/r.width
         input.value=String(+input.min+Math.min(1,Math.max(0,f))*(+input.max- +input.min))
         input.dispatchEvent(new Event('input',{bubbles:true}))
       }
       held.set(e.pointerId,{adjust,input});adjust(e)
     }
     return
   }
   const target=e.target.closest('button,[role=button]')||e.target
   if(!target.closest('button')&&target.closest('canvas,.map,.sheet,.metroDrag,.metroView'))return
   let vertical,horizontal
   for(let el=target;el&&el!==root;el=el.parentElement){
     const style=getComputedStyle(el)
     if(!vertical&&/auto|scroll/.test(style.overflowY)&&el.scrollHeight>el.clientHeight)vertical=el
     if(!horizontal&&/auto|scroll/.test(style.overflowX)&&el.scrollWidth>el.clientWidth)horizontal=el
   }
   const touch=e.pointerType==='touch'
   held.set(e.pointerId,{target,touch,x:e.clientX,y:e.clientY,vertical,horizontal,top:vertical?.scrollTop,left:horizontal?.scrollLeft})
   if(touch)target.setPointerCapture(e.pointerId)
 },true)
 root.addEventListener('pointermove',e=>{
   const p=held.get(e.pointerId)
   if(!p)return
   if(p.adjust){p.adjust(e);return}
   const dx=e.clientX-p.x,dy=e.clientY-p.y
   if(!p.axis&&Math.hypot(dx,dy)>6)p.axis=Math.abs(dx)>Math.abs(dy)?'x':'y'
   if(!p.axis)return
   if(p.axis==='x'&&p.horizontal)p.horizontal.scrollLeft=p.left-dx
   if(p.axis==='y'&&p.vertical)p.vertical.scrollTop=p.top-dy
 },true)
 const blocks=new Map()
 root.addEventListener('pointerup',e=>{
   const p=held.get(e.pointerId)
   if(!p)return
   held.delete(e.pointerId)
   if(p.adjust){p.input.dispatchEvent(new Event('change',{bubbles:true}));return}
   const moved=p.axis||Math.hypot(e.clientX-p.x,e.clientY-p.y)>7
   if(p.touch||moved){
     const block={x:e.clientX,y:e.clientY}
     blocks.set(e.pointerId,block)
     setTimeout(()=>{if(blocks.get(e.pointerId)===block)blocks.delete(e.pointerId)},520)
   }
   if(!p.touch||moved||!p.target.isConnected)return
   // Dispatch after the target's own pointerup (e.g. a home swipe).
   queueMicrotask(()=>{if(p.target.isConnected&&!p.target.closest('[inert]'))p.target.click?.()})
 },true)
 for(const name of ['pointercancel','lostpointercapture'])
   root.addEventListener(name,e=>held.delete(e.pointerId),true)
 document.addEventListener('click',e=>{
   if(!e.isTrusted||!e.detail)return
   for(const [id,b] of blocks){
     // WebKit reports a synthetic mouse click with a different id.
     // A real subsequent mouse press cleared these blocks on pointerdown.
     if(e.pointerId===id||Math.hypot(e.clientX-b.x,e.clientY-b.y)<6){
       e.preventDefault();e.stopImmediatePropagation();blocks.delete(id);return
     }
   }
 },true)
 root.addEventListener('dragstart',e=>e.preventDefault())
 for(const name of ['blur','resize','pagehide'])window.addEventListener(name,clear)
 document.addEventListener('visibilitychange',clear)
}
