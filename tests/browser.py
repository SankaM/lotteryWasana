import os
from playwright.sync_api import sync_playwright
import tomllib
csp=tomllib.load(open('netlify.toml','rb'))['headers'][0]['values']
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.getenv('CHROMIUM_BIN'))
 p=b.new_page(has_touch=True,viewport={"width":390,"height":844})
 errors=[]; p.on('pageerror',lambda e:errors.append(str(e)))
 p.route('**/*',lambda r: r.fulfill(path='public/index.html',headers=csp,content_type='text/html') if r.request.url.endswith('/') else r.fulfill(path='public/'+r.request.url.split('/')[-1].split('?')[0]) if r.request.url.split('/')[-1].split('?')[0] in ['prizes.js','layout.js','app.js','games.js','archive.json','draws.json'] else r.abort())
 p.goto('http://localhost:8675/')
 p.wait_for_timeout(500)
 import json
 p.set_default_timeout(10000)
 p.emulate_media(reduced_motion='reduce')
 a=json.load(open('public/archive.json'))
 for g in sorted(set(d['game'] for d in a)):
  d=next(d for d in a if d['game']==g)
  p.click('#manual')
  p.select_option('#game',g)
  if g=='kapruka':
   p.select_option('#draw','2566')
   assert p.locator('#ticket input:not(#letter):not([inputmode="numeric"])').count()==0
   p.fill('#letter' ,'V');p.fill('#super','01')
   for i,v in enumerate(['04','25','02','03']):p.locator('#numbers input').nth(i).fill(v)
   p.click('#check')
  else:
   p.select_option('#otherDraw',d['draw'])
   t=d['tag']
   if len(t)>1:p.select_option('#sign',t);t=''
   extra=d['extra']
   assert p.locator('#row').get_attribute('inputmode')=='numeric'
   assert p.is_visible('#rowLetter')==bool(t)
   if t:p.select_option('#rowLetter',t)
   p.fill('#row',''.join([extra if g=='mega-power' else '',*d['numbers'],extra if g!='mega-power' else '']).strip())
   p.click('#other .primary')
  p.wait_for_selector('#answer:visible')
  link=p.locator('#answer .verifyResult a')
  board=p.evaluate('catalogue[game.value][0]')
  assert link.count()==1 and link.is_visible() and link.inner_text()==board
  assert link.get_attribute('href')==('https://www.dlb.lk/lottery/si' if board=='DLB' else 'https://www.nlb.lk/')
  result=p.locator('#answer').inner_text()
  print(g, result.splitlines()[1],errors)
  assert ('2,000' in result if g=='kapruka' else 'සියල්ල ගැළපෙනවා' in result)
  p.click('#answer button')
 assert not errors
 # Exercise the parsed OCR handoff with a complete row and an incomplete draw.
 p.select_option("#game","")
 assert p.evaluate("""() => scanGames({text:'AYUBO\\n79\\nP 3 9 9 5'})""") is True
 p.wait_for_selector('#answer:visible')
 assert '500,000' in p.locator('#answer').inner_text()
 p.click('#answer button')
 assert p.evaluate("""() => scanGames({text:'AYUBO\\nP 3 9 9 5'})""") is not True
 assert not p.locator('#answer').is_visible()
 assert not errors
 print('All manual entries and parsed OCR handoff passed')
