import {icon} from './icons.js'
const shapes={
 ChevronRight:'M9 5l7 7-7 7',Plus:'M4 12h16m-8-8v16',ArrowUp:'M12 20V4m-7 7 7-7 7 7',
 Globe:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M2 12h20M12 2q-9 10 0 20 9-10 0-20',
 Clock:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2',
 AlarmClock:'M20 13a8 8 0 1 1-16 0 8 8 0 1 1 16 0M12 8v5l3 1M2 6l4-4m12 0 4 4M6 19l-2 3m14-3 2 3',
 TimerReset:'M4 9a9 9 0 1 1 0 9M4 5v5h5m3-2v5l3 1',
 Timer:'M20 14a8 8 0 1 1-16 0 8 8 0 1 1 16 0M10 2h4m-2 12 3-3',
 CalendarDays:'M3 5h18v16H3zM7 3v4m10-4v4M3 10h18M7 14h.1m5 0h.1m5 0h.1M7 17h.1m5 0h.1',
 Image:'M3 3h18v18H3zM3 17l6-6 4 4 3-3 5 5M14 8h.1',
 UserRound:'M17 8a5 5 0 1 1-10 0 5 5 0 1 1 10 0M3 22a9 7 0 1 1 18 0',
 Clipboard:'M8 5H4v16h16V5h-4M8 3h8v4H8Z',
 Camera:'M3 6h5l2-3h4l2 3h5v14H3zM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
 ArrowDownToLine:'M12 3v12m-6-6 6 6 6-6M4 20h16',Trash:'M3 6h18M9 3h6M6 6l1 15h10l1-15M10 10v7m4-7v7'
}
export const glyph=(name,size=23)=>shapes[name]?'<svg style="--glyph:'+size+'px" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+shapes[name]+'"/></svg>':icon(name==='ChevronLeft'?'back':name,size)
export const esc=t=>String(t).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
export const btn=(id,t,cls='',title='')=>'<button type="button" class="'+cls+'" data-do="'+id+'"'+(title?' aria-label="'+esc(title)+'"':'')+'>'+t+'</button>'
export const action=(id,name,title,cls='round',size=23)=>btn(id,glyph(name,size),cls,title)
export const nav=(title,right='',left=action('','ChevronLeft','返回'))=>'<nav>'+left+'<b>'+title+'</b>'+right+'</nav>'
export const scroll=(html,cls='')=>'<section class="scroll '+cls+'">'+html+'</section>'
