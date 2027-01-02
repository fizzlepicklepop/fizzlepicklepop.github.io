import os
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE') or None,args=['--no-sandbox','--disable-dev-shm-usage'])
 for width,height,ipad in [(1366,1024,True),(1180,820,True),(667,375,False),(844,390,False),(1440,900,None)]:
  c=b.new_context(viewport={'width':width,'height':height},screen={'width':width,'height':height},is_mobile=ipad is not None,has_touch=ipad is not None,device_scale_factor=1)
  if ipad:c.add_init_script("""Object.defineProperty(navigator,'platform',{get:()=> 'MacIntel'});Object.defineProperty(navigator,'maxTouchPoints',{get:()=>5});Object.defineProperty(navigator,'userAgent',{get:()=> 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15'});""")
  a=c.new_page()
  errors=[];a.on('pageerror',lambda e:errors.append(str(e)))
  a.goto('http://127.0.0.1:8766/index.html',wait_until='domcontentloaded')
  a.select_option('#modeSelect','4');a.evaluate("()=>{if(typeof chooseOpeningSeat==='function')chooseOpeningSeat=()=>0;}");a.click('#startBtn')
  a.wait_for_function('G&&canLocalAct()')
  assert a.evaluate('document.body.classList.contains("mobile-layout")')==(ipad is not None)
  a.evaluate('G.boards.forEach((b,i)=>{b.km=[975,800,650,250][i];b.count200=2});renderAll()')
  a.wait_for_timeout(1400)
  geo=a.evaluate("""()=>({view:[innerWidth,innerHeight],vh:visualViewport.height,app:document.querySelector('.app-shell').getBoundingClientRect().toJSON(),root:getComputedStyle(document.documentElement).backgroundColor,head:getComputedStyle(document.querySelector('header')).backgroundColor,body:getComputedStyle(document.body).backgroundColor,hand:document.querySelector('.hand-dock').getBoundingClientRect().toJSON(),score:[...document.querySelectorAll('.km-badge')].map(x=>({size:parseFloat(getComputedStyle(x).fontSize),text:x.textContent,inside:x.getBoundingClientRect().right<=x.closest('.player-zone').getBoundingClientRect().right}))})""")
  assert all(x['inside'] and x['size']>=17 for x in geo['score']),geo
  if ipad is not None:
   assert geo['head']=='rgb(20, 18, 56)' and geo['body']=='rgb(20, 18, 56)',geo
   assert abs(geo['app']['bottom']-geo['vh'])<=1 and geo['hand']['bottom']<=geo['vh']+1,geo
   assert a.locator('meta[name=apple-mobile-web-app-status-bar-style]').get_attribute('content')=='black'
  print(width,height,'iPad desktop UA' if ipad else 'phone/desktop','score font=',geo['score'][0]['size'],'app bottom=',geo['app']['bottom'],flush=True)
  a.screenshot(path=f'layout-{width}.png')
  if ipad:
   a.set_viewport_size({'width':width,'height':height-91});a.wait_for_timeout(250)
   assert a.evaluate("Math.abs(document.querySelector('.app-shell').getBoundingClientRect().bottom-visualViewport.height)<=1")
  assert not errors,errors
  c.close()
 b.close()
