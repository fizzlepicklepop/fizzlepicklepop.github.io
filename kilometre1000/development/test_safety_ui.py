"""Visual state + actual gameplay checks for the v2.3 card UI."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright
URL=os.environ.get('MB_TEST_URL','http://127.0.0.1:8766/index.html')
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE') or None,args=['--no-sandbox','--disable-dev-shm-usage'])
 for width,height,mobile in [(1440,900,False),(1024,768,False),(667,375,True),(844,390,True),(1180,820,True),(1366,1024,True),(600,320,True)]:
  ctx=b.new_context(viewport={'width':width,'height':height},screen={'width':width,'height':height},is_mobile=mobile,has_touch=mobile,device_scale_factor=1,reduced_motion='reduce')
  if mobile and width>=1000:ctx.add_init_script("""Object.defineProperty(navigator,'platform',{get:()=>'MacIntel'});Object.defineProperty(navigator,'maxTouchPoints',{get:()=>5});Object.defineProperty(navigator,'userAgent',{get:()=>'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15'});""")
  page=ctx.new_page()
  errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto(URL,wait_until='domcontentloaded')
  page.select_option('#modeSelect','4');page.evaluate("()=>{if(typeof chooseOpeningSeat==='function')chooseOpeningSeat=()=>0;}");page.click('#startBtn');page.wait_for_function('G&&canLocalAct()')
  page.evaluate("""()=>{
    const keys=Object.keys(SAFETY_UI), cards=[...cardCatalog.values()];
    G.players[localSeat].hand=[...keys.map(k=>cards.find(c=>c.key===k)),...cards.filter(c=>c.key==='greenLight').slice(0,3)];
    for(let i=0;i<4;i++){G.boards[i].safeties=[{key:keys[i],title:SAFETY_UI[keys[i]].name,coupFourre:i===3}];G.boards[i].km=100*(i+1);}
    G.discardMode=false;renderAll();
  }""")
  page.evaluate('document.fonts.ready')
  assert page.evaluate("document.fonts.check('900 16px Roboto')")
  assert page.locator('.card.safety .card-effect').count()==4
  assert page.locator('.player-zone .safety-protection').count()==4
  assert page.locator('.player-zone .safety-protection.cf .prot-coup').count()==1
  assert page.locator('#handCards .card.safety .card-effect').all_inner_texts()==['No Stop / speed limit\nNo Go needed\n+ Extra turn','Immune to Out of Gas\n+ Extra turn','Immune to Flat Tire\n+ Extra turn','Immune to Accident\n+ Extra turn']
  assert page.evaluate("getComputedStyle(document.body).fontFamily.includes('Roboto')")
  assert page.evaluate("getComputedStyle(document.querySelector('.board-pane')).backgroundImage.includes('conic-gradient')") != (mobile or width<1440 or height<850)
  geo=page.evaluate("""()=>[...document.querySelectorAll('.card.safety')].map(c=>({title:c.querySelector('.card-title').innerText,art:c.querySelector('.card-art-ring').getBoundingClientRect().height,banner:c.querySelector('.card-banner').getBoundingClientRect().height,card:c.clientHeight,content:c.scrollHeight,clipped:c.querySelector('.card-banner').getBoundingClientRect().bottom>c.getBoundingClientRect().bottom+2}))""")
  print(width,height,geo,flush=True)
  assert all(not x["clipped"] and x["art"]>=12 for x in geo),geo
  page.wait_for_timeout(1300)
  page.screenshot(path=f'safety-{width}.png')
  page.click('#discardModeBtn')
  assert page.locator('body.discard-active').count()==1
  assert page.locator('#turnCue').inner_text()=='⚠ DISCARD MODE'
  assert page.locator('#discardModeBtn').get_attribute('aria-pressed')=='true'
  assert len(page.locator('.card.safety .card-effect').all_inner_texts())==4
  page.screenshot(path=f'discard-{width}.png')
  page.click('#discardModeBtn')
  assert page.locator('body.discard-active').count()==0
  assert page.locator('#discardModeBtn').get_attribute('aria-pressed')=='false'
  page.click('#discardModeBtn')
  page.locator('.card.safety').first.click()
  page.wait_for_function('!canLocalAct()')
  assert page.locator('body.discard-active').count()==0
  assert not errors,errors
  ctx.close()
 # Play a real Safety, then verify it appears only on the correct player's board.
 ctx=b.new_context(viewport={'width':1440,'height':900},reduced_motion='reduce')
 page=ctx.new_page();page.goto(URL);page.evaluate("()=>{if(typeof chooseOpeningSeat==='function')chooseOpeningSeat=()=>0;}");page.click('#startBtn');page.wait_for_function('G&&canLocalAct()')
 page.evaluate("""()=>{const c=[...cardCatalog.values()].find(c=>c.key==='gasTank');G.players[localSeat].hand=[c];G.discardMode=false;renderAll()}""")
 assert page.locator('[data-safety="gasTank"]').count()==0
 page.locator('.card.safety').click()
 page.wait_for_function("G.boards[0].safeties.some(x=>x.key==='gasTank')")
 assert page.locator('[data-board="0"] [data-safety="gasTank"]').count()==1
 assert page.locator('[data-board="1"] [data-safety="gasTank"]').count()==0
 page.wait_for_function('canLocalAct()')
 print('PASS: all seven viewports, safety play/extra turn, discard-mode pulse state and local-only clear',flush=True)
 b.close()
