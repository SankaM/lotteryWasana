// zxing-wasm 3.1.9 (MIT: /zxing/LICENSE.txt), ZXing-C++ and jsQR (Apache 2.0: /jsqr-LICENSE.txt).
let zxing
try {
  importScripts('/zxing/reader.js')
  ZXingWASM.prepareZXingModule({overrides:{locateFile:()=>'/zxing/zxing_reader.wasm'}})
  zxing=ZXingWASM
} catch {}
self.onmessage=async ({data:image})=>{
  if(zxing){
    try{
      const codes=await zxing.readBarcodes(image,{formats:['QRCode'],tryHarder:true,tryRotate:true,
        tryInvert:true,tryDownscale:true,maxNumberOfSymbols:2})
      postMessage({codes:codes.map(c=>c.text),engine:'zxing'})
      return
    }catch{zxing=null}
  }
  try{
    if(!self.jsQR)importScripts('/jsqr-1.4.0.min.js')
    const code=jsQR(image.data,image.width,image.height,{inversionAttempts:'attemptBoth'})
    postMessage({codes:code?[code.data]:[],engine:'jsqr'})
  }catch{postMessage({error:true})}
}
