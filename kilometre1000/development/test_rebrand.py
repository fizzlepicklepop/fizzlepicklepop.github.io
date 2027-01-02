"""All twenty supplied artwork positions, title and cache/network compatibility."""
import os
from playwright.sync_api import sync_playwright
URL='http://127.0.0.1:8766/index.html'
ROWS=[
 ['d25','d50','d75','d100','d200'],
 ['redLight','speedLimit','outOfGas','flatTire','accident'],
 ['greenLight','endLimit','gas','spareTire','repair'],
 ['back','rightOfWay','gasTank','punctureProof','flyingAce']]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE') or None,args=['--no-sandbox','--disable-dev-shm-usage'])
 for w,h,touch in [(1920,1080,False),(1366,1024,True),(844,390,True),(667,220,True)]:
  c=b.new_context(viewport={'width':w,'height':h},screen={'width':w,'height':h},has_touch=touch,device_scale_factor=1,reduced_motion='reduce')
  page=c.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto(URL);page.wait_for_function('document.fonts.status==="loaded"')
  assert page.title()=='Kilometre 1000'
  assert page.locator('#setupModal h1').inner_text()=='Kilometre 1000'
  assert 'Kilometre 1000' in page.locator('header .logo').inner_text()
  assert page.locator('meta[name="apple-mobile-web-app-title"]').get_attribute('content')=='Kilometre 1000'
  manifest=page.evaluate("fetch('./manifest.webmanifest').then(r=>r.json())")
  assert manifest['name']==manifest['short_name']=='Kilometre 1000'
  assert page.evaluate("document.querySelector('#mb-card-sheet').getAttribute('width')==='2048'&&document.querySelector('#mb-card-sheet').getAttribute('height')==='2048'")
  # Verify the stable previous signaling namespace, with no change to room protocol.
  assert page.evaluate("btoa(MP_APP)")=='cm9hZC1yYWNlL21pbGxlLWJvcm5lcy1icm93c2VyLW1wLXYyLTIwMjc='
  assert page.evaluate("MP_VERSION===2")
  assert page.evaluate("!/[éèêëÉÈÊË]/.test(document.querySelector('#cfBanner').innerText)")
  assert page.evaluate("document.querySelectorAll('#deckBackArt .card-face-svg').length===1")
  assert page.evaluate("document.querySelectorAll('#deckBackArt rect').length===2")
  page.select_option('#modeSelect','4');page.evaluate("()=>{if(typeof chooseOpeningSeat==='function')chooseOpeningSeat=()=>0;}");page.click('#startBtn');page.wait_for_function('G&&canLocalAct()')
  for r,row in enumerate(ROWS):
   if w==1920:
    page.evaluate("""keys=>{const cards=[...cardCatalog.values()];G.players[0].hand=keys.filter(k=>k!=='back').map(k=>cards.find(c=>c.key===k));G.discardMode=false;renderAll()}""",row)
    page.wait_for_timeout(200);page.screenshot(path=f'new-card-row-{r}.png')
   for col,key in enumerate(row):
    assert page.evaluate("(k)=>cardSVG(k).includes('#mb-card-sheet')",key)
    xy=page.evaluate("(k)=>CARD_SHEET[k]",key)
    assert xy[0] in [71,458,844,1231,1618] and xy[1] in [66,556,1045,1534]
    assert xy[0]+xy[2]<=2048 and xy[1]+xy[3]<=2048
  page.evaluate("""()=>{const cards=[...cardCatalog.values()],keys=Object.keys(SAFETY_UI);G.players[0].hand=[...keys.map(k=>cards.find(c=>c.key===k)),...cards.filter(c=>c.key==='d100').slice(0,3)];G.boards.forEach((b,i)=>{b.km=[975,800,650,250][i];b.count200=2;b.battle=cards.find(c=>c.key==='flatTire');b.speed=cards.find(c=>c.key==='speedLimit');b.safeties=keys.map(k=>({key:k,title:SAFETY_UI[k].name,coupFourre:false}));});G.discardMode=false;renderAll()}""")
  page.wait_for_timeout(1200)
  geo=page.evaluate("""()=>{const r=e=>e.getBoundingClientRect(),q=s=>document.querySelector(s),contains=(a,b)=>a.left>=b.left-1&&a.right<=b.right+1&&a.top>=b.top-1&&a.bottom<=b.bottom+1;return {cards:q('#handCards .card').offsetHeight,all:[...document.querySelectorAll('.card.safety')].every(c=>r(c.querySelector('.card-banner')).bottom<=r(c).bottom+1),perks:[...document.querySelectorAll('.safety-protection')].every(e=>contains(r(e),r(e.closest('.player-zone')))),deck:contains(r(q('#deckCount')),r(q('#deckStack'))),bottom:r(q('.app-shell')).bottom,height:visualViewport.height}}""")
  assert geo['all'] and geo['perks'] and geo['deck'] and abs(geo['bottom']-geo['height'])<=1,geo
  print(w,h,geo,flush=True);page.screenshot(path=f'kilometre-{w}x{h}.png')
  assert not errors,errors
  c.close()
 print('PASS all artwork mappings, renamed brand, prior signaling key, deck count and responsive layout',flush=True)
 b.close()
