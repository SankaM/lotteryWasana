const catalogue={
 'ada-sampatha':['NLB','Ada Sampatha','digits',4],
 'ayubo':['NLB','Ayubo','digits',4],
 'dhana-nidhanaya':['NLB','Dhana Nidhanaya','balls',4],
 'govisetha':['NLB','Govisetha','balls',4],
 'handahana':['NLB','Handahana','sign',4],
 'lagna-waasi':['NLB','Lagna Waasi','signExtra',2],
 'mahajana-sampatha':['NLB','Mahajana Sampatha','digits',6],
 'mega-power':['NLB','Mega Power','super',4],
 'nlb-jaya':['NLB','NLB Jaya','digits',4],
 'suba-dawasak':['NLB','Suba Dawasak','sign',3],
 'ada-kotipathi':['DLB','Ada Kotipathi','balls',4],
 'jaya-sampatha':['DLB','Jaya Sampatha','digits',4],
 'kapruka':['DLB','Kapruka','super',4],
 'lagna-wasana':['DLB','Lagna Wasana','sign',4],
 'sasiri':['DLB','Sasiri','plain',3],
 'shanida':['DLB','Shanida','balls',4],
 'super-ball':['DLB','Super Ball','balls',4],
 'supiri-dhana-sampatha':['DLB','Supiri Dhana Sampatha','digits',6],
 'waasi':['DLB','Waasi','extra',2]
}
const signs='Aries Taurus Gemini Cancer Leo Virgo Libra Scorpio Sagittarius Capricorn Aquarius Pisces'.toUpperCase().split(' ')
// Keep English keys for OCR, data feeds and comparisons.
const siGames={
 'ada-sampatha':'අද සම්පත',ayubo:'ආයුබෝ','dhana-nidhanaya':'ධන නිධානය',govisetha:'ගොවිසෙත',handahana:'හඳහන',
 'lagna-waasi':'ලග්න වාසි','mahajana-sampatha':'මහජන සම්පත','mega-power':'මෙගා පවර්','nlb-jaya':'එන්එල්බී ජය','suba-dawasak':'සුබ දවසක්',
 'ada-kotipathi':'අද කෝටිපති','jaya-sampatha':'ජය සම්පත',kapruka:'කප්රුක','lagna-wasana':'ලග්න වාසනා',sasiri:'සසිරි',shanida:'ශනිදා','super-ball':'සුපර් බෝල්','supiri-dhana-sampatha':'සුපිරි ධන සම්පත',waasi:'වාසි'
}
const siSigns=Object.fromEntries(signs.map((key,i)=>[key,'මේෂ වෘෂභ මිථුන කටක සිංහ කන්‍යා තුලා වෘශ්චික ධනු මකර කුම්භ මීන'.split(' ')[i]]))
function displayDate(date){
 const [year,month,day]=date.split('-')
 const index='JanFebMarAprMayJunJulAugSepOctNovDec'.indexOf(month)
 return index<0?date:[year,String(index/3+1).padStart(2,'0'),day].join('/')
}
const archive=new Map(),gameKeys=Object.keys(catalogue)
const el=id=>document.getElementById(id),game=el('game'),other=el('other'),otherDraw=el('otherDraw'),entry=el('row')
for(const board of ['NLB','DLB']){
 const group=document.createElement('optgroup');group.label=board
 for(const [slug,[b,name]] of Object.entries(catalogue))if(b===board)group.append(new Option(siGames[slug],slug))
 game.append(group)
}
for(const name of signs)el('sign').add(new Option(siSigns[name],name))
const rowLetter=el('rowLetter')
for(const letter of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ')rowLetter.add(new Option(letter,letter))
function fillTicketRow(g,r){
 const type=catalogue[g][2]
 if(type.startsWith('sign'))el('sign').value=r.tag
 else rowLetter.value=r.tag||''
 entry.value=[type==='super'?r.extra:'',...r.numbers,type!=='super'?r.extra:''].filter(Boolean).join(' ')
}
// Preserve pasting an entire printed row, including its letter.
entry.addEventListener('input',()=>{
 if(rowLetter.disabled)return
 const value=entry.value.trim().toUpperCase()
 const match=value.match(/^([A-Z])([0-9 ().,/-]+)$/)||value.match(/^([0-9 ().,/-]+)([A-Z])$/)
 if(match){
   const first=/^[A-Z]$/.test(match[1])
   rowLetter.value=match[first?1:2]
   entry.value=match[first?2:1].trim()
 }
})
// Numeric mobile keyboards have no space key. Group the printed row without changing its digits.
entry.addEventListener('input',event=>{
 const config=catalogue[game.value]
 if(!config||config[2]==='digits'||!/^\d[\d\s(),./-]*$/.test(entry.value))return
 const raw=entry.value, start=entry.selectionStart??raw.length
 let digits=raw.replace(/\D/g,''), before=raw.slice(0,start).replace(/\D/g,'').length
 const formatted=(digits.match(/\d{1,2}/g)||[]).join(' ')
 if(formatted===raw)return
 entry.value=formatted
 let pos=0,seen=0
 while(pos<formatted.length&&seen<before){if(/\d/.test(formatted[pos]))seen++;pos++}
 entry.setSelectionRange(pos,pos)
})
entry.addEventListener('beforeinput',event=>{
 if(event.inputType!=='deleteContentBackward'||entry.selectionStart!==entry.selectionEnd)return
 const pos=entry.selectionStart
 if(pos>1&&entry.value[pos-1]===' '&&/\d/.test(entry.value[pos-2]))entry.setSelectionRange(pos-2,pos)
})
const compactGame=t=>t.toUpperCase().replace(/[^A-Z]/g,'')
// Only actual result records make options. Never interpolate missing dates or draw IDs.
const months='Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')
const monthlyResults=new Map(),inFlight=new Map()
function colomboToday(){
 return new Date(Date.now()+19800000).toISOString().slice(0,10)
}
function resultDay(d){
 const match=/^(20\d\d)-([A-Z][a-z]{2})-(\d{2})$/.exec(d.date)
 if(!match||!/^\d{1,5}$/.test(d.draw)||+d.draw<1)return ''
 const iso=match[1]+'-'+String(months.indexOf(match[2])+1).padStart(2,'0')+'-'+match[3]
 const date=new Date(iso+'T00:00:00Z')
 return Number.isFinite(+date)&&date.toISOString().startsWith(iso)&&iso<=colomboToday()?iso:''
}
const monthNames='ජනවාරි පෙබරවාරි මාර්තු අප්‍රේල් මැයි ජූනි ජූලි අගෝස්තු සැප්තැම්බර් ඔක්තෝබර් නොවැම්බර් දෙසැම්බර්'.split(' ')
function drawSummary(select){
 const summary=el(select.id+'Summary')
 const item=select.selectedIndex>0?select.selectedOptions[0]:select.options[1]
 const name=siGames[select.dataset.game]
 summary.hidden=!name
 if(!name)return
 summary.querySelector('span').textContent=name+' · '+(select.value?'තෝරාගත් වාරය':'නවතම වාරය')
 summary.querySelector('strong').textContent=item?'#'+item.value+'  ·  '+item.dataset.date.replaceAll('-','/'):'දිනුම් වාර නැහැ'
 summary.querySelector('small').textContent=item?.dataset.source||''
}
for(const select of [otherDraw,el('draw')]){
 select.addEventListener('change',()=>drawSummary(select))
 select.form.addEventListener('reset',()=>queueMicrotask(()=>drawSummary(select)))
}
function drawOptions(select,g,records){
 const previous=select.dataset.game===g?select.value:''
 const oldDate=select.selectedOptions[0]?.dataset.date
 select.dataset.game=g
 select.replaceChildren(select.options[0])
 const options=[]
 const boardDates=new Set()
 for(const d of records){
  if(d.game!==g)continue
  const day=resultDay(d)
  if(!day)continue
  const listed=monthlyResults.get(g+':'+day.slice(0,7))
  if(d.official)boardDates.add(day)
  if(!d.official&&listed&&!listed.has(d.draw+':'+day))continue
  options.push({d,day})
 }
 options.sort((a,b)=>b.day.localeCompare(a.day)||b.d.draw-a.d.draw)
 let group
 for(const {d,day} of options){
  if(!d.official&&boardDates.has(day))continue
  const option=new Option('#'+d.draw+' · '+displayDate(d.date)+' · '+siGames[g],d.draw)
  option.dataset.date=day
  option.dataset.source=d.official?'DLB':listedSource(g,day)
  const month=day.slice(0,7)
  if(group?.dataset.month!==month){
   group=document.createElement('optgroup')
   group.dataset.month=month
   group.label=siGames[g]+' · '+month.slice(0,4)+' '+monthNames[Number(month.slice(5))-1]
   select.append(group)
  }
  group.append(option)
  if(d.draw===previous&&day===oldDate)option.selected=true
 }
 drawSummary(select)
 if(previous&&select.value!==previous)select.dispatchEvent(new Event('change'))
}
function listedSource(g,day){
 return monthlyResults.has(g+':'+day.slice(0,7))?'LotteryResults.lk':'සුරැකි ප්‍රතිඵල'
}
function fetchDrawMonth(g,month){
 const key=g+':'+month
 if(inFlight.has(key))return inFlight.get(key)
 const job=(async()=>{
  const res=await fetch('/.netlify/functions/lotteries?game='+g+'&month='+month,{signal:globalThis.AbortSignal?.timeout?.(15000)})
  if(!res.ok)throw Error('archive unavailable')
  const data=await res.json()
  const valid=data.filter(d=>d.game===g&&resultDay(d).startsWith(month+'-')&&TicketPrizes.evaluate(d,d).full)
  if(!valid.length)throw Error('empty archive')
  const pairs=new Set(valid.map(d=>d.draw+':'+resultDay(d)))
  if(new Set(valid.map(d=>d.draw)).size!==pairs.size)throw Error('conflicting draws')
  monthlyResults.set(key,pairs)
  addDraws(valid,true)
 })()
 inFlight.set(key,job)
 job.catch(()=>inFlight.delete(key))
 return job
}
async function loadManualDraws(){
 const g=game.value
 if(!g||el('details').hidden)return
 await ready
 if(game.value!==g||el('details').hidden)return
 const [year,month]=colomboToday().split('-').map(Number)
 const requests=[0,1,2,3].map(offset=>fetchDrawMonth(g,new Date(Date.UTC(year,month-1-offset,1)).toISOString().slice(0,7)))
 await Promise.allSettled(requests)
}

