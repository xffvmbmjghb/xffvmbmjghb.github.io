import {cuiSymbol} from './cui.js'
// The station's game clock (自動, 營運中 or 收班後), else the device clock.
const clockNow=()=>window.bl12Clock?.now()??Date.now()
const around=(n,f)=>Array.from({length:n},(_,i)=>'<g transform="rotate('+i*360/n+' 32 32)">'+f(i)+'</g>').join('')
const ticks=around(60,i=>'<path stroke="white" stroke-width="'+(i%5?'.66':'1.28')+'" d="M32 5v'+(i%5?3:5)+'"/>')
const gear=around(24,i=>'<path stroke="#d9dbdf" stroke-width="2.4" d="M32 9v6"/>')+around(3,i=>'<path stroke="#c1c4ca" stroke-width="3.2" d="M32 14v15"/>')

export const symbols=[
 ['Bus+','bus','#1c2327',''],
 ['地圖','route','#64d985','#327eca','<path fill="#b2ebaf" d="M0 14h64v45H0z"/><path stroke="white" stroke-width="9" d="M7 0l43 64M45 0 14 64"/><path stroke="#fec14f" stroke-width="4" d="M45 0 14 64"/><path fill="#167bf8" stroke="white" stroke-width="2" d="m32 14 13 35-13-7-13 7z"/>'],
 ['車內座位','seats','#37bdde','#037dba','<g fill="white"><rect x="15" y="10" width="34" height="29" rx="8"/><rect x="12" y="41" width="40" height="10" rx="4"/><rect x="16" y="49" width="5" height="7" rx="2"/><rect x="43" y="49" width="5" height="7" rx="2"/><rect x="7" y="28" width="6" height="16" rx="3"/><rect x="51" y="28" width="6" height="16" rx="3"/></g>'],
 ['時鐘','clock','#1e1f28','#08090e','<circle fill="#fff" cx="32" cy="32" r="28"/><g stroke="#25232f" stroke-linecap="round">'+Array.from({length:12},(_,j)=>'<text x="'+(32+20.8*Math.sin(j*Math.PI/6))+'" y="'+(34.7-20.8*Math.cos(j*Math.PI/6))+'" fill="#17181a" stroke="none" text-anchor="middle" font-weight="600" font-size="8">'+(j||12)+'</text>').join('')+'<path id="hrs" stroke-width="3.6" d="M32 32V17"/><path id="min" stroke-width="2.7" d="M32 32V10"/><path id="sec" stroke="#fd642e" stroke-width="1.4" d="M32 36V8"/><circle fill="#fd642e" stroke="none" cx="32" cy="32" r="2.5"/></g>'],
 ['照片','photos','#fff','#f6f7fb',Array.from({length:8},(_,i)=>'<ellipse cx="32" cy="17" rx="7.9" ry="13" transform="rotate('+i*45+' 32 32)" fill="hsla('+i*45+',84%,55%,.76)"/>').join('')],
 ['行事曆','calendar','#fff','#fff',''],
 ['錢包','wallet','#393b40','#19191f',['#ffb626','#59cde5','#fc6047','#22242a'].map((c,i)=>'<rect x="8" y="'+(10+i*8)+'" width="48" height="24" rx="4" fill="'+c+'"/>').join('')+'<circle cx="32" cy="40" r="4" fill="#fff0be"/>'],
 ['音樂','sound','#ff6983','#e61844','<path fill="white" d="m23 17 25-5v31a8 6 0 1 1-5-6V23l-15 3v21a8 6 0 1 1-5-6z"/>'],
 ['備忘錄','notes','#ffe249','#fed258','<path fill="#fff" d="M0 18h64v46H0z"/><path stroke="#d1cecd" d="M0 29h64M0 39h64M0 49h64"/>'],
 ['提醒事項','alarm','#fff','#fcfcff',['#278bef','#ff474a','#fea424'].map((color,i)=>'<g transform="translate(0 '+i*16+')"><circle cx="15" cy="16" r="6.2" stroke="'+color+'" fill="none"/><circle cx="15" cy="16" r="4" fill="'+color+'"/><path stroke="#b1b3b7" stroke-width="1.6" d="M27 16h29"/></g>').join('')],
 ['指南針','bearing','#3b414d','#070b14','<circle cx="32" cy="32" r="24" stroke="#eee" stroke-width="2" stroke-dasharray="1 2" fill="none"/><path fill="#fa4940" d="M32 5 26 32h12z"/><path fill="white" d="m32 56-6-24h12z"/>'],
 ['設定','settings','#dedee2','#898e99','<circle cx="32" cy="32" r="26" fill="#4d5360" stroke="#f5f5f5" stroke-width="1.5"/><circle cx="32" cy="32" r="21" fill="#2c2c33" stroke="#8b8c92" stroke-width="3"/>'+gear+'<circle cx="32" cy="32" r="13" fill="none" stroke="#c9cbd1" stroke-width="2.6"/><circle cx="32" cy="32" r="6" fill="#494951" stroke="#eee" stroke-width="2.8"/>'],
 cuiSymbol, // 脆 (cui.js) joins the grid after 設定; the dock keeps its four apps
 ['訊息','messages','#59e880','#12b74b','<path fill="white" d="M32 11C5 11 3 38 17 45l-3 9 12-5C60 55 68 12 32 11Z"/>'],
 ['相機','camera','#e6e9ed','#8e9299','<rect x="8" y="19" width="48" height="32" rx="6" fill="#252933"/><rect x="22" y="14" width="20" height="11" rx="3" fill="#252933"/><circle cx="32" cy="34" r="11" fill="#111b2e" stroke="#c6cad4" stroke-width="2"/><circle cx="32" cy="34" r="7.2" fill="#102345" stroke="#3c5482" stroke-width="1.6"/><circle cx="32" cy="34" r="4.4" fill="#090c1d"/><circle cx="29.3" cy="30.8" r="1.7" fill="#8faffd"/><circle cx="49" cy="25" r="2" fill="#ffcc45"/>'],
 ['路線','find','#fff','#eff8ff','<circle cx="32" cy="32" r="28" fill="#4add84"/><path fill="#16bf62" d="M32 32V4A28 28 0 0 1 60 32Z"/><g stroke="#fff" fill="none"><circle cx="32" cy="32" r="21"/><circle cx="32" cy="32" r="14"/><circle cx="32" cy="32" r="7.5" stroke-width="2.5" fill="#108fff"/></g>'],
 ['Safari','browser','#fff','#e3eff9','<defs><linearGradient id="sea" x2="0" y2="1"><stop stop-color="#12daff"/><stop offset="1" stop-color="#005cfc"/></linearGradient></defs><circle cx="32" cy="32" r="28.6" fill="url(#sea)"/>'+ticks+'<g transform="rotate(45 32 32)"><path fill="#fe382e" d="M32 3 27 32h10Z"/><path fill="#fff" d="M27 32l5 29 5-29Z"/><path fill="#0002" d="M32 3v58l5-29Z"/></g>']
]
function button([name,id,a,b,graphic],dock){
 const now=new Date(clockNow()+8*3600000)
 let pic=id==='bus'?'<img src="phone/bus.webp" alt="">':id==='calendar'?'<small>星期'+'日一二三四五六'[now.getUTCDay()]+'</small>'+now.getUTCDate():
 '<svg viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="g'+id+'" x2="0" y2="1"><stop stop-color="'+a+'"/><stop offset="1" stop-color="'+b+'"/></linearGradient></defs><rect fill="url(#g'+id+')" width="64" height="64"/>'+graphic+'</svg>'
 return '<button aria-label="'+name+'" data-do="'+id+'"><div class="appicon '+(id==='calendar'?'cal':'')+'">'+pic+'</div>'+(dock?'':'<span>'+name+'</span>')+'</button>'
}
export function launcher(){
 const widgets='<div class="widgets"><button class="widget" data-do="route"><strong>Bus+</strong><b></b><i></i><small></small></button><button class="balance" data-do="balance"><strong>錢包</strong><b></b><i></i><small></small></button></div>'
 return widgets+'<div id="launcher">'+symbols.slice(0,13).map(v=>button(v,false)).join('')+'</div><button class="spotlight" data-do="lookup">⌕　搜尋</button><div class="dock">'+symbols.slice(13).map(v=>button(v,true)).join('')+'</div>'
}
