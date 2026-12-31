const $=s=>document.getElementById(s),draw=$('draw'),form=$('ticket'),out=$('answer'),msg=$('status'),cv=$('canvas'),box=$('box'),rows=new Map()
const pad=n=>String(n).padStart(2,'0')
function fields(id,names){
 return names.map((name,i)=>{
 let input=document.createElement('input')
 input.inputMode='numeric';input.setAttribute('aria-label',name)
 input.placeholder=id==='numbers'?'–':name
 input.maxLength=id==='numbers'?2:i?6:7
 input.pattern=id==='numbers'?'[0-9]{1,2}':'[0-9]{'+input.maxLength+'}'
 input.required=id==='numbers';$(id).append(input);return input
 })
}
const balls=fields('numbers',['First','Second','Third','Fourth']),serial=fields('serials',['Car','Bike','Cash'])
function populate(data){
 let current=draw.value
 for(const d of data){
  if(d.game&&d.game!=='kapruka')continue
  if(!rows.has(d.draw)||!d.archive)rows.set(d.draw,d)
 }
 draw.length=1
 for(let d of [...rows.values()].sort((a,b)=>b.draw-a.draw))draw.add(new Option('#'+d.draw+' · '+d.date,d.draw))
 draw.value=current
}
const kapReady=fetch('/draws.json',{signal:globalThis.AbortSignal?.timeout?.(10000)}).then(r=>r.json()).then(populate).catch(()=>{})
const ready=kapReady.then(async()=>{
 try{addDraws(await (await fetch('/archive.json')).json())}catch{el('coverage').textContent='Archive unavailable. Check the board before discarding your ticket.'}
})
const allLatest=ready.then(async()=>{
 try{addDraws(await (await fetch('/.netlify/functions/lotteries',{signal:globalThis.AbortSignal?.timeout?.(15500)})).json())}catch{}
})
const refreshed=ready.then(async()=>{
 $('feed').textContent='Checking for newer draws…'
 try{
 let a=await (await fetch('/.netlify/functions/results',{signal:globalThis.AbortSignal?.timeout?.(15000)})).json()
 if(!a.length)throw Error()
 populate(a);$('feed').textContent='Latest DLB result fetched · #'+a[0].draw
 }catch{$('feed').textContent='DLB feed unavailable. Check the date against the archive.'}
})
function changeDraw(){
 $('special').hidden=draw.value!=='2567'
 serial.forEach(i=>{i.value='';i.disabled=$('special').hidden})
 out.hidden=true
}
draw.onchange=changeDraw
form.oninput=()=>{out.hidden=true;balls[0].setCustomValidity('');$('super').setCustomValidity('')}
function prize(d,n,l,s){
 if(!['2566','2567'].includes(d.draw))return null
 let x=d.draw==='2567'
 if(n===4)return l&&s?(x?418917834.60:418548343):l||s?10000000:2000000
 if(n===3)return l?200000:4000
 if(n===2&&l)return 2000
 if(n===2||n===1&&l)return x?500:200
 return n||l||s?x?100:40:0
}
function showResult(auto=false){
 const d=rows.get(draw.value),a=balls.map(i=>+i.value),sn=+$('super').value
 if(!d)return

 let l=d.letter===$('letter').value.toUpperCase(),s=d.superNo===sn,h=d.balls.map(b=>a.includes(b)),n=h.filter(Boolean).length
 const p=prize(d,n,l,s)
 out.replaceChildren()
 out.dataset.result=p===null?'unknown':p?'win':'loss'
 const mascot=document.createElement('div');mascot.className='mascot';mascot.setAttribute('aria-hidden','true');mascot.textContent=p===0?'•　• ︵':'•　• ◡';out.append(mascot)
 const line=(value,tag='div')=>{let el=document.createElement(tag);el.textContent=value;out.append(el);return el}
 game.value='kapruka';setMode();line('Kapruka #'+d.draw+' · '+d.date,'small')
 line(p===null?'Matches only':p?'Rs. '+p.toLocaleString('en-US',{maximumFractionDigits:2}):'No main draw prize','strong')
 line('Your ticket','small');const own=line('');own.className='balls';[$('letter').value.toUpperCase(),pad(sn),...a.map(pad)].forEach((v,i)=>{const b=document.createElement('span');b.textContent=v;if(i===0?l:i===1?s:d.balls.includes(a[i-2]))b.className='hit';own.append(b)})
 line('Winning numbers','small')
 let strip=line('');strip.className='balls'
 ;[d.letter,pad(d.superNo),...d.balls.map(pad)].forEach((v,i)=>{let b=document.createElement('span');b.textContent=v;if([l,s,...h][i])b.className='hit';strip.append(b)})

 if(p===null)line('Verify prizes with DLB.','p')
 if(d.draw==='2567'){
 line('Christmas prizes','h4')
 if(serial.some(i=>!i.value))line('Missing codes are unchecked. Add them in ticket details.','small')
 ;['5132102','179623','296490'].forEach((w,i)=>line(serial[i].placeholder+' '+w+' · '+(!serial[i].value?'Unchecked':serial[i].value===w?'Match!':'No match')))
 }
 if(auto)line('Confirm scanned digits.','small')
 out.hidden=false
 $('manual').textContent='Edit numbers'
 out.scrollIntoView({block:'nearest',behavior:'smooth'})
}
form.onsubmit=e=>{
 e.preventDefault()
 const d=rows.get(draw.value),a=balls.map(i=>+i.value),sn=+$('super').value
 if(!d)return
 if(sn<1||sn>40)$('super').setCustomValidity('Use a super number from 1 to 40.')
 if(new Set(a).size!==4||a.some(x=>x<1||x>77))balls[0].setCustomValidity('Enter four different numbers from 1 to 77.')
 if(!form.reportValidity())return
 msg.textContent=''
 showResult()
}
let worker,version=0,start,active=null
function stopBusy(){
 if(active)clearInterval(active.tick)
 active=null
 msg.classList.remove('busy')
 $('photo').classList.remove('busy')
 $('manual').hidden=false
 $('check').disabled=false
 form.inert=false
}
function busy(label,seconds){
 stopBusy()
 const began=Date.now(),id=version
 const update=()=>{
  const elapsed=Math.floor((Date.now()-began)/1000)
  if(id!==version)return
  if(elapsed>=seconds){failScan(id,'This is taking too long. Try again or choose a smaller JPEG.');return}
  msg.textContent=elapsed<8?'Reading…':active.label
 }
 active={label,tick:setInterval(update,1000)}
 msg.classList.add('busy')
 $('photo').classList.add('busy')
 $('manual').hidden=true
 $('check').disabled=true
 form.inert=true
 update()
 msg.scrollIntoView({block:'nearest'})
}
function failScan(id,reason){
 if(version!==id)return
 version++
 release()
 stopBusy()
 msg.textContent=reason
 $('retry').hidden=$('photo').hidden
 msg.scrollIntoView({block:'nearest'})
}
function release(){
 const old=worker;worker=null
 if(old)old.then(w=>w.terminate()).catch(()=>{})
}
function engine(){
 if(worker)return worker
 const current=Tesseract.createWorker('eng',1,{
 workerPath:'/worker.min.js',langPath:location.origin,corePath:'/tesseract-core-lstm.wasm.js',
 workerBlobURL:false,cacheMethod:'none',
 logger:m=>{
 if(!active||worker!==current)return
 if(m.status==='recognizing text')active.label='Reading ticket · '+Math.round(100*m.progress)+'%'
 else if(m.status.includes('language'))active.label='Loading number recognition…'
 else active.label='Preparing scanner…'
 },errorHandler:()=>{if(worker===current&&active)failScan(version,'The scanner could not load. Check your connection and retry.')}
 })
 worker=current
 return worker
}
let selection=null, cropAttempted=false, savedCrop=null
function unreadable(reason){
 stopBusy()
 if(!cropAttempted&&!$('photo').hidden)openCrop()
 else{
   msg.dataset.kind='retake'
   setCrop(false)
   msg.textContent='Can’t read this ticket'
   $('retry').hidden=true
 }
}
function openCrop(){
 delete msg.dataset.kind
 msg.textContent='Fit the ticket'
 setCrop(true)
 if(savedCrop)paintCrop(savedCrop)
}
$('recrop').onclick=openCrop
const cropActions=document.createElement('div');cropActions.className='row';cropActions.innerHTML='<button type="button" id="applyCrop" disabled>Crop & scan</button><button type="button" id="skipCrop">Full photo</button>';$('hint').after(cropActions);cropActions.hidden=true;
$('skipCrop').onclick=()=>{cropAttempted=true;scan(cv,false)};
function paintCrop(rect){
 selection=rect
 box.hidden=!rect
 $('applyCrop').disabled=!rect
 if(rect)rect.forEach((v,i)=>box.style[['left','top','width','height'][i]]=v*100+'%')
}
$('applyCrop').onclick=()=>{
 if(!selection||active)return
 savedCrop=selection.slice()
 const [x,y,w,h]=selection
 const pic=document.createElement('canvas')
 const left=Math.round(x*cv.width),top=Math.round(y*cv.height)
 pic.width=Math.max(1,Math.round((x+w)*cv.width)-left)
 pic.height=Math.max(1,Math.round((y+h)*cv.height)-top)
 pic.getContext('2d').drawImage(cv,-left,-top)
 cropAttempted=true
 scan(pic,false)
}
function setCrop(on){
 start=null
 cropActions.hidden=!on
 cv.classList.toggle('cropping',on)
 $('hint').hidden=true
 paintCrop(on?[.08,.08,.84,.84]:null)
}
$('crop').onclick=()=>{savedCrop=null;setCrop(true)}
$('rotate').onclick=()=>{
 if(active)return
 const ctx=cv.getContext('2d'),pic=turn(ctx.getImageData(0,0,cv.width,cv.height))
 cv.width=pic.width;cv.height=pic.height
 ctx.putImageData(new ImageData(new Uint8ClampedArray(pic.data.buffer),pic.width,pic.height),0,0)
 if(selection){const [x,y,w,h]=selection;paintCrop([y,Math.max(0,1-x-w),h,w]);savedCrop=selection.slice()}
 else openCrop()
}
function clear(){
 delete msg.dataset.kind
 setCrop(false);other.reset();entry.setCustomValidity('');game.value=chosen;setMode()
 if(active)release();stopBusy();$('retry').hidden=true;version++;out.replaceChildren();$('details').hidden=true;$('manual').textContent='Type numbers';$('manual').hidden=false;form.inert=false;form.reset();form.oninput();changeDraw();msg.textContent='';$('check').disabled=false
}
$('reset').onclick=$('remove').onclick=()=>{savedCrop=null;clear();cv.width=1;cv.height=1;$('photo').hidden=true;$('drop').hidden=$('manual').hidden=false;box.hidden=true}
$('manual').onclick=()=>{
 out.hidden=true;delete msg.dataset.kind;msg.textContent=''
 setMode();$('details').hidden=false
 if(!game.value){msg.textContent='Choose a lottery';game.focus();game.scrollIntoView({block:'center'});return}
 ;$('details').scrollIntoView({behavior:'smooth'})
}
let chosen=''
game.onchange=()=>{
 chosen=game.value
 const detailsOpen=!$('details').hidden
 const img=!$('photo').hidden
 clear();setMode()
 if(detailsOpen||!img){$('details').hidden=!detailsOpen;return}
 if(img)scan(cv,false)
}
setMode()
$('choose').onclick=$('replace').onclick=()=>$('file').click()
$('retake').onclick=$('camera').onclick=()=>$('capture').click()
$('retry').onclick=()=>scan(cv,false)
$('capture').onchange=$('file').onchange=async e=>{
 const input=e.target,f=input.files[0]
 if(!f)return
 $('reset').click()
 cropAttempted=false;
 if(f.size>15*1024*1024){msg.textContent='Choose an image under 15 MB.';input.value='';return}
 const id=version
 busy('Opening your photo…',18)
 let url
 try{
 const img=new Image()
 url=URL.createObjectURL(f)
 await new Promise((resolve,reject)=>{img.onload=resolve;img.onerror=reject;img.src=url})
 if(id!==version)return
 const k=Math.min(3,1440/Math.max(img.naturalWidth,img.naturalHeight))
 cv.width=Math.max(1,Math.round(img.naturalWidth*k));cv.height=Math.max(1,Math.round(img.naturalHeight*k))
 cv.getContext('2d').drawImage(img,0,0,cv.width,cv.height)
 $('photo').hidden=false;$('drop').hidden=true
 stopBusy()
 await scan(cv,false)
 }catch{failScan(id,'Could not open this image. Try a JPEG, PNG or screenshot.')}
 finally{if(url)URL.revokeObjectURL(url);if(input.files[0]===f)input.value=''}
}
async function scan(image,crop){
 const prev=draw.value;clear();if(crop){draw.value=prev;changeDraw()}
 let id=version
 busy('Preparing scanner…',55)
 try{
 if(!window.Tesseract){
   await new Promise((resolve,reject)=>{
    const script=document.createElement('script')
    script.src='/tesseract.min.js'
    script.onload=resolve;script.onerror=reject
    document.head.appendChild(script)
   })
 }
 if(id!==version)return
 const w=await engine()
 if(id!==version)return
 active.label='Reading your ticket…'
 await w.setParameters({tessedit_pageseg_mode:crop?'7':'11',tessedit_char_whitelist:'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789() /-'})
 if((!game.value||['kapruka','mega-power'].includes(game.value))&&!crop&&typeof readLayout==="function"&&Math.min(image.width,image.height)>400&&image.width<image.height*2.1){
 const detectedRow=await readLayout(image,w,id)
 if(version!==id)return
 if(detectedRow){
 const {letter,sn,a,code}=detectedRow
 await ready
 if(!rows.has(code))await refreshed
 if(version!==id)return
 const mega=archive.get('mega-power:'+code)
 if(mega&&game.value!=='kapruka'&&(game.value==='mega-power'||!rows.has(code))){
 handleMatch(mega,{tag:letter,extra:sn,numbers:a});return
 }
 if(rows.has(code)&&game.value!=='mega-power'&&(!mega||game.value==='kapruka')){
 draw.value=code;changeDraw();$('letter').value=letter;$('super').value=sn;balls.forEach((b,i)=>b.value=a[i])
 msg.textContent='';showResult(true);return
 }
 }
 await w.setParameters({tessedit_pageseg_mode:'11',tessedit_char_whitelist:'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789() /-'})
 }
 const {data}=await w.recognize(image,{}, {text:true,blocks:true})
 const {text,blocks}=data
 if(id!==version)return
 active.label='Checking draw results…';await ready
 if(!crop){
 let state=scanGames(data)
 if(state!==true&&game.value&&game.value!=='kapruka'){
 await allLatest
 if(version!==id)return
 state=scanGames(data)
 }
 if(state===true)return
 if(state){unreadable(state);return}
 }
 if(game.value&&game.value!=='kapruka'){
 if(crop&&rowFor(game.value,text.trim(),el('sign').value))entry.value=text.trim()
 unreadable('Could not verify the draw and ticket numbers.');return
 }
 if(!rows.size)await refreshed
 if(id!==version)return
 if(!rows.size){failScan(id,'Draw results are unavailable. Check your connection and try again.');return}
 const lines=(blocks||[]).flatMap(b=>b.paragraphs.flatMap(p=>p.lines))
 const words=lines.flatMap(l=>l.words)
 const detected=[...text.matchAll(/(?:^|[^0-9])([2-9]\d{3})(?!\d)/g)].map(x=>x[1]).filter(x=>!/^20\d\d$/.test(x))
 if(!crop&&(detected.some(x=>!rows.has(x))||!detected.length&&/20\d\d[/-]/.test(text)))await refreshed
 if(id!==version)return
 const ids=detected.filter(x=>rows.has(x))
 const dates=[...text.matchAll(/\b(20\d\d)[/ -](\d\d)[/ -](\d\d)\b/g)].map(m=>m[1]+'-'+('JanFebMarAprMayJunJulAugSepOctNovDec'.slice((+m[2]-1)*3,+m[2]*3))+'-'+m[3])
 const dateIds=[...rows.values()].filter(d=>dates.includes(d.date)).map(d=>d.draw)
 const unique=new Set([...ids,...dateIds])
 if(!crop&&unique.size===1){draw.value=[...unique][0];changeDraw()}
 // Sparse text recognition may split the six printed fields into separate lines.
 const candidates=lines.map(line=>({text:line.text.trim(),words:line.words}))
 const tokens=words.filter(w=>/^(?:[A-Z]|\(?\d{2}\)?)$/.test(w.text))
 for(const first of tokens.filter(w=>/^[A-Z]$/.test(w.text))){
  const center=w=>(w.bbox.y0+w.bbox.y1)/2
  const height=first.bbox.y1-first.bbox.y0
  const next=tokens.filter(w=>w.bbox.x0>=first.bbox.x1&&Math.abs(center(w)-center(first))<height*.65).sort((a,b)=>a.bbox.x0-b.bbox.x0)
  if(next.length!==5||next.some((w,i)=>w.bbox.x0-(i?next[i-1]:first).bbox.x1>height*4))continue
  const group=[first,...next]
  if(!candidates.some(c=>c.words.includes(first)&&c.words.length>=6))candidates.push({text:group.map(w=>w.text).join(' '),words:group})
 }
 const matches=[]
 for(const {text:line} of candidates){
 const m=line.trim().match(/^([A-Z])\s*\(?\s*(\d\d)\s*\)?\s*(\d\d)\s*(\d\d)\s*(\d\d)\s*(\d\d)$/)
 if(m)matches.push(m)
 }
 const retry=reason=>unreadable(reason)
 if(matches.length!==1||ids.length>1||unique.size>1||dates.length>1){
 retry(matches.length>1||ids.length>1?'More than one ticket may be visible.':'Couldn’t read a complete ticket.')
 return
 }
 const [raw,l,s,...a]=matches[0]
 $('letter').value=l;$('super').value=s;balls.forEach((b,i)=>b.value=a[i])
 if(!draw.value){retry('Draw missing or unavailable.');return}
 const d=rows.get(draw.value)
 if(!game.value&&archive.has('mega-power:'+draw.value)){retry('Select Kapruka or Mega Power to confirm the game.');return}
 if(!crop&&(dates.some(t=>t!==d.date)||detected.some(t=>t!==d.draw))){retry('Conflicting draw details.');return}
 if(+s<1||+s>40||a.some((b,i)=>+b<1||+b>77||(i&&+b<=+a[i-1]))){
 retry('Some numbers look incorrect.');return
 }
 const row=candidates.find(t=>t.text===raw)
 const keyWords=[...(row?.words||[]),...words.filter(w=>w.text===d.draw||/^20\d\d[/ -]/.test(w.text))]
 if(!row||keyWords.some(w=>w.confidence<55)||(!crop&&!words.some(w=>w.text===d.draw||w.text.match(/^20\d\d[/ -]\d\d[/ -]\d\d$/)))){
 retry('Some digits are unclear.');return
 }
 if(!crop&&d.draw==='2567'){
 const codes=text.match(/(?:^|\s)(\d{7})\s+(\d{6})\s+(\d{6})(?=\s|$)/)
 if(codes&&codes.slice(1).every(n=>words.some(w=>w.text===n&&w.confidence>=80)))serial.forEach((el,i)=>el.value=codes[i+1])
 }
 msg.textContent=''
 showResult(true)
 }catch{if(id===version)unreadable('The scan failed.')}
 finally{if(id===version){stopBusy();if(msg.textContent)msg.scrollIntoView({block:'nearest'})}}
}
function point(e){let r=cv.getBoundingClientRect();return [Math.min(1,Math.max(0,(e.clientX-r.left)/r.width)),Math.min(1,Math.max(0,(e.clientY-r.top)/r.height))]}
cv.onpointerdown=e=>{
 if(active||start||!selection||!cv.classList.contains('cropping'))return
 const [x,y,w,h]=selection,[a,b]=point(e),r=cv.getBoundingClientRect()
 const corner=[x,x+w].find(u=>Math.abs(u-a)*r.width<Math.min(22,w*r.width*.35))
 const edge=[y,y+h].find(v=>Math.abs(v-b)*r.height<Math.min(22,h*r.height*.35))
 const resize=corner!==undefined&&edge!==undefined
 const move=!resize&&a>=x&&a<=x+w&&b>=y&&b<=y+h
 cv.setPointerCapture(e.pointerId)
 start={id:e.pointerId,old:selection,move,a,b,x:resize?(corner===x?x+w:x):a,y:resize?(edge===y?y+h:y):b}
}
function updateBox(e){
 if(!start||e.pointerId!==start.id)return
 const [a,b]=point(e),{x,y,old,move}=start
 const r=cv.getBoundingClientRect()
 if(Math.hypot((a-start.a)*r.width,(b-start.b)*r.height)<3){paintCrop(old);return}
 if(move){
  const [u,v,w,h]=old
  paintCrop([Math.max(0,Math.min(1-w,u+a-start.a)),Math.max(0,Math.min(1-h,v+b-start.b)),w,h])
 }else if(Math.abs(x-a)*r.width>=18&&Math.abs(y-b)*r.height>=18){
  paintCrop([Math.min(x,a),Math.min(y,b),Math.abs(x-a),Math.abs(y-b)])
 }
}
cv.onpointermove=updateBox
cv.onpointercancel=e=>{if(start?.id===e.pointerId){paintCrop(start.old);start=null}}
cv.onpointerup=e=>{if(start?.id===e.pointerId){updateBox(e);start=null}}
cv.onlostpointercapture=cv.onpointercancel
msg.textContent=''
$('camera').disabled=$('choose').disabled=false


