// zxing-wasm 3.1.9 (MIT: /zxing/LICENSE.txt), ZXing-C++ and jsQR (Apache 2.0: /jsqr-LICENSE.txt).
let zxing
try {
  importScripts('/zxing/reader.js')
  ZXingWASM.prepareZXingModule({overrides:{locateFile:()=>'/zxing/zxing_reader.wasm'}})
  zxing=ZXingWASM
} catch {}
// Retry small, soft QR symbols at 2x in overlapping tiles to bound peak memory.
async function recover(image,options){
 const {width:w,height:h,data}=image
 if(typeof OffscreenCanvas==='undefined'||w<80||h<80)return []
 const tw=Math.min(w,416),th=Math.min(h,416)
 const tile=new OffscreenCanvas(tw,th),zoom=new OffscreenCanvas(2*tw+8,2*th+8)
 const ctx=tile.getContext('2d'),big=zoom.getContext('2d',{willReadFrequently:true})
 const out=ctx.createImageData(tw,th)
 const starts=(len,size)=>{
   const a=[0]
   while(a.at(-1)+size<len)a.push(Math.min(len-size,a.at(-1)+size-144))
   return a.sort((x,y)=>Math.abs(x+size/2-len/2)-Math.abs(y+size/2-len/2))
 }
 const found=new Set()
 for(const y of starts(h,th))for(const x of starts(w,tw)){
   for(let j=0,p=0;j<th;j++)for(let i=0;i<tw;i++,p+=4){
     const k=((y+j)*w+x+i)*4+1,v=data[k]
     const edge=i&&j&&i<tw-1&&j<th-1?4*v-data[k-4]-data[k+4]-data[k-4*w]-data[k+4*w]:0
     out.data[p]=out.data[p+1]=out.data[p+2]=128+1.4*(v-130)+2*edge
     out.data[p+3]=255
   }
   ctx.putImageData(out,0,0)
   big.drawImage(tile,4,4,2*tw,2*th)
   const results=await zxing.readBarcodes(big.getImageData(0,0,zoom.width,zoom.height),options)
   for(const r of results)found.add(r.text)
   if(found.size>1)return [...found]
 }
 return [...found]
}
self.onmessage=async ({data:{image,enhance}})=>{
  if(zxing){
    try{
      const options={formats:['QRCode'],tryHarder:true,tryRotate:true,
        tryInvert:true,tryDownscale:true,maxNumberOfSymbols:2}
      const codes=await zxing.readBarcodes(image,options)
      postMessage({codes:!codes.length&&enhance?await recover(image,options):codes.map(c=>c.text),engine:'zxing'})
      return
    }catch{zxing=null}
  }
  try{
    if(!self.jsQR)importScripts('/jsqr-1.4.0.min.js')
    const code=jsQR(image.data,image.width,image.height,{inversionAttempts:'attemptBoth'})
    postMessage({codes:code?[code.data]:[],engine:'jsqr'})
  }catch{postMessage({error:true})}
}
