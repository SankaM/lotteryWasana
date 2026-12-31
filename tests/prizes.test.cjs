// node --test tests/prizes.test.cjs
const {test}=require('node:test')
const assert=require('node:assert/strict')
const {evaluate,exactTier}=require('../public/prizes.js')
const archive=require('../public/archive.json')
const reference=game=>archive.find(d=>d.game===game)
const otherTag=t=>!t?'':t.length===1?t==='Z'?'A':'Z':t==='LEO'?'ARIES':'LEO'
const common=[0,40,40,200,200,2000,4000,200000,2000000,null]
// Independent fixture order: for each count, no tag then tag.
// For extra games: neither, tag only, extra only, both.
const tiers={
 govisetha:[0,40,40,200,200,2000,5000,250000,2000000,null],
 'dhana-nidhanaya':[0,40,40,120,200,2000,6000,200000,2000000,null],
 handahana:[0,40,40,120,200,500,2000,25000,1000000,null],
 'suba-dawasak':[0,40,40,200,1000,2500,50000,500000],
 'ada-kotipathi':common,shanida:common,'super-ball':common,
 'lagna-wasana':[0,40,40,120,200,400,2000,20000,1000000,null],
 sasiri:[0,40,400,200000],
 'lagna-waasi':[0,40,40,200,40,500,500,2000,50000,100000,500000,1000000],
 waasi:[0,40,40,120,40,500,500,1000,25000,500000,50000,1000000],
 'mega-power':[0,40,40,40,40,200,40,200,200,2000,200,2000,5000,200000,5000,200000,2000000,10000000,'special',null],
 kapruka:[0,40,40,40,40,200,40,200,200,2000,200,2000,4000,200000,4000,200000,2000000,10000000,10000000,null]
}
let cases=0
for(const [game,amounts] of Object.entries(tiers))test(game+' all main subsets, tag and extra combinations, reversed rows',()=>{
 const d=game==='kapruka'?archive.find(t=>t.game===game&&t.draw==='2566'):reference(game)
 const size=d.numbers.length,flags=d.extra?4:d.tag?2:1
 const replacements=Array.from({length:20},(_,i)=>String(i+1).padStart(2,'0')).filter(v=>!d.numbers.includes(v))
 for(let mask=0;mask<2**size;mask++)for(let k=0;k<flags;k++){
  const nums=d.numbers.map((v,i)=>mask&(1<<i)?v:replacements[i])
  const hits=mask.toString(2).split('1').length-1
  const expected=amounts[hits*flags+k]
  for(const numbers of [nums,[...nums].reverse()]){
   const result=evaluate(d,{numbers,tag:k&1?d.tag:otherTag(d.tag),extra:!d.extra?'':k&2?d.extra:d.extra==='01'?'02':'01'})
   assert.equal(result.n,hits)
   assert.equal(result.amount,expected==='special'?null:expected)
   assert.equal(result.kind,expected==='special'?'special':expected===null?'jackpot':expected?'estimate':'none')
   cases++
  }
 }
})
const ordered={
 'ada-sampatha':[[0,0,0,0],[0,0,1000,4000],80,50000,250000],
 'jaya-sampatha':[[0,0,0,0],[0,0,1000,4000],80,50000,250000],
 'nlb-jaya':[[0,40,80,200],[0,40,200,2000],40,50000,500000],
 ayubo:[[0,40,120,1000],[0,40,200,2000],40,50000,500000],
 'mahajana-sampatha':[[0,40,80,200,2000,100000],[0,40,200,2000,15000,100000],40,2500000,null],
 'supiri-dhana-sampatha':[[0,40,120,200,2000,100000],[0,40,200,2000,20000,100000],40,2500000,null]
}
for(const [game,[head,tail,letter,all,top]] of Object.entries(ordered))test(game+' every digit position mask with and without letter',()=>{
 const d=reference(game),len=d.numbers.length
 for(let mask=0;mask<2**len;mask++)for(const tag of [false,true]){
  const bits=mask.toString(2).padStart(len,'0')
  const f=bits.match(/^1*/)[0].length,b=bits.match(/1*$/)[0].length
  const numbers=d.numbers.map((v,i)=>bits[i]==='1'?v:String((Number(v)+1)%10))
  const result=evaluate(d,{numbers,tag:tag?d.tag:otherTag(d.tag)})
  const ay=game==='ayubo'&&tag
  const expected=f===len?(tag?top:all):Math.max(tag?letter:0,ay?[0,80,500,25000][f]:head[f],ay?[0,80,1000,25000][b]:tail[b])
  assert.deepEqual([result.first,result.last,result.amount],[f,b,expected])
  assert.equal(result.kind,expected===null?'jackpot':expected?'estimate':'none')
  cases++
 }
})
test('unordered six digits preserve multiplicity and highest tier',()=>{
 const d={game:'supiri-dhana-sampatha',numbers:[...'001234'],tag:'A'}
 for(const [s,amount] of [['432100',500],['432110',0],['001243',2000],['010234',2000],['001234',2500000]]){
  assert.equal(evaluate(d,{numbers:[...s],tag:'B'}).amount,amount)
 }
})
test('source labels survive Sinhala translation and reject partial or ambiguous tiers',()=>{
 for(const [game,value,key] of [['ayubo',40,'Letter'],['govisetha',200,'Letter and Any Number'],['handahana',120,'Zodiac and Any Number']]){
  const d=reference(game)
  const numbers=game==='ayubo'?[...'0000']:[d.numbers[0],'01','02','03']
  const result=evaluate(d,{tag:d.tag,numbers})
  assert.equal(result.key,key)
  assert.equal(exactTier(result,[['Any Number',40],[key,value]]),value)
  for(const rows of [null,[],[['Any Number',40]],[[key,1],[key,2]],[[key,-1]],[[key,'40']],[[key,Infinity]]])assert.equal(exactTier(result,rows),null)
 }
})
test('all archived draws, including repeated digits and 2567 special draw',()=>{
 assert.deepEqual(new Set(archive.map(t=>t.game)),new Set([...Object.keys(tiers),...Object.keys(ordered)]))
 for(const d of archive)assert.equal(evaluate(d,d).full,true,d.game+':'+d.draw)
 const special=reference('kapruka')
 assert.equal(evaluate(special,special).kind,'special')
 assert.equal(evaluate(special,special).amount,null)
 const d=reference('govisetha'),jackpot=evaluate(d,d)
 assert.equal(jackpot.amount,null)
 assert.equal(exactTier(jackpot,[['Letter and 4 Numbers',61347058.8]]),61347058.8)
})
test('invalid tickets cannot become a win or loss',()=>{
 const d=reference('kapruka')
 for(const bad of [{numbers:['01','01','02','03']},{numbers:['00','01','02','03']},{numbers:['01','02','03','78']},{tag:''},{tag:'AB'},{numbers:[]},{extra:'41'},{extra:'00'}]){
  assert.equal(evaluate(d,{...d,...bad}).kind,'invalid')
 }
 assert.equal(evaluate(reference('handahana'),{...reference('handahana'),tag:'A'}).kind,'invalid')
 assert.equal(evaluate({...d,game:'unknown'},d).kind,'invalid')
})
test('all 19 games exercised',()=>console.log('Match combinations including order checks:',cases,'Archive rows:',archive.length))
test('HTML tier parser through to the old Sinhala label regressions',async()=>{
 const {tiers}=await import('../netlify/functions/tiers.mjs')
 const fixture=(name,value)=>'<tr><td>Rank</td><td>'+name+' Correct</td><td>Rs. '+value+'</td><td>3</td><td>Rs. 999</td></tr>'
 const rows=tiers(fixture('Letter','40.00')+fixture('Letter and Any Number','200.00')+
  fixture('Zodiac and Any Number','120.00')+fixture('Letter and Last 2 Numbers','1,000.00')+
  fixture('Zodiac and Number','200.00')+fixture('Super Number','40.00')+fixture('Letter','invalid'))
 assert.equal(rows.length,6)
 for(const [game,tag,extra,expected] of [['govisetha','A','',200],['handahana','LEO','',120],['ayubo','A','',1000],['lagna-waasi','ARIES','09',200],['mega-power','A','08',40]]){
  const pair=game==='lagna-waasi',digit=game==='ayubo',mega=game==='mega-power'
  const d={game,tag,extra,numbers:pair?['12','13']:digit?[...'0123']:['01','02','03','04']}
  const r={tag:mega?'B':tag,extra,numbers:pair?['20','21']:digit?[...'9923']:[mega?'05':'01','12','13','14']}
  const outcome=evaluate(d,r)
  assert.equal(exactTier(outcome,rows),expected,game)
 }
})
test('reject missing draw data, non-digits, incomplete signs and unknown types',()=>{
 for(const d of [null,{},reference('ayubo'),reference('sasiri'),reference('lagna-waasi')]){
  for(const r of [null,{}, {numbers:['','x','2','3'],tag:'T'}, {numbers:['01','02'],tag:'LEO'}]){
   assert.equal(evaluate(d,r).kind,'invalid')
  }
 }
})
test('all permutations of a six-digit serial including leading zero',()=>{
 const d={game:'supiri-dhana-sampatha',numbers:[...'012345'],tag:'P'}
 function permute(head,rest){
  if(rest.length){for(const c of rest)permute(head+c,rest.replace(c,''));return}
  const r=evaluate(d,{tag:'X',numbers:[...head]})
  assert.ok(r.amount>=500)
  if(!r.first&&!r.last)assert.equal(r.amount,500)
 }
 permute('','012345')
})
test('Christmas Kapruka 2567 printed payouts and standard draw isolation',()=>{
 const d={game:'kapruka',draw:'2567',numbers:['27','43','51','60'],tag:'I',extra:'26'}
 const t={numbers:['06','27','55','74'],tag:'P',extra:'11'}
 assert.equal(evaluate(d,t).amount,100)
 assert.equal(evaluate({...d,draw:'2566'},t).amount,40)
 const payouts=[[0,100,100,100],[100,500,100,500],[500,2000,500,2000],
                [4000,200000,4000,200000],[2000000,10000000,10000000,null]]
 for(let mask=0;mask<16;mask++)for(let flags=0;flags<4;flags++){
   const numbers=d.numbers.map((v,i)=>mask&(1<<i)?v:['01','02','03','04'][i])
   const ticket={numbers:numbers.reverse(),tag:flags&1?'I':'P',extra:flags&2?'26':'11'}
   const hits=numbers.filter(v=>d.numbers.includes(v)).length
   assert.equal(evaluate(d,ticket).amount,payouts[hits][flags])
 }
})
