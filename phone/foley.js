// No button buffer. Ordinary screen taps stay silent.
export function foley(ctx,out){
 const sr=ctx.sampleRate
 let state=307
 const rand=()=>{state=(1664525*state+1013904223)>>>0;return state/2147483648-1}
 function sound(id,len,paint){
    const b=ctx.createBuffer(1,Math.ceil(sr*len),sr),a=b.getChannelData(0)
    const put=(from,to,fn)=>{
       const i=Math.round(from*sr),n=Math.floor((to-from)*sr)
       for(let j=0;j<n&&i+j<a.length;j++)a[i+j]+=fn(j/sr,j/n)
    }
    function brush(at,time,vol,rough){
       let last=0,bass=0
       put(at,at+time,(s,f)=>{
          const v=rand()
          last+=(v-last)*rough;bass+=(last-bass)*rough*.17
          return (last-bass)*vol*Math.sin(Math.PI*f)**1.34*(.82+.18*Math.sin(s*68))
       })
    }
    // Low cloth friction follows the speed of the hand. A second
    // pole rolls off the top end of the noise away from the seam.
    function fabric(at,len,level,texture,phase=0){
       let body=0,grain=0,slow=0
       const scale=48000/sr
       put(at,at+len,(s,f)=>{
          const pressure=Math.sin(Math.PI*f)**1.71
          const slip=.71+.21*Math.cos(6.28*f+phase)+.14*Math.cos(22.3*f+.39*phase)+.07*Math.sin(63*f)
          const cutoff=1-Math.exp(-texture*scale*(.43+.54*pressure+.27*slip))
          body+=(rand()-body)*cutoff
          grain+=(body-grain)*cutoff
          slow+=(grain-slow)*Math.min(.155,.037*scale)
          return (grain-slow)*level*pressure*slip
       })
    }
    function note(t,f,hz,vol){
       put(t,t+f,(s,k)=>{
          const phase=6.283185307*hz*s
          return vol*(Math.sin(phase)+.156*Math.sin(phase*2.004)+.08*Math.sin(3.005*phase)*Math.exp(-k*11))*Math.exp(-6*k)*Math.min(1,s*113)
       })
    }
    paint({brush,fabric,note})
    out[id]=b
 }
 // Two short, uneven shutter movements with a weaker return spring.
 sound('shutter',.166,({brush,fabric})=>{
   brush(0,.012,.52,.72);brush(.009,.021,.34,.46)
   fabric(.006,.057,.92,.51,2.3)
   brush(.062,.014,.42,.66);brush(.074,.023,.29,.38)
   fabric(.062,.092,.74,.34,3.1)
 })
 // The sleeve moves with the wrist. There is no lock or unlock action.
 sound('up',.324,({fabric})=>{
   fabric(.004,.207,.33,.23,3.4);fabric(.114,.198,.27,.34,.88)
 })
 sound('down',.336,({fabric})=>{
   fabric(.008,.244,.35,.29,1.53);fabric(.109,.221,.41,.19,2.6)
 })
 sound('alarm',1.06,({note})=>{note(0,.42,740,.27);note(.115,.49,988,.238);note(.311,.728,1174,.19)})
}
