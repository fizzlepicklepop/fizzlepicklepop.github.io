from playwright.sync_api import sync_playwright
import os
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE') or None,args=['--no-sandbox','--disable-dev-shm-usage'])
 c=b.new_context(viewport={'width':844,'height':390},screen={'width':844,'height':390},is_mobile=True,has_touch=True,device_scale_factor=1,service_workers='allow')
 page=c.new_page()
 page.on('pageerror',lambda e:print('PAGE ERROR',e,flush=True))
 page.goto('http://127.0.0.1:8766/index.html',wait_until='load')
 page.wait_for_function('document.body.classList.contains("mobile-layout")')
 assert page.locator('#rotateOverlay').is_hidden()
 manifest=page.evaluate("fetch('./manifest.webmanifest').then(r=>r.json())")
 assert manifest['display']=='standalone' and manifest['orientation']=='landscape'
 page.wait_for_function('!!navigator.serviceWorker.controller',timeout=15000)
 print('PWA controller ready',page.evaluate("navigator.serviceWorker.controller.scriptURL"),flush=True)
 print('Cached assets',page.evaluate("caches.keys().then(async keys=>{const c=await caches.open(keys[0]);return (await c.keys()).map(x=>x.url)})"),flush=True)
 # Start 4 players local and capture complete layout
 page.select_option('#modeSelect','4')
 page.evaluate("()=>{if(typeof chooseOpeningSeat==='function')chooseOpeningSeat=()=>0;}");page.click('#startBtn')
 page.wait_for_function('G && canLocalAct()')
 assert page.locator('#boardSvg').get_attribute('viewBox').split()[-1] in ('70','88')
 assert page.locator('.player-zone').count()==4
 page.wait_for_timeout(1100)
 page.screenshot(path='mobile-race-844.png')
 print('Mobile geometry',page.evaluate("({viewport:[innerWidth,innerHeight], app:document.querySelector('.app-shell').getBoundingClientRect().toJSON(), players:[...document.querySelectorAll('.player-zone')].map(x=>x.getBoundingClientRect().toJSON()),hand:document.querySelector('.hand-cards').getBoundingClientRect().toJSON()})"),flush=True)
 page.locator('#handCards .card').filter(has_text='Green Light').first.click()
 page.wait_for_function('G.boards[0].battle?.key==="greenLight"')
 page.wait_for_timeout(500)
 page.screenshot(path='mobile-race-inplay.png')
 # rotate portrait then back; overlay visible only in portrait
 page.set_viewport_size({'width':390,'height':844});page.wait_for_timeout(300)
 assert page.locator('#rotateOverlay').is_visible()
 assert page.evaluate('document.querySelector(".app-shell").inert && !canLocalAct()')
 page.screenshot(path='mobile-rotate.png')
 page.set_viewport_size({'width':844,'height':390});page.wait_for_timeout(300)
 assert page.locator('#rotateOverlay').is_hidden()
 assert page.evaluate('!document.querySelector(".app-shell").inert')
 # Offline shell reload and CPU gameplay
 c.set_offline(True)
 page.reload(wait_until='load')
 page.wait_for_function('!!navigator.serviceWorker.controller && document.body.classList.contains("mobile-layout")')
 page.evaluate("()=>{if(typeof chooseOpeningSeat==='function')chooseOpeningSeat=()=>0;}");page.click('#startBtn');page.wait_for_function('G && canLocalAct()')
 print('Offline reload + CPU play PASS',flush=True)
 c.set_offline(False)
 # desktop uses original track and colors 
 d=b.new_context(viewport={'width':1440,'height':900},service_workers='allow').new_page()
 d.on('pageerror',lambda e:print('DESKTOP ERROR',e,flush=True))
 d.goto('http://127.0.0.1:8766/index.html',wait_until='domcontentloaded')
 d.select_option('#modeSelect','4');d.evaluate("()=>{if(typeof chooseOpeningSeat==='function')chooseOpeningSeat=()=>0;}");d.click('#startBtn');d.wait_for_function('G && canLocalAct()')
 assert d.locator('#boardSvg').get_attribute('viewBox')=='0 0 1000 560'
 assert d.evaluate("[...document.querySelectorAll('.player-zone')].every((z,i)=>z.style.getPropertyValue('--seat-color')===G.boards[i].char.color)")
 d.wait_for_timeout(1100);d.screenshot(path='desktop-accent.png')
 print('Desktop original track and token accents PASS',flush=True)
 # also validate smaller landscape phone and setup online menu scroll
 small=b.new_context(viewport={'width':667,'height':375},screen={'width':667,'height':375},is_mobile=True,has_touch=True,device_scale_factor=1).new_page()
 small.goto('http://127.0.0.1:8766/index.html',wait_until='domcontentloaded')
 small.select_option('#modeSelect','4');small.evaluate("()=>{if(typeof chooseOpeningSeat==='function')chooseOpeningSeat=()=>0;}");small.click('#startBtn');small.wait_for_function('G && canLocalAct()');small.wait_for_timeout(1000)
 small.screenshot(path='mobile-race-667.png')
 print('PASS',flush=True)
 b.close()
