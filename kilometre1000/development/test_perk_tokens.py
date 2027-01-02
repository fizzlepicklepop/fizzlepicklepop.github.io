"""Check the supplied earned-medal art, responsive geometry and read-only inspection."""
import os
from playwright.sync_api import sync_playwright
URL='http://127.0.0.1:8766/mock.html'
FIXTURE="""()=>{const cards=[...cardCatalog.values()],keys=Object.keys(SAFETY_UI);G.boards.forEach((b,i)=>{b.km=[975,800,650,250][i];b.count200=2;b.battle=cards.find(c=>c.key==='flatTire');b.speed=cards.find(c=>c.key==='speedLimit');b.safeties=keys.map((k,j)=>({key:k,title:SAFETY_UI[k].name,coupFourre:j===3}));});G.discardMode=false;renderAll()}"""
CHECK="""()=>{const r=e=>e.getBoundingClientRect(),contains=(a,b)=>a.left>=b.left-1&&a.right<=b.right+1&&a.top>=b.top-1&&a.bottom<=b.bottom+1;const badges=[...document.querySelectorAll('.safety-protection')],piles=[...document.querySelectorAll('.mini-card')];return {badges:badges.length,diameters:badges.map(b=>Math.round(r(b).width)),square:badges.every(b=>Math.abs(r(b).width-r(b).height)<1),art:badges.every(b=>{const s=b.querySelector('svg.perk-token');return s&&s.querySelector('use').getAttribute('href')==='#mb-perk-sheet'&&Math.abs(r(s).width-r(b).width)<1}),fits:badges.every(b=>contains(r(b),r(b.closest('.player-zone')))),piles:piles.every(b=>contains(r(b),r(b.closest('.player-zone')))&&r(b).height>=18),scroll:[...document.querySelectorAll('.player-zone')].map(z=>[z.clientHeight,z.scrollHeight])}}"""
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE') or None,args=['--no-sandbox','--disable-dev-shm-usage'])
 for w,h,touch in [(1920,1080,False),(1440,850,False),(1366,1024,True),(1180,820,True),(1024,768,True),(932,430,True),(844,390,True),(667,375,True),(844,320,True),(844,286,True),(720,240,True),(667,220,True)]:
  c=b.new_context(viewport={'width':w,'height':h},screen={'width':w,'height':h},has_touch=touch,device_scale_factor=1,reduced_motion='reduce')
  page=c.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto(URL);page.click('#onlineBtn');page.fill('#mpName','Driver');page.select_option('#mpMode','4');page.click('#mpCreate');page.wait_for_function('MP.role==="host"&&MP.room');page.evaluate("()=>{if(typeof chooseOpeningSeat==='function')chooseOpeningSeat=()=>0;}");page.click('#mpStart');page.wait_for_function('G&&canLocalAct()')
  assert page.locator('.safety-protection').count()==0
  page.evaluate(FIXTURE);page.wait_for_timeout(1150)
  geo=page.evaluate(CHECK);print(w,h,geo,flush=True)
  page.screenshot(path=f'perks-{w}x{h}.png')
  assert geo['badges']==16 and geo['art'] and geo['square'] and geo['fits'] and geo['piles'],geo
  assert min(geo['diameters'])>=14,geo
  assert page.locator('.safety-protection.cf .prot-coup').count()==4
  assert page.evaluate("document.querySelectorAll('#mb-perk-sheet').length===1")
  # Inspect each of the four mapped tokens without changing any race data.
  snapshot=page.evaluate("JSON.stringify([G.turn,G.players[0].hand.map(c=>c.id),G.boards.map(b=>b.km)])")
  for key,name in [('rightOfWay','Right of Way'),('gasTank','Extra Tank'),('punctureProof','Puncture-Proof'),('flyingAce','Driving Ace')]:
   page.locator(f'[data-board="0"] [data-safety="{key}"]').click()
   assert page.locator('#perkInspector').is_visible()
   assert page.locator('#perkInspectorName').inner_text()==name
   assert page.locator('#perkInspectorArt .perk-token use').get_attribute('transform')==page.locator(f'[data-board="0"] [data-safety="{key}"] use').get_attribute('transform')
   assert page.locator('#perkInspectorCoup').is_visible()==(key=='flyingAce')
   assert page.evaluate("document.querySelector('#perkInspector').getBoundingClientRect().bottom<=visualViewport.height+1")
   if key=='rightOfWay' and h in (1024,390,220):page.screenshot(path=f'perk-inspector-{w}x{h}.png')
   page.click('#perkInspectorClose')
   assert not page.locator('#perkInspector').is_visible()
  assert snapshot==page.evaluate("JSON.stringify([G.turn,G.players[0].hand.map(c=>c.id),G.boards.map(b=>b.km)])")
  assert not errors,errors
  c.close()
 print('PASS all earned perk token size/inspect checks',flush=True)
 b.close()