function addDraws(data,monthly=false){
 let kap=[]
 for(const d of data){
 const f=catalogue[d.game]
 if(!f||!/^\d{1,5}$/.test(d.draw)||!/^20\d\d-[A-Z][a-z]{2}-\d\d$/.test(d.date))continue
 const [,name,type,count]=f
 if(d.numbers.length!==count||!d.numbers.every(n=>(type==='digits'?/^\d$/:/^\d\d$/).test(n)))continue
 if(type.startsWith('sign')?!signs.includes(d.tag):type==='plain'?d.tag!=='':!/^[A-Z]$/.test(d.tag))continue
 if((['extra','super','signExtra'].includes(type)?!/^\d\d$/.test(d.extra):!!d.extra))continue
 const key=d.game+':'+d.draw
 if(archive.has(key)&&!monthly)continue
 archive.set(key,d)
 if(d.game==='kapruka')kap.push({archive:true,monthly,draw:d.draw,date:d.date,letter:d.tag,superNo:+d.extra,balls:d.numbers.map(Number)})
 }
 if(kap.length)populate(kap)
 el('coverage').textContent=new Set([...archive.values()].map(d=>d.game)).size+' games · '+archive.size+' saved draws · Select a game if needed'
 refreshOptions()
}
function refreshOptions(){
 const selected=game.value
 if(!selected||selected==='kapruka'){
  otherDraw.replaceChildren(otherDraw.options[0])
  otherDraw.dataset.game=''
  return
 }
 drawOptions(otherDraw,selected,archive.values())
}
function setMode(){
 const g=game.value
 el('selectFirst').hidden=!!g
 el('ticket').hidden=g!=='kapruka';other.hidden=!g||g==='kapruka'
 refreshOptions()
 if(other.hidden){if(g==='kapruka')drawSummary(el('draw'));return}
 const [,name,type,n]=catalogue[g]
 el('tagWrap').hidden=!type.startsWith('sign')
 el('sign').required=type.startsWith('sign')
 const needsLetter=['digits','balls','super','extra'].includes(type)
 el('rowLetterWrap').hidden=rowLetter.disabled=!needsLetter
 rowLetter.required=needsLetter
 const example=type==='digits'?'012345'.slice(0,n):type==='super'?'(05) 12 25 40 52':type==='balls'?'12 25 40 52':type==='signExtra'?'12 25 (05)':type==='extra'?'12 25 (05)':n===4?'12 25 40 52':'12 25 40'
 entry.placeholder=example
 el('format').textContent='උදා: '+example+(type==='digits'?' · මුද්‍රිත අනුපිළිවෙළට ලියන්න.':type==='super'?' · සුපිරි අංකය මුලින් ලියන්න.':type.toLowerCase().includes('extra')?' · අමතර අංකය අගට ලියන්න.':'')
}
function rowFor(g,raw,sign=''){
 const [,,type,count]=catalogue[g]
 let v=raw.toUpperCase().replace(/[()\s,.:/\-]/g,''),tag='',extra=''
 if(type.startsWith('sign')){
  tag=signs.find(s=>v.startsWith(s)||v.endsWith(s))||sign
  if(!tag)return
  v=v.replace(tag,'')
 }else if(type!=='plain'){
  if(/^[A-Z]/.test(v)){tag=v[0];v=v.slice(1)}
  else if(/[A-Z]$/.test(v)){tag=v.slice(-1);v=v.slice(0,-1)}
  else return
 }
 if(!/^\d+$/.test(v))return
 if(type==='super'){extra=v.slice(0,2);v=v.slice(2)}
 if(type==='extra'||type==='signExtra'){extra=v.slice(-2);v=v.slice(0,-2)}
 if(v.length!==count*(type==='digits'?1:2))return
 const numbers=type==='digits'?[...v]:v.match(/../g)
 if(type!=='digits'&&new Set(numbers).size!==numbers.length)return
 return {tag,extra,numbers}
}
function checkOther(d,r,photo=false){
 const [board,name,type]=catalogue[d.game]
 const out=el('answer')
 out.replaceChildren();out.dataset.result="unknown"
 const line=(s,tag='div')=>{const p=document.createElement(tag);p.textContent=s;out.append(p);return p}
 const result=TicketPrizes.evaluate(d,r)
 const {n:hits,l:same,x:bonus,first,last,full}=result
 const serial=type==='digits',a=d.numbers,b=r.numbers
 out.dataset.result=result.kind==='estimate'?'win':result.kind==='none'?'loss':'unknown'
 if(result.kind==='invalid'){
   line('අංක නැවත පරීක්ෂා කරන්න.','strong')
   out.hidden=false
   return
 }
 function numberRow(title,t,compare){
   line(title,'small')
   const strip=line('')
   strip.className='balls'
   function ball(value,match){
     const item=document.createElement('span')
     item.textContent=value
     if(match)item.classList.add('hit')
     if(String(value).length>2)item.classList.add('long')
     strip.append(item)
   }
   if(t.tag)ball(siSigns[t.tag]||t.tag,same)
   if(type==='super')ball('('+t.extra+')',bonus)
   t.numbers.forEach((v,i)=>ball(v,serial?v===compare[i]:compare.includes(v)))
   if(type!=='super'&&t.extra)ball('('+t.extra+')',bonus)
 }
 line(board+' · '+siGames[d.game]+' #'+d.draw+' · '+displayDate(d.date),'small')
 renderPrize(d,result,line('','strong'))
 if(full)line('සියල්ල ගැළපෙනවා!','small')
 numberRow('ඔබේ ටිකට් එක',r,a)
 numberRow('දිනුම් අංක',d,b)
 addVerification(out,board)
 out.hidden=false;el('manual').textContent='අංක වෙනස් කරන්න';out.scrollIntoView({block:'nearest'})
}
other.oninput=()=>{entry.setCustomValidity('');el('answer').hidden=true}
other.onsubmit=e=>{
 e.preventDefault()
 const d=archive.get(game.value+':'+otherDraw.value)
 const r=rowFor(game.value,(rowLetter.disabled?'':rowLetter.value)+entry.value,el('sign').value)
 if(!d||!r||TicketPrizes.evaluate(d,r).kind==='invalid'){entry.setCustomValidity('අංක නිවැරදිව ඇතුළත් කර දිනුම් වාරය තෝරන්න.');entry.reportValidity();return}
 el('status').textContent='';checkOther(d,r)
}
function handleMatch(d,r){
 if(d.game==='kapruka')return false
 game.value=d.game;setMode();otherDraw.value=d.draw
 fillTicketRow(d.game,r)
 el('status').textContent=''
 checkOther(d,r,true)
 return true
}
function scanGames(data){
 const text=data.text.toUpperCase(),raw=text.split(/\n/).map(s=>s.trim()).filter(Boolean)
 const named=gameKeys.filter(g=>raw.some(t=>compactGame(t).includes(compactGame(catalogue[g][1]))))
 const names=named.filter(g=>!named.some(h=>h!==g&&h.includes(g)))
 const selected=game.value
 if(names.length>1||selected&&names.length&&names[0]!==selected)return 'The printed game and selection are unclear. Choose the lottery and try again.'
 const target=selected||names[0]
 if(target==='kapruka')return ''
 const words=(data.blocks||[]).flatMap(b=>b.paragraphs.flatMap(p=>p.lines)).flatMap(l=>l.words)
 const codes=new Set(),dates=new Set()
 for(const s of raw){
 const m=s.match(/(?:^|\D)(20\d\d)[/ -](\d\d)[/ -](\d\d)\b/)
 if(m)dates.add(m[1]+'-'+'JanFebMarAprMayJunJulAugSepOctNovDec'.slice((+m[2]-1)*3,+m[2]*3)+'-'+m[3])
 const a=s.replace(/20\d\d[/ -]\d\d[/ -]\d\d/,'').trim().match(/^(?:(?:DRAW|NO|NUMBER)[ .#-]*)*(\d{1,5})$/)
 if(a&&(a[1].length>=3||target))codes.add(String(+a[1]))
 }
 const sign=signs.find(z=>new RegExp('\\b'+z+'\\b').test(text))
 if(dates.size>1)return 'More than one date detected. Check one ticket at a time.'
 const options=[]
 for(const [key,d] of archive){
 if(target&&target!==d.game||d.game==='kapruka')continue
 if(dates.size&&!dates.has(d.date))continue
 if(!codes.has(d.draw)&&!(target&&dates.has(d.date)&&!codes.size))continue
 for(const s of raw){
 const ticket=rowFor(d.game,s,sign)
 if(!ticket)continue
 if(words.some(w=>s.split(/\s+/).includes(w.text)&&w.confidence<50))continue
 options.push({d,ticket})
 }
 }
 if(options.length===1&&handleMatch(options[0].d,options[0].ticket))return true
 if(target){
 game.value=target;setMode()
 const ids=[...codes].filter(n=>archive.has(target+':'+n))
 if(ids.length===1)otherDraw.value=ids[0]
 return 'Detected '+catalogue[target][1]+'. Check the draw and enter any missing details below.'
 }
 if(options.length>1)return 'Multiple possible matches. Select the lottery above and scan again.'
 return ''
}
// Board pages are for independent verification. Never put ticket data in the URL.
function addVerification(container,board){
 const note=document.createElement('small')
 note.className='verifyResult'
 const link=document.createElement('a')
 link.href=board==='DLB'?'https://www.dlb.lk/lottery/si':'https://www.nlb.lk/'
 link.target='_blank'
 link.rel='noopener noreferrer'
 link.textContent=board
 note.append('ප්‍රතිඵලය ',link,' වෙතින් තහවුරු කරගන්න.')
 container.append(note)
}
function renderPrize(d,result,slot){
 const money=value=>'රු. '+value.toLocaleString('en-US',{maximumFractionDigits:2})
 const fallback={
  none:'ප්‍රධාන දිනුමක් නැහැ',
  special:'විශේෂ දිනුම · මුදල තහවුරු වී නැහැ',
  jackpot:'සුපිරි දිනුම · මුදල තහවුරු වී නැහැ',
  invalid:'අංක නැවත පරීක්ෂා කරන්න'
 }
 function amount(value,label){
   const caption=document.createElement('span')
   caption.textContent=label
   const total=document.createElement('b')
   total.textContent=money(value)
   slot.className='prizeCard'
   slot.replaceChildren(caption,total)
   slot.parentElement.dataset.result='win'
 }
 if(result.kind==='estimate')amount(result.amount,'දිනුම · ඇස්තමේන්තුව')
 else slot.textContent=fallback[result.kind]
 if(!result.key||catalogue[d.game][0]!=='NLB'||d.game==='ada-sampatha')return
 // Never substitute a lower, partially matching tier when a row is missing.
 const url='/.netlify/functions/tiers?game='+encodeURIComponent(d.game)+'&draw='+encodeURIComponent(d.draw)
 fetch(url,{signal:globalThis.AbortSignal?.timeout?.(12500)})
 .then(res=>res.ok?res.json():null).then(rows=>{
   const value=TicketPrizes.exactTier(result,rows)
   if(value!==null&&slot.isConnected)amount(value,'දිනුම · ඇස්තමේන්තුව')
 }).catch(()=>{}) // Keep the explicitly labelled standard estimate or verification prompt.
}