;(()=>{
const arts={"scan":"<svg class=\"toon\" viewBox=\"0 0 180 145\" aria-hidden=\"true\"><ellipse cx=\"90\" cy=\"131\" rx=\"47\" ry=\"7\" fill=\"#000\" opacity=\".1\"/><g class=\"toon-body\" stroke=\"#37483a\" stroke-width=\"3\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><rect x=\"48\" y=\"35\" width=\"84\" height=\"73\" rx=\"24\" fill=\"#84b5f4\"/><rect x=\"59\" y=\"50\" width=\"62\" height=\"38\" rx=\"15\" fill=\"#344b76\"/><circle cx=\"76\" cy=\"68\" r=\"6\" fill=\"#c3ffda\"/><circle cx=\"104\" cy=\"68\" r=\"6\" fill=\"#c3ffda\"/><path d=\"M90 35V20\"/><circle cx=\"90\" cy=\"17\" r=\"7\" fill=\"#ffc95b\"/><rect x=\"25\" y=\"106\" width=\"130\" height=\"25\" rx=\"7\" fill=\"white\"/><path class=\"beam\" d=\"M38 118H142\" stroke=\"#39bb99\" stroke-width=\"4\"/></g><path class=\"spark\" d=\"M24 16V34M15 25H33M151 13V31M142 22H160\" stroke=\"#e3aa38\" stroke-width=\"4\" stroke-linecap=\"round\"/></svg>","win":"<svg class=\"toon\" viewBox=\"0 0 180 145\" aria-hidden=\"true\"><ellipse cx=\"90\" cy=\"131\" rx=\"47\" ry=\"7\" fill=\"#000\" opacity=\".1\"/><g class=\"toon-body\" stroke=\"#37483a\" stroke-width=\"3\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M48 25H132V48Q112 57 132 66V105H48V66Q68 57 48 48Z\" fill=\"#ffdc64\"/><path class=\"arms\" d=\"M48 78Q20 64 25 48M132 78Q158 64 154 48M70 105L63 123M110 105L117 123\" stroke-width=\"5\" fill=\"none\"/><path d=\"M62 63Q72 49 82 63M98 63Q108 49 118 63\" fill=\"none\" stroke-width=\"4\"/><path d=\"M77 78Q90 100 103 78Z\" fill=\"#37483a\"/><circle cx=\"62\" cy=\"76\" r=\"5\" fill=\"#f29a85\" stroke=\"none\"/><circle cx=\"118\" cy=\"76\" r=\"5\" fill=\"#f29a85\" stroke=\"none\"/></g><path class=\"spark\" d=\"M24 16V34M15 25H33M151 13V31M142 22H160\" stroke=\"#e3aa38\" stroke-width=\"4\" stroke-linecap=\"round\"/></svg>","loss":"<svg class=\"toon\" viewBox=\"0 0 180 145\" aria-hidden=\"true\"><ellipse cx=\"90\" cy=\"131\" rx=\"47\" ry=\"7\" fill=\"#000\" opacity=\".1\"/><g class=\"toon-body\" stroke=\"#37483a\" stroke-width=\"3\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M48 25H132V48Q112 57 132 66V105H48V66Q68 57 48 48Z\" fill=\"#bfa6ee\"/><path class=\"arms\" d=\"M48 78L31 99M132 78L149 99M70 105L63 123M110 105L117 123\" stroke-width=\"5\" fill=\"none\"/><ellipse cx=\"72\" cy=\"59\" rx=\"6\" ry=\"9\" fill=\"#37483a\"/><ellipse cx=\"108\" cy=\"59\" rx=\"6\" ry=\"9\" fill=\"#37483a\"/><path d=\"M80 82Q90 88 100 82\" fill=\"none\"/><circle cx=\"62\" cy=\"76\" r=\"5\" fill=\"#f29a85\" stroke=\"none\"/><circle cx=\"118\" cy=\"76\" r=\"5\" fill=\"#f29a85\" stroke=\"none\"/></g><path class=\"spark\" d=\"M24 16V34M15 25H33M151 13V31M142 22H160\" stroke=\"#e3aa38\" stroke-width=\"4\" stroke-linecap=\"round\"/></svg>","review":"<svg class=\"toon\" viewBox=\"0 0 180 145\" aria-hidden=\"true\"><ellipse cx=\"90\" cy=\"131\" rx=\"47\" ry=\"7\" fill=\"#000\" opacity=\".1\"/><g class=\"toon-body\" stroke=\"#37483a\" stroke-width=\"3\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M48 25H132V48Q112 57 132 66V105H48V66Q68 57 48 48Z\" fill=\"#9adcff\"/><path class=\"arms\" d=\"M48 78Q20 64 25 48M132 78Q158 64 154 48M70 105L63 123M110 105L117 123\" stroke-width=\"5\" fill=\"none\"/><ellipse cx=\"72\" cy=\"59\" rx=\"6\" ry=\"9\" fill=\"#37483a\"/><ellipse cx=\"108\" cy=\"59\" rx=\"6\" ry=\"9\" fill=\"#37483a\"/><path d=\"M77 78Q90 100 103 78Z\" fill=\"#37483a\"/><circle cx=\"62\" cy=\"76\" r=\"5\" fill=\"#f29a85\" stroke=\"none\"/><circle cx=\"118\" cy=\"76\" r=\"5\" fill=\"#f29a85\" stroke=\"none\"/><g fill=\"none\"><circle cx=\"72\" cy=\"59\" r=\"14\"/><circle cx=\"108\" cy=\"59\" r=\"14\"/><path d=\"M86 58h8\"/></g></g><path class=\"spark\" d=\"M24 16V34M15 25H33M151 13V31M142 22H160\" stroke=\"#e3aa38\" stroke-width=\"4\" stroke-linecap=\"round\"/></svg>","retake":"<svg class=\"toon\" viewBox=\"0 0 180 145\" aria-hidden=\"true\"><ellipse cx=\"90\" cy=\"131\" rx=\"47\" ry=\"7\" fill=\"#000\" opacity=\".1\"/><g class=\"toon-body\" stroke=\"#37483a\" stroke-width=\"3\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M48 25H132V48Q112 57 132 66V105H48V66Q68 57 48 48Z\" fill=\"#ffac85\"/><path class=\"arms\" d=\"M48 78Q20 64 25 48M132 78Q158 64 154 48M70 105L63 123M110 105L117 123\" stroke-width=\"5\" fill=\"none\"/><path d=\"M65 53l13 12m0-12L65 65m36-12 13 12m0-12-13 12\" stroke-width=\"5\"/><ellipse cx=\"90\" cy=\"82\" rx=\"7\" ry=\"9\" fill=\"#37483a\"/><circle cx=\"62\" cy=\"76\" r=\"5\" fill=\"#f29a85\" stroke=\"none\"/><circle cx=\"118\" cy=\"76\" r=\"5\" fill=\"#f29a85\" stroke=\"none\"/></g><path class=\"spark\" d=\"M24 16V34M15 25H33M151 13V31M142 22H160\" stroke=\"#e3aa38\" stroke-width=\"4\" stroke-linecap=\"round\"/></svg>","manual":"<svg class=\"toon\" viewBox=\"0 0 180 145\" aria-hidden=\"true\"><ellipse cx=\"90\" cy=\"131\" rx=\"47\" ry=\"7\" fill=\"#000\" opacity=\".1\"/><g class=\"toon-body\" stroke=\"#37483a\" stroke-width=\"3\" stroke-linecap=\"round\" stroke-linejoin=\"round\"><path d=\"M48 25H132V48Q112 57 132 66V105H48V66Q68 57 48 48Z\" fill=\"#92e4ba\"/><path class=\"arms\" d=\"M48 78Q20 64 25 48M132 78Q158 64 154 48M70 105L63 123M110 105L117 123\" stroke-width=\"5\" fill=\"none\"/><ellipse cx=\"72\" cy=\"59\" rx=\"6\" ry=\"9\" fill=\"#37483a\"/><ellipse cx=\"108\" cy=\"59\" rx=\"6\" ry=\"9\" fill=\"#37483a\"/><path d=\"M77 78Q90 100 103 78Z\" fill=\"#37483a\"/><circle cx=\"62\" cy=\"76\" r=\"5\" fill=\"#f29a85\" stroke=\"none\"/><circle cx=\"118\" cy=\"76\" r=\"5\" fill=\"#f29a85\" stroke=\"none\"/><g transform=\"rotate(23 153 48)\"><rect x=\"146\" y=\"9\" width=\"14\" height=\"55\" rx=\"4\" fill=\"#ffd658\"/><path d=\"M146 64l7 14 7-14Z\" fill=\"#fff\"/><path d=\"M146 20h14\"/></g></g><path class=\"spark\" d=\"M24 16V34M15 25H33M151 13V31M142 22H160\" stroke=\"#e3aa38\" stroke-width=\"4\" stroke-linecap=\"round\"/></svg>"};
 const details=$('details'), photo=$('photo')
 let last=''
 function sync(){
   let state='home'
   if(msg.classList.contains('busy')) state='scan'
   else if(!out.hidden && out.textContent.trim()){
     state=['win','loss'].includes(out.dataset.result)?out.dataset.result:'review'
   }else if(msg.dataset.kind==='retake') state='retake'
   else if(!details.hidden) state='manual'
   else if(!photo.hidden) state='crop'
   if(state!==last){
     document.body.dataset.screen=state
     const art=$('scene')
     art.innerHTML=({scan:arts.scan,retake:arts.retake,manual:arts.manual,crop:arts.scan})[state]||''
     art.hidden=!art.firstChild
     last=state
     window.scrollTo(0,0)
   }
   if(['win','loss','review'].includes(state)&&!out.querySelector('.toon')){
     out.insertAdjacentHTML('afterbegin',arts[state])
     if(state==='win')for(let i=0;i<24;i++){
       const f=document.createElement('i')
       f.className='confetti'
       f.style.cssText='left:'+((i*37)%100)+'%;background:'+['#e77585','#73b995','#8a8bea','#eda42c'][i%4]+';animation-delay:'+(i%6)*.08+'s'
       out.append(f)
     }
     const b=document.createElement('button')
     b.className='primary'
     b.textContent='Scan another'
     b.onclick=()=>$('reset').click()
     out.append(b)
   }
 }
 new MutationObserver(sync).observe(document.querySelector('main'),{subtree:true,childList:true,attributes:true,attributeFilter:['hidden','class','data-result','data-kind']})
 sync()
})()

