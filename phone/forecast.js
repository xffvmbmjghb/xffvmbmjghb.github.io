import counties from './counties.js'
export function city([lon,lat]){
 const x=(lon-121)*1e5,y=(lat-25)*1e5
 for(const [name,ring] of Object.entries(counties)){
   let inside=false
   for(let i=0,j=ring.length-1;i<ring.length;j=i++){
     const a=ring[i],b=ring[j]
     if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])inside=!inside
   }
   if(inside)return name
 }
 return '大臺北'
}
