// jsQR 1.4.0 (minified with Terser), Apache 2.0: /jsqr-LICENSE.txt
(() => {
 const dialog=$('liveDialog'), video=$('liveVideo'), note=$('liveNote'), read=$('liveRead'), link=$('boardLink')
 const canvas=document.createElement('canvas'), ctx=canvas.getContext('2d',{willReadFrequently:true})
 let session=0,timer,decoder
 function stop(){
   session++
   clearTimeout(timer)
   video.srcObject?.getTracks().forEach(track=>track.stop())
   video.srcObject=null
   dialog.close()
 }
 $('liveClose').onclick=stop
 dialog.oncancel=stop
 window.addEventListener('pagehide',stop)
 document.addEventListener('visibilitychange',()=>{if(document.hidden&&dialog.open)stop()})
 function frame(limit){
   const k=Math.min(1,limit/Math.max(video.videoWidth,video.videoHeight))
   canvas.width=Math.round(video.videoWidth*k)
   canvas.height=Math.round(video.videoHeight*k)
   ctx.drawImage(video,0,0,canvas.width,canvas.height)
 }
 read.onclick=()=>{
   if(!video.videoWidth){stop();$('camera').click();return}
   frame(1440)
   stop()
   $('reset').click()
   cropAttempted=false
   cv.width=canvas.width;cv.height=canvas.height
   cv.getContext('2d').drawImage(canvas,0,0)
   $('photo').hidden=false;$('drop').hidden=true
   scan(cv,false)
 }
 // Never turn a ticket serial into a play. Only accept named, unambiguous fields.
 function parse(raw){
   if(!raw||raw.length>2048)return
   let url, fields
   try{url=new URL(raw)}catch{}
   if(url){
     if(!/^https?:$/.test(url.protocol)||!/^(www\.)?(nlb|dlb)\.lk$/.test(url.hostname)||url.username||url.password||url.port)return
     url.protocol='https:'
     link.href=url.href;link.hidden=false
     fields=[...url.searchParams]
   }else fields=raw.split(/[\n;|&]/).map(line=>line.trim().split(/\s*[:=]\s*/))
   const data=new Map()
   for(const [key,v] of fields){
     const k=key.toLowerCase().replace(/[ _-]/g,'')
     if(data.has(k))return
     data.set(k,v)
   }
   const field=(...names)=>names.filter(k=>data.has(k)).length===1?data.get(names.find(k=>data.has(k))):undefined
   const name=field('game','lottery','lotteryname'), n=field('draw','drawno','drawnumber')
   const date=field('drawdate','date')?.replaceAll('/','-')
   const values=field('numbers','variabledata','ticketnumbers')
   if(!name||!/^\d{1,5}$/.test(n)||!+n||!values||date&&!/^\d{4}-\d\d-\d\d$/.test(date))return
   const g=gameKeys.find(k=>compactGame(catalogue[k][1].toUpperCase())===compactGame(name.toUpperCase()))
   if(!g||game.value&&game.value!==g||url&&!url.hostname.endsWith(catalogue[g][0].toLowerCase()+'.lk'))return
   const line=[field('letter','character'),field('super','supernumber'),values].filter(Boolean).join(' ')
   const ticket=rowFor(g,line)
   if(ticket)return {g,n:String(+n),date,ticket,line}
 }
 function review({g,n,date,ticket,line}){
   const d=g==='kapruka'?rows.get(n):archive.get(g+':'+n)
   if(!d||date&&resultDay(d)!==date)return false
   game.value=g;game.onchange()
   const select=g==='kapruka'?draw:otherDraw
   select.value=n
   if(select.value!==n||date&&select.selectedOptions[0]?.dataset.date!==date)return false
   stop()
   $('manual').click()
   select.dispatchEvent(new Event('change'))
   if(g==='kapruka'){
     $('letter').value=ticket.tag;$('super').value=ticket.extra
     balls.forEach((b,i)=>b.value=ticket.numbers[i])
     form.oninput()
   }else{
     if(catalogue[g][2].startsWith('sign'))$('sign').value=ticket.tag
     entry.value=[el('tagWrap').hidden?ticket.tag:'',catalogue[g][2]==='super'?ticket.extra:'',...ticket.numbers,catalogue[g][2]!=='super'?ticket.extra:''].filter(Boolean).join(' ')
     entry.dispatchEvent(new Event('input',{bubbles:true}))
   }
   return true
 }
 function loadQR(){
   if(window.jsQR||$('qrLib'))return
   const s=document.createElement('script')
   s.id='qrLib';s.src='/jsqr-1.4.0.min.js';s.onerror=()=>s.remove()
   document.head.append(s)
 }
 async function loop(id){
   if(id!==session)return
   if(video.readyState>=2&&video.videoWidth){
     read.disabled=false
     frame(960)
     let hits=[]
     if(decoder)try{hits=await decoder.detect(canvas)}catch{decoder=null;loadQR()}
     if(id!==session)return
     if(!decoder&&window.jsQR){
       const {width:w,height:h}=canvas
       const qr=jsQR(ctx.getImageData(0,0,w,h).data,w,h,{inversionAttempts:'dontInvert'})
       if(qr)hits=[{format:'qr_code',rawValue:qr.data}]
     }
     const codes=hits.filter(h=>h.format==='qr_code')
     if(codes.length===1){
       const data=parse(codes[0].rawValue)
       if(data&&review(data))return
       note.textContent='මුළු ටිකට් එකම පෙන්වා අංක කියවන්න.'
       if(!link.hidden)return
     }else if(codes.length>1)note.textContent='එක ටිකට් එකක් පමණක් පෙන්වන්න.'
     else if(hits.length)note.textContent='බාර්කෝඩ් එක වෙනුවට QR කේතය පෙන්වන්න.'
   }
   timer=setTimeout(()=>loop(id),320)
 }
 $('openLive').onclick=async()=>{
   const id=++session
   read.disabled=true;read.textContent='අංක කියවන්න'
   link.hidden=true;link.removeAttribute('href')
   note.textContent='QR කේතය හෝ මුළු ටිකට් එක පෙන්වන්න.'
   dialog.showModal()
   try{
     const stream=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'environment'},width:{ideal:1920},height:{ideal:1080}}})
     if(id!==session){stream.getTracks().forEach(t=>t.stop());return}
     video.srcObject=stream
     await video.play()
     if(id!==session)return
     try{
       const formats=await BarcodeDetector.getSupportedFormats()
       decoder=formats.includes('qr_code')?new BarcodeDetector({formats:formats.filter(f=>['qr_code','code_128','ean_13'].includes(f))}):null
     }catch{decoder=null}
     if(!decoder)loadQR()
     loop(id)
   }catch{
     if(id!==session)return
     video.srcObject?.getTracks().forEach(t=>t.stop());video.srcObject=null
     note.textContent='කැමරාවට අවසර දෙන්න හෝ ෆොටෝ එකක් ගන්න.'
     read.disabled=false;read.textContent='ෆොටෝ එකක් ගන්න'
   }
 }
})()
