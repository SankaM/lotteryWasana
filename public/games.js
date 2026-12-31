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
const archive=new Map(),gameKeys=Object.keys(catalogue)
const el=id=>document.getElementById(id),game=el('game'),other=el('other'),otherDraw=el('otherDraw'),entry=el('row')
for(const board of ['NLB','DLB']){
 const group=document.createElement('optgroup');group.label=board
 for(const [slug,[b,name]] of Object.entries(catalogue))if(b===board)group.append(new Option(name,slug))
 game.append(group)
}
for(const name of signs)el('sign').add(new Option(name,name))
const compactGame=t=>t.toUpperCase().replace(/[^A-Z]/g,'')
function addDraws(data){
 let kap=[]
 for(const d of data){
 const f=catalogue[d.game]
 if(!f||!/^\d{1,5}$/.test(d.draw)||!/^20\d\d-[A-Z][a-z]{2}-\d\d$/.test(d.date))continue
 const [,name,type,count]=f
 if(d.numbers.length!==count||!d.numbers.every(n=>(type==='digits'?/^\d$/:/^\d\d$/).test(n)))continue
 if(type.startsWith('sign')?!signs.includes(d.tag):type==='plain'?d.tag!=='':!/^[A-Z]$/.test(d.tag))continue
 if((['extra','super','signExtra'].includes(type)?!/^\d\d$/.test(d.extra):!!d.extra))continue
 const key=d.game+':'+d.draw
 if(archive.has(key))continue
 archive.set(key,d)
 if(d.game==='kapruka')kap.push({archive:true,draw:d.draw,date:d.date,letter:d.tag,superNo:+d.extra,balls:d.numbers.map(Number)})
 }
 if(kap.length)populate(kap)
 el('coverage').textContent=new Set([...archive.values()].map(d=>d.game)).size+' games · '+archive.size+' saved draws · Select a game if needed'
 refreshOptions()
}
function refreshOptions(){
 const old=otherDraw.value;otherDraw.length=1
 for(const d of [...archive.values()].filter(v=>v.game===game.value).sort((a,b)=>+b.draw-+a.draw))otherDraw.add(new Option('#'+d.draw+' · '+d.date,d.draw))
 otherDraw.value=old
}
function setMode(){
 const g=game.value
 el('selectFirst').hidden=!!g;el('monthLabel').hidden=!g
 el('ticket').hidden=g!=='kapruka';other.hidden=!g||g==='kapruka'
 el('history').textContent=''
 if(other.hidden)return
 const [,name,type,n]=catalogue[g]
 el('tagWrap').hidden=!type.startsWith('sign')
 el('sign').required=type.startsWith('sign')
 const example=type==='digits'?'A '+('012345'.slice(0,n)):type==='super'?'A (05) 12 25 40 52':type==='balls'?'A 12 25 40 52':type==='signExtra'?'12 25 (05)':type==='extra'?'A 12 25 (05)':n===4?'12 25 40 52':'12 25 40'
 entry.placeholder=example
 el('format').textContent='Example · '+example+(type==='digits'?' · Keep the printed digit order.':type==='super'?' · Put the super number first after the letter.':type.toLowerCase().includes('extra')?' · Put the bonus number last.':'')
 refreshOptions()
}
async function loadMonth(g,m){
 const r=await fetch('/.netlify/functions/lotteries?game='+encodeURIComponent(g)+'&month='+encodeURIComponent(m),{signal:globalThis.AbortSignal?.timeout?.(14500)})
 if(!r.ok)throw Error()
 const data=await r.json();addDraws(data);return data
}
el('month').onchange=async()=>{
 let m=el('month').value,g=game.value
 if(!m||!g)return;el('answer').hidden=true;otherDraw.value='';el('draw').value='';changeDraw()
 el('history').textContent='Finding draws…'
 try{
 const data=await loadMonth(g,m)
 if(game.value!==g||el('month').value!==m)return
 el('history').textContent=data.length+' results found. Select a draw below.'
 }catch{el('history').textContent='Could not retrieve this month. Verify with the board.'}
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
 const same=d.tag&&d.tag===r.tag,bonus=d.extra&&d.extra===r.extra
 const serial=type==='digits',a=d.numbers,b=r.numbers
 const hits=a.filter((v,i)=>serial?v===b[i]:b.includes(v)).length
 let first=0,last=0
 while(first<a.length&&a[first]===b[first])first++
 while(last<a.length&&a[a.length-1-last]===b[b.length-1-last])last++
 const full=hits===a.length&&(!d.tag||same)&&(!d.extra||bonus)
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
   if(t.tag)ball(t.tag,same)
   if(type==='super')ball('('+t.extra+')',bonus)
   t.numbers.forEach((v,i)=>ball(v,serial?v===compare[i]:compare.includes(v)))
   if(type!=='super'&&t.extra)ball('('+t.extra+')',bonus)
 }
 line(board+' · '+name+' #'+d.draw+' · '+d.date,'small')
 line(full?'Full main row matches':serial?hits+' of '+a.length+' digits in position':hits+' of '+a.length+' numbers match','strong')
 numberRow('Your ticket',r,a)
 numberRow('Winning row',d,b)
 if(serial)line('Matching start · '+first+'    Matching end · '+last)
 if(d.tag)line((type.startsWith('sign')?'Zodiac':'Letter')+(same?' matches':' differs'))
 if(d.extra)line('Bonus number '+(bonus?'matches':'differs'))
 const prize=estimate(d,hits,same,bonus,first,last)
 if(prize)line('Possible main prize · Rs. '+prize.toLocaleString('en-US'),'strong')
 else if(out.isConnected)lookupTier(d,hits,same,bonus,first,last,line(''))
 line('Verify the printed row and prize with '+board+'. '+''+'Check promotions and additional prize codes separately.','p')
 const link=line('See draw and prize details ↗','a')
 link.href='https://lotteryresults.lk/results/'+d.game+'/draw-'+d.draw+'/';link.target='_blank';link.rel='noopener'
 line('Source · LotteryResults.lk, independent archive','small')
 out.hidden=false;el('manual').textContent='Review or correct ticket →';out.scrollIntoView({block:'nearest'})
}
function estimate(d,n,l,b,first,last){
 const k=d.game+':'+d.draw
 const tier={
 'govisetha:4659':[[0,40,200,5000,2000000],[40,200,2000,250000,61347058.8]],
 'dhana-nidhanaya:2447':[[0,40,200,6000,2000000],[40,120,2000,200000,107545059.2]],
 'handahana:1726':[[0,40,200,2000,1000000],[40,120,500,25000,3706074]],
 'suba-dawasak:533':[[0,40,1000,50000],[40,200,2500,500000]],
 'ada-kotipathi:3217':[[0,40,200,4000,2000000],[40,200,2000,200000,0]]
 }[k]
 if(tier)return tier[l?1:0][n]
 if(k==='mahajana-sampatha:6417'||k==='nlb-jaya:683'){
 let six=d.numbers.length===6
 if(n===d.numbers.length)return six?(l?26120552:2500000):(l?500000:50000)
 return Math.max(l?40:0,[0,40,80,200,2000,100000][first],[0,40,200,2000,15000,100000][last])
 }
}
other.oninput=()=>{entry.setCustomValidity('');el('answer').hidden=true}
other.onsubmit=e=>{
 e.preventDefault()
 const d=archive.get(game.value+':'+otherDraw.value)
 const r=rowFor(game.value,entry.value,el('sign').value)
 if(!d||!r){entry.setCustomValidity('Check the format and select a valid draw.');entry.reportValidity();return}
 el('status').textContent='';checkOther(d,r)
}
function handleMatch(d,r){
 if(d.game==='kapruka')return false
 game.value=d.game;setMode();otherDraw.value=d.draw
 if(catalogue[d.game][2].startsWith('sign'))el('sign').value=r.tag
 entry.value=[el('tagWrap').hidden?r.tag:'',catalogue[d.game][2]==='super'?r.extra:'',...r.numbers,catalogue[d.game][2]!=='super'?r.extra:''].filter(Boolean).join(' ')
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
function lookupTier(d,n,l,b,first,last,slot){
 const g=d.game
 if(catalogue[g][0]!=='NLB'||g==='ada-sampatha')return
 const goals=new Set(),prefix=d.tag.length>1?'Zodiac':'Letter'
 if(l)goals.add(prefix)
 if(b)goals.add('Super Number')
 if(catalogue[g][2]==='digits'){
  if(n===d.numbers.length){
   goals.add(n+' Numbers')
   if(l)goals.add('Letter and '+n+' Numbers')
  }else{
   for(const [key,len] of [['First',first],['Last',last]])if(len){
    const term=key+' '+(len===1?'Number':len+' Numbers')
    goals.add(term)
    if(l)goals.add('Letter and '+term)
   }
  }
 }else{
  const term=n===d.numbers.length?n+' Numbers':n===1?'Any Number':n?'Any '+n+' Numbers':''
  if(term){
   goals.add(term)
   if(l)goals.add(prefix+' and '+term)
   if(b&&g==='mega-power'&&n===4){
    if(!l){slot.textContent='Possible vehicle prize · verify with NLB';return}
    goals.add('Letter and Super Number and 4 Numbers')
   }
  }
  if(b&&g==='lagna-waasi'){
   const p=(term?term+' and ':'')+'Number'
   goals.add(p);if(l)goals.add('Zodiac and '+p)
  }
 }
 if(!goals.size)return
 slot.textContent='Looking up this draw’s prize table…'
 fetch('/.netlify/functions/tiers?game='+g+'&draw='+d.draw,{signal:globalThis.AbortSignal?.timeout?.(12500)})
 .then(res=>res.json()).then(rows=>{
 const hits=rows.filter(([name])=>goals.has(name))
 if(!hits.length)throw Error()
 slot.textContent='Possible main prize · Rs. '+Math.max(...hits.map(t=>t[1])).toLocaleString('en-US')+' · Highest matching tier'
 }).catch(()=>{slot.textContent='Prize amount unavailable. See the draw details below.'})
}

