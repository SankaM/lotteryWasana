// Standard MAIN DRAW estimates. Never extrapolate a rolling jackpot.
// Each candidate retains the source's English key independently of display language.
const TicketPrizes=(()=>{
 const common=[[0,40,200,4000,2000000],[40,200,2000,200000,null]]
 // Printed Kapruka Christmas ticket, 30 Dec 2026. Rows without/with letter.
 const kapruka2567=[[0,100,500,4000,2000000],[100,500,2000,200000,null]]
 const balls={
  'ada-kotipathi':common,shanida:common,'super-ball':common,
  'lagna-wasana':[[0,40,200,2000,1000000],[40,120,400,20000,null]],
  govisetha:[[0,40,200,5000,2000000],[40,200,2000,250000,null]],
  'dhana-nidhanaya':[[0,40,200,6000,2000000],[40,120,2000,200000,null]],
  handahana:[[0,40,200,2000,1000000],[40,120,500,25000,null]],
  'suba-dawasak':[[0,40,1000,50000],[40,200,2500,500000]],
  sasiri:[[0,40,400,200000]]
 }
 // Index is 2*tag + extra, then count of matching main numbers.
 const pair={
  waasi:[[0,40,25000],[40,500,50000],[40,500,500000],[120,1000,1000000]],
  'lagna-waasi':[[0,40,50000],[40,500,500000],[40,500,100000],[200,2000,1000000]]
 }
 const digits={
  'ada-sampatha':4,'jaya-sampatha':4,ayubo:4,'nlb-jaya':4,
  'mahajana-sampatha':6,'supiri-dhana-sampatha':6
 }
 const signs='ARIES TAURUS GEMINI CANCER LEO VIRGO LIBRA SCORPIO SAGITTARIUS CAPRICORN AQUARIUS PISCES'.split(' ')
 const zodiac=['handahana','lagna-wasana','suba-dawasak','lagna-waasi']
 function evaluate(d,r){
  const g=d?.game,serial=Object.hasOwn(digits,g),pairGame=Object.hasOwn(pair,g)
  const superGame=g==='kapruka'||g==='mega-power'
  const length=serial?digits[g]:pairGame?2:superGame?4:Object.hasOwn(balls,g)?balls[g][0].length-1:0
  const sign=zodiac.includes(g)
  const valid=t=>t&&Array.isArray(t.numbers)&&t.numbers.length===length&&
    t.numbers.every(v=>typeof v==='string'&&(serial?/^\d$/:/^(?!00)\d\d$/).test(v))&&
    (serial||new Set(t.numbers).size===length)&&
    (sign?signs.includes(t.tag):g==='sasiri'?t.tag==='':/^[A-Z]$/.test(t.tag))&&
    (pairGame||superGame?/^(?!00)\d\d$/.test(t.extra):!t.extra)&&
    (g!=='kapruka'||(+t.extra<=40&&t.numbers.every(v=>+v<=77)))
  if(!length||!valid(d)||!valid(r))return {kind:'invalid',amount:null}
  const a=d.numbers,b=r.numbers,l=!!d.tag&&d.tag===r.tag,x=!!d.extra&&d.extra===r.extra
  const n=a.filter((v,i)=>serial?v===b[i]:b.includes(v)).length
  let first=0,last=0
  if(serial){
   while(first<length&&a[first]===b[first])first++
   while(last<length&&a[length-last-1]===b[length-last-1])last++
  }
  const facts={n,first,last,l,x,full:n===length&&(!d.tag||l)&&(!d.extra||x)}
  const result=(amount,key='',kind=amount===null?'jackpot':amount?'estimate':'none')=>({...facts,amount,key,kind})
  const prefix=sign?'Zodiac':'Letter'
  const term=n===length?n+' Numbers':n===1?'Any Number':n?'Any '+n+' Numbers':''
  const joined=(...items)=>items.filter(Boolean).join(' and ')
  const key=joined(l&&prefix,term)
  if(serial){
   const short=g==='ada-sampatha'||g==='jaya-sampatha'
   if(n===length){
    const amount=short?(l?250000:50000):length===6?(l?null:2500000):(l?500000:50000)
    return result(amount,short?joined(term,l&&prefix):key)
   }
   if(short)return result(last>=2?[0,0,1000,4000][last]:l?80:0,last>=2?last+' Numbers':l?'Letter':'')
   // Show the highest qualifying single tier, never sum overlapping prizes.
   let best=result(l?40:0,l?'Letter':'')
   function consider(value,label){if(value>best.amount)best=result(value,label)}
   const ay=g==='ayubo',sup=g==='supiri-dhana-sampatha'
   const front=ay?(l?[0,80,500,25000]:[0,40,120,1000]):[0,40,sup?120:80,200,2000,100000]
   const back=ay&&l?[0,80,1000,25000]:[0,40,200,2000,sup?20000:15000,100000]
   for(const [side,count,table] of [['First',first,front],['Last',last,back]]){
    if(count)consider(table[count],joined(ay&&l&&prefix,side+' '+(count===1?'Number':count+' Numbers')))
   }
   if(sup&&[...a].sort().join('')===[...b].sort().join(''))consider(500,'Any order')
   return best
  }
  if(pairGame)return result(pair[g][2*Number(l)+Number(x)][n],joined(key,x&&'Number'))
  if(superGame){
   const schedule=g==='kapruka'&&String(d.draw)==='2567'?kapruka2567:common
   if(schedule===kapruka2567&&facts.full)return result(null,'','special')
   if(n===4){
    if(l&&x)return result(null,'Letter and Super Number and 4 Numbers')
    if(x)return g==='mega-power'?result(null,'','special'):result(10000000,'4 Numbers and Super Number')
    return result(l?10000000:2000000,key)
   }
   if(!n&&!l&&x)return result(schedule[0][1],'Super Number')
   if(n===3&&!l&&g==='mega-power')return result(5000,key)
   return result(schedule[Number(l)][n],key)
  }
  return result(balls[g][Number(l)][n],key)
 }
 function exactTier(outcome,rows){
  if(!outcome.key||!Array.isArray(rows))return null
  const found=rows.filter(row=>Array.isArray(row)&&row[0]===outcome.key)
  if(found.length!==1)return null
  const amount=found[0][1]
  return Number.isFinite(amount)&&amount>0?amount:null
 }
 return {evaluate,exactTier}
})()
if(typeof module!=='undefined')module.exports=TicketPrizes
