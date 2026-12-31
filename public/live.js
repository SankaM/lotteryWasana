// jsQR 1.4.0 (minified with Terser), Apache 2.0: /jsqr-LICENSE.txt
(() => {
 const dialog=$('liveDialog'), video=$('liveVideo'), note=$('liveNote'), read=$('liveRead'), link=$('boardLink')
 const canvas=document.createElement('canvas'), ctx=canvas.getContext('2d',{willReadFrequently:true})
 let session=0,timer,decoder
 function stop(){
   session++
   clearTimeout(timer)
   decoder?.shutdown(); decoder=null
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
 function parse(raw,showLink){
   if(!raw||raw.length>2048)return
   // Printed DLB Kapruka: game, draw, date, serial, four balls, letter, super, optional promotions, issuer.
   const kap=raw.trim().toUpperCase().match(/^KAPRUKA\s+(\d{4,5})\s+(\d{4}\/\d{2}\/\d{2})\s+(\d{16})\s+(\d{2}\s+\d{2}\s+\d{2}\s+\d{2})\s+([A-Z])\s+(\d{2})(?:\s+(\d{7})\s+(\d{6})\s+(\d{6}))?\s+WWW\.DLB\.LK$/)
   if(kap){
     const [,n,date,id,main,tag,extra,...bonus]=kap
     if(game.value&&game.value!=='kapruka'||!id.startsWith(n))return
     const ticket=rowFor('kapruka',tag+extra+main)
     if(!ticket||+extra<1||+extra>40||ticket.numbers.some(v=>+v<1||+v>77))return
     return {g:'kapruka',n,date:date.replaceAll('/','-'),ticket,bonus}
   }
   let url, fields
   if(/^https?:/i.test(raw))try{url=new URL(raw)}catch{return}
   if(url){
     if(!/^https?:$/.test(url.protocol)||!/^(www\.)?(nlb|dlb)\.lk$/.test(url.hostname)||url.username||url.password||url.port)return
     url.protocol='https:'
     if(showLink){link.href=url.href;link.hidden=false}
     fields=[...url.searchParams]
   }else fields=raw.split(/[\n;|&]/).map(line=>line.trim().split(/\s*[:=]\s*/))
   const data=new Map()
   for(const [key,v] of fields){
     const k=key.toLowerCase().replace(/[ ._-]/g,'')
     if(data.has(k))return
     data.set(k,v)
   }
   const field=(...names)=>names.filter(k=>data.has(k)).length===1?data.get(names.find(k=>data.has(k))):undefined
   const name=field('game','lottery','lotteryname'), n=field('draw','drawno','drawnumber')
   const date=field('drawdate','date')?.replaceAll('/','-')
   const values=field('numbers','variabledata','ticketnumbers')
   if(!name||!/[a-z]/i.test(name)||!/^\d{1,5}$/.test(n)||!+n||!values||date&&!/^\d{4}-\d\d-\d\d$/.test(date))return
   const g=gameKeys.find(k=>compactGame(catalogue[k][1].toUpperCase())===compactGame(name.toUpperCase()))
   if(!g||game.value&&game.value!==g||url&&!url.hostname.endsWith(catalogue[g][0].toLowerCase()+'.lk'))return
   const line=[field('letter','character'),field('super','supernumber'),values].filter(Boolean).join(' ')
   const ticket=rowFor(g,line)
   if(ticket)return {g,n:String(+n),date,ticket,line}
 }
 function showScannedResult({g,n,date,ticket,bonus}){
   const d=g==='kapruka'?rows.get(n):archive.get(g+':'+n)
   if(!d||date&&resultDay(d)!==date)return false
   const winning=g==='kapruka'?{game:g,draw:n,tag:d.letter,extra:pad(d.superNo),numbers:d.balls.map(pad)}:d
   if(TicketPrizes.evaluate(winning,ticket).kind==='invalid')return false
   const previous=game.value
   game.value=g;setMode()
   const select=g==='kapruka'?draw:otherDraw
   select.value=n
   if(select.value!==n||select.selectedOptions[0]?.dataset.date!==resultDay(d)){
     game.value=previous;setMode()
     return false
   }
   stop()
   stopBusy()
   msg.textContent=''
   $('details').hidden=true
   select.dispatchEvent(new Event('change'))
   if(g==='kapruka'){
     $('letter').value=ticket.tag;$('super').value=ticket.extra
     balls.forEach((b,i)=>b.value=ticket.numbers[i])
     if(bonus?.[0]&&!$('special').hidden)serial.forEach((field,i)=>field.value=bonus[i])
     form.oninput()
     showResult(true)
   }else{
     fillTicketRow(g,ticket)
     entry.dispatchEvent(new Event('input',{bubbles:true}))
     checkOther(d,ticket,true)
   }
   return true
 }
 function openReader(){
   let worker, pending, native
   function shutdown(){
     worker?.terminate()
     worker=null
     pending?.(null)
   }
   try{
     worker=new Worker('/qr-worker.js?v=2')
     worker.onerror=shutdown
     worker.onmessage=({data})=>data.error?shutdown():pending?.(data.codes)
   }catch{}
   async function decode(source,enhance=false){
     if(worker){
       const image=source.getContext('2d').getImageData(0,0,source.width,source.height)
       const codes=await new Promise(resolve=>{
         const timeout=setTimeout(shutdown,5500)
         pending=result=>{clearTimeout(timeout);pending=null;resolve(result)}
         try{worker.postMessage({image,enhance},[image.data.buffer])}catch{shutdown()}
       })
       if(codes)return codes
     }
     if(!window.BarcodeDetector)throw Error('QR unavailable')
     native??=new BarcodeDetector({formats:['qr_code']})
     return (await native.detect(source)).map(c=>c.rawValue)
   }
   return {decode,shutdown}
 }
 window.readPhotoQR=async (source,current)=>{
   const reader=openReader()
   try{
     const codes=await reader.decode(source,true)
     if(!current()||codes.length!==1)return false
     const data=parse(codes[0],false)
     if(data){
       await ready
       if(current())return showScannedResult(data)
     }
   }catch{}finally{reader.shutdown()}
   return false
 }
 const hint='QR කේතය කැමරාවට පෙන්වන්න.'
 async function loop(id,step=0){
   if(id!==session)return
   if(video.readyState>=2&&video.videoWidth){
     read.disabled=false
     try{
       // Alternate a quick preview with higher resolution for small printed codes.
       frame(step%3===2?1920:1080)
       const codes=await decoder.decode(canvas,step%3===2)
       if(id!==session)return
       if(codes.length===1){
         link.hidden=true;link.removeAttribute('href')
         const data=parse(codes[0],true)
         if(data&&showScannedResult(data))return
         note.textContent=!link.hidden?'QR කේතය කියෙව්වා. නිල ප්‍රතිඵල බලන්න.':'QR කේතය කියෙව්වා. අංක කියවන්න මුළු ටිකට් එකම පෙන්වන්න.'
       }else{
         link.hidden=true;link.removeAttribute('href')
         note.textContent=codes.length>1?'එක ටිකට් එකක් පමණක් පෙන්වන්න.':step<22?hint:'QR කේතය ළං කරන්න හෝ මුළු ටිකට් එක පෙන්වා අංක කියවන්න.'
       }
     }catch{
       if(id!==session)return
       note.textContent='QR කියවිය නොහැකියි. මුළු ටිකට් එක පෙන්වා අංක කියවන්න.'
     }
   }
   if(id===session)timer=setTimeout(()=>loop(id,step+1),100)
 }
 $('openLive').onclick=async()=>{
   const id=++session
   read.disabled=true;read.textContent='අංක කියවන්න'
   link.hidden=true;link.removeAttribute('href')
   note.textContent=hint
   dialog.showModal()
   decoder=openReader()
   try{
     const stream=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:'environment'},width:{ideal:1920},height:{ideal:1080}}})
     if(id!==session){stream.getTracks().forEach(t=>t.stop());return}
     video.srcObject=stream
     await video.play()
     if(id!==session)return
     const track=stream.getVideoTracks()[0]
     try{
       if(track.getCapabilities?.().focusMode?.includes('continuous'))
         track.applyConstraints({advanced:[{focusMode:'continuous'}]}).catch(()=>{})
     }catch{}
     loop(id)
   }catch{
     if(id!==session)return
     decoder?.shutdown()
     video.srcObject?.getTracks().forEach(t=>t.stop());video.srcObject=null
     note.textContent='කැමරාවට අවසර දෙන්න හෝ ෆොටෝ එකක් ගන්න.'
     read.disabled=false;read.textContent='ෆොටෝ එකක් ගන්න'
   }
 }
})()
