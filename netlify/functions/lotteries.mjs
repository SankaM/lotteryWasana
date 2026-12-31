const games='ada-kotipathi ada-sampatha ayubo dhana-nidhanaya govisetha handahana jaya-sampatha kapruka lagna-waasi lagna-wasana mahajana-sampatha mega-power nlb-jaya sasiri shanida suba-dawasak super-ball supiri-dhana-sampatha waasi'.split(' ')
export function parse(page){
 const rows=[]
 for(const block of page.match(/<article\b[^>]*aria-label="[^"]+ draw \d+"[^>]*>[\s\S]*?<\/article>|<tr\b[^>]*>[\s\S]*?<\/tr>/gi)||[]){
 const [,game,draw]=block.match(/\/results\/([a-z-]+)\/draw-(\d+)\//)||[]
 if(!games.includes(game))continue
 const dateMatch=block.match(/(20\d\d)-([A-Z][a-z]{2})-(\d{2})/)||block.match(/([A-Z][a-z]{2})[a-z]* (\d{1,2}), (20\d\d)/)
 if(!dateMatch)continue
 const date=dateMatch[1].length===4?dateMatch[0]:dateMatch[3]+'-'+dateMatch[1]+'-'+dateMatch[2].padStart(2,'0')
 const sign=block.match(/<strong>(Aries|Taurus|Gemini|Cancer|Leo|Virgo|Libra|Scorpio|Sagittarius|Capricorn|Aquarius|Pisces)<\/strong>/i)?.[1]?.toUpperCase()
 let tag=sign||'',extra='',numbers=[]
 for(const m of block.matchAll(/<span [^>]*class="lrlk-ball ([^"]+)"[^>]*>\s*([A-Z]|\d{1,2})\s*<\/span>/g)){
 if(/letter/.test(m[1]))tag=m[2]
 else if(/super-number|kapruka-special/.test(m[1]))extra=m[2]
 else numbers.push(m[2])
 }
 if(game==='ada-sampatha'&&numbers.length===9)numbers=numbers.slice(-4)
 if(!["ada-sampatha","ayubo","jaya-sampatha","mahajana-sampatha","nlb-jaya","supiri-dhana-sampatha"].includes(game))numbers=numbers.map(n=>n.padStart(2,"0"))
 if(extra)extra=extra.padStart(2,"0")
 if(numbers.length)rows.push({game,draw,date,tag,extra,numbers})
 }
 return rows
}
export default async(req)=>{
 let q=new URL(req.url).searchParams,game=q.get('game'),month=q.get('month')
 if((game||month)&&(!games.includes(game)||!/^20\d{2}-(0[1-9]|1[012])$/.test(month)))return Response.json([],{status:400})
 try{
 const response=await fetch('https://lotteryresults.lk/'+(game?'results/'+game+'/'+month+'/':''),{signal:AbortSignal.timeout(12000)})
 if(!response.ok)throw Error()
 const rows=parse(await response.text()).filter(d=>!game||game===d.game)
 if(!rows.length)throw Error()
 return Response.json(rows,{headers:{'Netlify-CDN-Cache-Control':'public, max-age=900','Cache-Control':'public, max-age=120'}})
 }catch{return Response.json([],{status:503})}
}
