function components({data,width:W,height:H},r=13,t=9){
 const size=W*H,gray=new Uint8Array(size),sum=new Uint32Array(size),ink=new Uint8Array(size)
 for(let i=0;i<size;i++){
 gray[i]=(data[4*i]+2*data[4*i+1]+data[4*i+2])/4
 sum[i]=gray[i]+(i%W?sum[i-1]:0)+(i>=W?sum[i-W]:0)-(i>=W&&i%W?sum[i-W-1]:0)
 }
 for(let i=r*W;i<size-r*W;i++){
 if(i%W<r||i%W>=W-r)continue
 const mean=(sum[i+r*W+r]-sum[i+r*W-r]-sum[i-r*W+r]+sum[i-r*W-r])/(4*r*r)
 ink[i]=mean-gray[i]>t?1:0
 }
 const boxes=[],stack=new Int32Array(size)
 for(let i=0;i<size;i++){
 if(!ink[i])continue
 let x=W,y=H,X=0,Y=0,n=1,k=0;stack[0]=i;ink[i]=0
 while(k<n){
 let j=stack[k++],a=j%W,b=Math.floor(j/W)
 x=Math.min(a,x);X=Math.max(a,X);y=Math.min(y,b);Y=Math.max(b,Y)
  if(ink[j-1]){stack[n++]=j-1;ink[j-1]=0}
 if(ink[j+1]){stack[n++]=j+1;ink[j+1]=0}
 if(ink[j-W]){stack[n++]=j-W;ink[j-W]=0}
 if(ink[j+W]){stack[n++]=j+W;ink[j+W]=0}
 }
 let w=X-x+1,h=Y-y+1
 if(h>11&&w>3&&w<1.6*h&&w>h*.15&&n>w*h*.18)boxes.push({x,y,w,h,c:x+w/2,d:y+h/2})
 }
 return {boxes,gray,W,H,sum}
}
function turn(file){
 const {data,width,height}=file
 const next=new Uint32Array(width*height)
 const src=new Uint32Array(data.buffer,data.byteOffset,width*height)
 for(let y=0;y<height;y++)for(let x=0;x<width;x++)next[(width-1-x)*height+y]=src[y*width+x]
 return {width:height,height:width,data:new Uint8Array(next.buffer)}
}
// Find the letter and five pairs. Model the two sides of a folded row separately.
function fit(info){
 const {boxes,W}=info
 const glyphs=boxes.filter(b=>b.h>(info.small?11:Math.max(15,W*.012))&&b.w>.38*b.h&&b.w<1.6*b.h).sort((a,b)=>a.c-b.c)
 if(glyphs.length>400)return null
 let best=null
 for(const a of glyphs){
 if(a.w/a.h>1.1)continue
 const pairs=[]
 const near=glyphs.filter(b=>b.c>a.c+1.5*a.h&&b.c<a.c+15*a.h&&Math.abs(b.d-a.d)<a.h*4&&b.h/a.h>.65&&b.h/a.h<1.45)
 for(const b of near){
 if(b.w>b.h*1.18)pairs.push(b)
 for(const c of near){
 const h=(b.h+c.h)/2
 if(c.c-b.c<h*.46||c.c-b.c>h*1.06||Math.abs(c.d-b.d)>h*.54||Math.abs(b.h-c.h)>h*.32)continue
 pairs.push({c:(b.c+c.c)/2,d:(b.d+c.d)/2,h})
 }
 }
 if(pairs.length>75)continue
 for(const p of pairs){
 const scale=(p.c-a.c)/1.2,slope=(p.d-a.d)/(p.c-a.c)
 if(scale/a.h<1.6||scale/a.h>2.65||Math.abs(slope)>.4)continue
 for(const q of pairs){
 const step=(q.c-p.c)/1.15
 if(Math.abs(step/scale-1)>.2||Math.abs(q.d-p.d-slope*(q.c-p.c))>scale*.2)continue
 for(const end of pairs)for(const prev of pairs){
 const dx=end.c-prev.c,dy=end.d-prev.d
 if(dx/scale<.65||dx/scale>1.2||Math.abs(dy/dx)>.7||Math.abs((prev.c-q.c)/scale-2)>.58)continue
 const mid=pairs.concat(near).find(b=>Math.abs(b.c-prev.c+dx)<scale*.22&&Math.abs(b.d-prev.d+dy)<scale*.2)
 if(!mid||Math.abs(mid.d-q.d)>.7*scale||Math.abs(mid.c-q.c-scale)>.37*scale)continue
 const score=scale/(1+Math.abs(step/scale-1)+Math.abs((mid.c-prev.c+dx)/scale)+Math.abs((mid.d-prev.d+dy)/scale))
 if(!best||score>best.score)best={score,parts:[a,p,q,mid,prev,end],scale,step,slope,dx,dy}
 }
 }
 }
 }
 return best
}
function rectify(info,fit,t,drawOnly=false){
 const {W,H,gray,sum}=info
 const {parts,scale,step,slope,dx,dy}=fit
 const width=drawOnly?196:740,height=106
 const dst=new Uint8ClampedArray(width*height).fill(255)
 for(let index=drawOnly?5:0;index<6;index++){
 const a=parts[index],xStep=index<3?step:dx,yStep=index<3?step*slope:dy
 const w=drawOnly?126:index===0?52:index===1?76:88
 const shear=index<3?-slope:Math.max(-.2,Math.min(.2,-dy/dx*.38))
 const sy=index<3?scale:Math.max(dx,.98*scale)
 for(let j=drawOnly?-24:-29;j<=(drawOnly?24:27);j++)for(let i=-w/2;i<w/2;i++){
 const u=i/100-(drawOnly?(dy<-.2*dx?.10:.17):0),v=j/100+(drawOnly?(dy<-.2*dx?1.16:1.10):0)
 let X=Math.round(a.c+xStep*u+sy*shear*v),Y=Math.round(a.d+yStep*u+sy*v)
 let r=Math.round(scale*.155)
 if(X<r||Y<r||X>=W-r||Y>=H-r)continue
 let z=X+W*Y
 let mean=(sum[z+r*W+r]-sum[z+r*W-r]-sum[z-r*W+r]+sum[z-r*W-r])/(4*r*r)
 dst[(j+53)*width+(drawOnly?98:60+index*122)+i]=128+(gray[z]-mean+t)*34
 }
 }
 // Ignore the thin vertical divider just outside the draw code.
 if(drawOnly){
  for(let i=32;i<44;i++){
   let next=0
   for(let j=i;j<i+6;j++)for(let y=20;y<85;y++)if(dst[y*width+j]<150)next++
   if(next===0){
    for(let y=0;y<height;y++)dst.fill(255,y*width,y*width+i)
    break
   }
  }
 }
 return {width,height,dst}
}
// Restore the two baselines independently; accept only repeated readings.
async function readLayout(canvas,w,id){
 let file=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height)
 if(file.height>file.width*1.75)file=turn(file)
 for(let orientation=0;orientation<4;orientation++){
 if(orientation)file=turn(file)
 const small=Math.min(file.width,file.height)<800
 for(const threshold of (small?[15,10,5,3,7,8]:[5,3,7,8,2,15])){
 await new Promise(r=>setTimeout(r,10))
 if(version!==id)return
 const info=components(file,small?7:14,threshold);info.small=small;const l=fit(info)
 if(!l||l.scale<Math.min(info.W,info.H)*.05)continue
 if(active)active.label="Checking printed numbers…"
 const read=async (isDraw)=>{
 const results=[];let strongest=0
 await w.setParameters({tessedit_pageseg_mode:'7',tessedit_char_whitelist:isDraw?'0123456789':'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789 '})
 for(let t of [threshold,threshold+1,threshold+2,threshold-1]){
 if(id!==version)return
 const {width,height,dst}=rectify(info,l,t,isDraw)
 let piece=document.createElement('canvas');piece.width=width;piece.height=height
 const ctx=piece.getContext('2d'),pixels=ctx.createImageData(width,height)
 for(let i=0;i<dst.length;i++){
 pixels.data[i*4]=pixels.data[i*4+1]=pixels.data[i*4+2]=dst[i];pixels.data[i*4+3]=255
 }
 ctx.putImageData(pixels,0,0)
 const data=(await w.recognize(piece)).data
 if(!isDraw&&data.text.replace(/[^0-9]/g,'').length<4)break
 // The ring surrounding the super number can be recognized as a separate letter.
 const str=data.text.trim().replace(/^([A-Z]) +[A-Z](?=\d\d )/,'$1 ').replace(/\s/g,'')
 if(!(isDraw?/^\d{4}$/:/^[A-Z]\d{10}$/).test(str))continue
 strongest=Math.max(strongest,data.confidence)
 if(strongest>=55&&results.includes(str)&&results.every(v=>v===str))return str
 results.push(str)
 }
 }
 const row=await read(false)
 if(!row)continue
 const code=await read(true)
 if(!code)continue
 const [sn,...a]=row.slice(1).match(/../g)
 if(+sn<1||+sn>40||a.some((v,i)=>+v<1||+v>77||i&&+v<=+a[i-1]))continue
 return {letter:row[0],sn,a,code}
 }
 }
}
