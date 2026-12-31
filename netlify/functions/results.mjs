function parse(html,tag){
 const m=html.match(/(\d{4})\s*\|\s*(\d{4}-[A-Z][a-z]{2}-\d\d)/)
 const nums=Array.from(html.matchAll(new RegExp('<'+tag+'[^>]*>\\s*([A-Z]|[0-9]{1,2})\\s*</'+tag+'>','g')),v=>v[1])
 if(!m||nums.length!==6||!/^[A-Z]$/.test(nums[0])) return
 const [letter,...n]=nums, superNo=+n.pop(),balls=n.map(Number)
 if(new Set(balls).size!==4||!balls.every(b=>b>0&&b<=77)||!(superNo>0&&superNo<=40))return
 return {draw:m[1],date:m[2],letter,balls,superNo,extra:html.includes('symbol_special')}
}
export function read(page,history=''){
 const block=page.split(/<h2 class="lot_m_re_heading">\s*Kapruka\s*<\/h2>/)[1]?.split('</ul>')[0]
 const d=parse(block||'','h6')
 if(!d)throw Error('Unavailable')
 return [d,...history.split('<tr>').map(row=>parse(row,'li')).filter(x=>x&&+x.draw<+d.draw)]
}
export default async()=>{
 try{
 const url='https://www.dlb.lk/result/'
 const page=await (await fetch(url+'5/',{signal:AbortSignal.timeout(7000)})).text()
 const id=page.match(/id="resultID12" value="(\d+)"/)?.[1]
 let history=''
 if(id)try{history=await (await fetch(url+'pagination_re',{method:'POST',body:new URLSearchParams({pageId:'0',lotteryID:'12',resultID:id,lastsegment:'5'}),signal:AbortSignal.timeout(5000)})).text()}catch{}
 return Response.json(read(page,history),{headers:{'Netlify-CDN-Cache-Control':'public,max-age=600'}})
 }catch{return Response.json([],{status:503})}
}
