from playwright.sync_api import sync_playwright
# Run from repository root with Python Playwright, Chromium and npm qrcode CLI on PATH.
import tomllib, os, tempfile
csp=tomllib.load(open('netlify.toml','rb'))['headers'][0]['values']
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.getenv('CHROMIUM_BIN'),args=['--no-sandbox'])
 p=b.new_page(has_touch=True,viewport={"width":390,"height":844})
 errors=[]; p.on('pageerror',lambda e:errors.append(str(e)))
 from urllib.parse import urlsplit
 from pathlib import Path
 block_wasm=False
 def serve(r):
  path=urlsplit(r.request.url).path
  if block_wasm and path.endswith('.wasm'):return r.abort()
  if path=='/':return r.fulfill(path='public/index.html',headers=csp,content_type='text/html')
  if '..' not in path and Path('public'+path).is_file():return r.fulfill(path='public'+path,headers=csp)
  return r.abort()
 p.route('**/*',serve)
 p.add_init_script("""window.engines=[];window.Worker=class extends Worker { constructor(...args){super(...args);this.addEventListener('message',e=>engines.push(e.data.engine))}}""")
 p.goto('http://localhost:8675/')
 p.wait_for_timeout(500)
 import subprocess,base64
 p.set_default_timeout(8000)
 tmp=tempfile.TemporaryDirectory()
 filename=tmp.name+'/test.png'
 def feed(q,variant='normal'):
  subprocess.check_call(['qrcode','-t','png','-o',filename,q])
  data=base64.b64encode(Path(filename).read_bytes()).decode()
  p.evaluate("""async ([data,variant])=>{
   window.testImg=new Image();testImg.src='data:image/png;base64,'+data;await testImg.decode()
   const c=document.createElement('canvas');c.width=c.height=480
   const ctx=c.getContext('2d')
   ctx.fillStyle='white';ctx.fillRect(0,0,480,480)
   ctx.translate(240,240)
   if(variant==='inverted')ctx.filter='invert(1)'
   if(variant==='angled')ctx.rotate(0.46)
   const size=variant==='small'?140:340
   ctx.drawImage(testImg,-size/2,-size/2,size,size)
   window.teststream=c.captureStream(10)
   navigator.mediaDevices.getUserMedia=async()=>teststream
   window.BarcodeDetector=undefined
  }""",[data,variant])
  p.click('#openLive')
 feed('https://www.dlb.lk/check?game=ada-kotipathi&draw=3217&numbers=Y17246068')
 def direct_result():
  p.wait_for_selector('#answer:visible')
  assert p.is_hidden('#details') and p.is_hidden('#liveDialog')
  assert p.locator('#answer .balls').count()==2
  assert p.is_hidden('#check')
 direct_result()
 print('engine',p.evaluate('engines'))
 assert p.evaluate("engines[0]==='zxing'")
 assert p.evaluate("rowLetter.value==='Y'&&entry.value==='17 24 60 68'&&otherDraw.value==='3217'&&teststream.getTracks()[0].readyState==='ended'")
 p.reload()
 p.set_input_files('#file',filename)
 direct_result()
 assert p.evaluate("entry.value==='17 24 60 68'&&rowLetter.value==='Y'")
 p.reload()
 feed('Game: Ada Kotipathi; Draw No.: 3217; Numbers: Y17246068')
 direct_result()
 assert p.evaluate("entry.value==='17 24 60 68'&&rowLetter.value==='Y'")
 p.reload()
 for variant in ['angled','small','inverted','fallback']:
  block_wasm=variant=='fallback'
  feed('https://www.dlb.lk/check?game=ada-kotipathi&draw=3217&numbers=Y17246068',variant)
  direct_result()
  assert p.evaluate('engines[0]')==('jsqr' if block_wasm else 'zxing')
  assert p.evaluate("entry.value==='17 24 60 68'&&rowLetter.value==='Y'")
  print(variant,'passed')
  p.reload()
 block_wasm=False
 # Synthetic DLB positional format. Do not commit users' ticket identifiers.
 feed('KAPRUKA 2567 2026/12/30 2567000000000000 02 10 32 61 B 07 0123456 000123 004567 www.dlb.lk')
 direct_result()
 assert p.evaluate('[draw.value, $("letter").value, $("super").value, balls.map(i=>i.value), serial.map(i=>i.value)]')==['2567','B','07',['02','10','32','61'],['0123456','000123','004567']]
 assert p.is_visible('#answer')
 p.click('.giftDetails summary')
 assert p.locator('.giftRule b').all_text_contents()==['0123456','000123','004567']
 assert 'රු. 100,000' in p.inner_text('.giftDetails')
 assert p.locator('.giftDetails a').get_attribute('href')=='https://www.dlb.lk/news_detail/423/si'
 assert p.locator('.giftWin').count()==0
 p.reload()
 feed('KAPRUKA 2567 2026/12/29 2567000000000000 02 10 32 61 B 07 www.dlb.lk')
 p.wait_for_selector('#liveNote:has-text("කියෙව්වා")')
 assert p.is_hidden('#ticket') and p.is_hidden('#answer')
 p.click('#liveClose')
 feed('https://evil.example/123')
 p.wait_for_selector("#liveNote:has-text(\"කියෙව්වා\")")
 assert p.is_hidden('#boardLink')
 p.click('#liveClose')
 assert p.evaluate("teststream.getTracks()[0].readyState==='ended'")
 feed('https://www.nlb.lk/results?id=555')
 p.wait_for_selector('#boardLink')
 p.click('#liveRead')
 assert p.evaluate("cv.width===480&&teststream.getTracks()[0].readyState==='ended'")
 p.reload()
 p.wait_for_timeout(300)
 p.evaluate("() => { navigator.mediaDevices.getUserMedia=async()=>{throw Error('denied')} }")
 p.click('#openLive')
 p.wait_for_timeout(200)
 assert p.inner_text('#liveRead')=='ෆොටෝ එකක් ගන්න'
 p.click('#liveClose')
 p.wait_for_timeout(500)
 assert not errors,errors
 tmp.cleanup()
 print('QR suite passed')
