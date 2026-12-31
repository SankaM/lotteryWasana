import os
from playwright.sync_api import sync_playwright
import tomllib
csp=tomllib.load(open('netlify.toml','rb'))['headers'][0]['values']
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.getenv('CHROMIUM_BIN'))
 p=b.new_page(has_touch=True,viewport={"width":390,"height":844})
 errors=[]; p.on('pageerror',lambda e:errors.append(str(e)))
 p.route('**/*',lambda r: r.fulfill(path='public/index.html',headers=csp,content_type='text/html') if r.request.url.endswith('/') else r.fulfill(path='public/'+r.request.url.split('/')[-1].split('?')[0]) if r.request.url.split('/')[-1].split('?')[0] in ['prizes.js','layout.js','app.js','games.js','archive.json','draws.json'] else r.abort())
 # Frozen calendar and simulated missing dates, foreign game and delayed responses.
 p.clock.set_fixed_time("2027-01-01T01:00:00Z")
 pending=[]
 def respond(route):
  if 'game=ayubo&month=2026-12' in route.request.url:
   pending.append(route)
  else:route.fulfill(json=[])
 p.route('**/lotteries?*',respond)
 p.goto('http://localhost:8675/')
 p.set_default_timeout(5000)
 p.click('#manual')
 p.select_option('#game','ayubo')
 p.wait_for_selector('#otherDraw option[value="79"]',state='attached')
 p.select_option('#otherDraw','79')
 p.select_option('#game','govisetha')
 p.select_option('#otherDraw','4659')
 assert pending
 def sample(game,num,date):
  return dict(game=game,draw=num,date=date,tag='A',numbers=['1','2','3','4'],extra='')
 pending[0].fulfill(json=[sample('ayubo','81','2026-Dec-31'),sample('ayubo','79','2026-Dec-29'),sample('ayubo','82','2026-Dec-32'),sample('ayubo','83','2026-Nov-20'),sample('nlb-jaya','72','2026-Dec-22')])
 p.wait_for_timeout(250)
 assert p.input_value('#otherDraw')=='4659'
 p.select_option('#game','ayubo')
 assert p.input_value('#otherDraw')==''
 options=p.locator('#otherDraw option').all_text_contents()
 assert options[1:]==['#81 · 2026/12/31 · ආයුබෝ','#79 · 2026/12/29 · ආයුබෝ'],options
 assert not errors,errors
 print('Passed delayed response, gap, game, date and selection checks')
 # Official Kapruka rows must survive an incomplete or conflicting secondary feed.
 p.select_option('#game','kapruka')
 for official_first in [True,False]:
  p.evaluate("""first=>{
    rows.clear()
    const dlb={draw:'2568',date:'2026-Dec-31',letter:'R',balls:[19,20,45,73],superNo:27}
    const secondary=()=>{monthlyResults.set('kapruka:2026-12',new Set(['2568:2026-12-30','7777:2026-12-31']))
      populate([{...dlb,monthly:true,letter:'X',date:'2026-Dec-30'},{...dlb,monthly:true,draw:'7777'}])}
    if(first)populate([dlb],true)
    secondary()
    if(!first)populate([dlb],true)
  }""",official_first)
  assert p.locator('#draw option').all_text_contents()[1:]==['#2568 · 2026/12/31 · කප්රුක']
  assert p.evaluate("rows.get('2568').letter")=='R'
 assert not errors,errors
 print('Passed DLB priority in both response orders')
 assert '#2568' in p.inner_text('#drawSummary')
 assert 'DLB' in p.inner_text('#drawSummary')
 assert p.locator('#draw optgroup').count()==1
 p.select_option('#draw','2568')
 assert 'තෝරාගත්' in p.inner_text('#drawSummary')
 p.select_option('#game','ayubo')
 assert '#81' in p.inner_text('#otherDrawSummary')
 p.select_option('#otherDraw','79')
 assert '#79' in p.inner_text('#otherDrawSummary')
 assert p.locator('#otherDraw optgroup').count()==1
 assert not errors,errors
 print('Visible selected and latest draws passed')