// Some mobile browsers suppress the first synthetic click after a canvas drag.
// Handle short taps once and leave scrolling, keyboard and mouse clicks native.
for(const button of [$('rotate'),$('crop'),$('applyCrop'),$('skipCrop'),$('recrop')]){
 let finger
 button.addEventListener('touchstart',e=>{
   finger=e.touches.length===1?e.touches[0]:null
 },{passive:true})
 button.addEventListener('touchcancel',()=>{finger=null})
 button.addEventListener('touchend',e=>{
   const end=e.changedTouches[0],begin=finger
   finger=null
   if(!begin||!e.cancelable||e.touches.length||begin.identifier!==end.identifier)return
   if(Math.hypot(end.clientX-begin.clientX,end.clientY-begin.clientY)>10)return
   if(!button.contains(document.elementFromPoint(end.clientX,end.clientY)))return
   e.preventDefault()
   button.click()
 },{passive:false})
}

// Manual entry matches a printed draw number within one lottery.
function installDrawPicker(select){
 const list=select.parentElement
 const field=document.createElement('div')
 field.className='drawLookup'
 field.innerHTML='<label>Draw number<input type="text" inputmode="numeric" maxlength="8" autocomplete="off" required></label><output aria-live="polite"></output><button type="button" class="link">Browse draws</button>'
 list.before(field)
 const input=field.querySelector('input'),date=field.querySelector('output'),toggle=field.querySelector('button')
 function browse(open){
   list.hidden=!open
   toggle.textContent=open?'Hide list':'Browse draws'
   toggle.setAttribute('aria-expanded',String(open))
 }
 function sync(){
   const number=input.value.trim().replace(/^#\s*/,'').replace(/^0+(?=\d)/,'')
   const option=number&&[...select.options].find(o=>o.value===number)
   const value=option?option.value:''
   if(select.value!==value){
     select.value=value
     if(select===draw)changeDraw()
     out.hidden=true
   }
   const name=catalogue[game.value]?.[1]
   date.textContent=option?name+' · '+option.text.split(' · ').pop():number?'Draw unavailable':''
   input.setCustomValidity(number&&!option?'Choose a listed draw.':'')
 }
 function restore(){
   browse(false)
   input.value=select.value
   sync()
 }
 input.oninput=()=>{browse(false);sync()}
 toggle.onclick=()=>browse(list.hidden)
 select.addEventListener('change',restore)
 new MutationObserver(()=>{
   if(!select.form.hidden&&!$('details').hidden&&out.hidden)sync()
 }).observe(select,{childList:true})
 select.form.addEventListener('reset',()=>{input.setCustomValidity('');date.textContent='';browse(false)})
 restore()
 return {restore,input}
}
const pickers=[installDrawPicker(draw),installDrawPicker(otherDraw)]
$('manual').addEventListener('click',()=>{
 if(!game.value)return
 const picker=pickers[game.value==='kapruka'?0:1]
 picker.restore()
 picker.input.focus()
})
