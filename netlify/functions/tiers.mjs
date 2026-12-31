export function tiers(html){
 const rows=[]
 for(const t of html.match(/<tr\b[^>]*>[\s\S]*?<\/tr>/gi)||[]){
 const cells=[...t.matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi)].map(m=>m[1].replace(/<[^>]+>/g,'').trim())
 if(cells.length!==5||!cells[1].endsWith('Correct')||!/^Rs\.\s*[0-9,.]+$/.test(cells[2]))continue
 const amount=Number(cells[2].replace(/Rs\.|,/g,''))
 if(Number.isFinite(amount)&&amount>0)rows.push([cells[1].replace(/ Correct$/,''),amount])
 }
 return rows
}
export default async request=>{
 const params=new URL(request.url).searchParams,g=params.get('game'),id=params.get('draw')
 if(!['ayubo','govisetha','dhana-nidhanaya','handahana','mahajana-sampatha','mega-power','nlb-jaya','suba-dawasak','lagna-waasi'].includes(g)||!/^\d{1,5}$/.test(id||''))return Response.json([],{status:400})
 try{
 const url='https://lotteryresults.lk/results/'+g+'/draw-'+id+'/'
 const res=await fetch(url,{signal:AbortSignal.timeout(9000),redirect:'error'})
 const html=await res.text()
 if(!res.ok||!html.includes(url))throw Error()
 return Response.json(tiers(html),{headers:{'Netlify-CDN-Cache-Control':'public, max-age=3600'}})
 }catch{return Response.json([],{status:503})}
}
