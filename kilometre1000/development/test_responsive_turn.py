"""Responsive layout selection, all four played perk icons, and turn cue regression."""
import os
from playwright.sync_api import sync_playwright
URL='http://127.0.0.1:8766/mock.html'
FIXTURE="""()=>{const cards=[...cardCatalog.values()],keys=Object.keys(SAFETY_UI);G.boards.forEach((b,i)=>{b.km=[975,800,650,250][i];b.count200=2;b.battle=cards.find(c=>c.key==='flatTire');b.speed=cards.find(c=>c.key==='speedLimit');b.safeties=keys.map((k,j)=>({key:k,title:SAFETY_UI[k].name,coupFourre:j===3}));});G.discardMode=false;renderAll()}"""
GEOMETRY="""()=>{const q=s=>document.querySelector(s),r=e=>e.getBoundingClientRect(),contains=(a,b)=>a.left>=b.left-1&&a.right<=b.right+1&&a.top>=b.top-1&&a.bottom<=b.bottom+1;const grid=q('#playersGrid'),zones=[...grid.children],safeties=[...grid.querySelectorAll('.safety-protection')];return {mobile:document.body.classList.contains('mobile-layout'),track:q('#boardSvg').getAttribute('viewBox'),rotation:q('#rotateOverlay').getBoundingClientRect().height,appBottom:r(q('.app-shell')).bottom,view:visualViewport.height,grid:[grid.clientHeight,grid.scrollHeight],badges:safeties.length,visible:safeties.every(e=>contains(r(e),r(e.closest('.player-zone')))&&contains(r(e),r(grid))),badgeWidths:safeties.map(e=>Math.round(r(e).width)),piles:[...grid.querySelectorAll('.mini-card')].map(e=>Math.round(r(e).height)),pilesVisible:[...grid.querySelectorAll('.mini-card')].every(e=>contains(r(e),r(e.closest('.player-zone')))),zoneScroll:zones.map(z=>[z.clientHeight,z.scrollHeight]),bg:getComputedStyle(q('.app-shell')).backgroundColor,pulse:getComputedStyle(q('.hand-dock')).animationName}}"""
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE') or None,args=['--no-sandbox','--disable-dev-shm-usage'])
 for w,h,touch,compact in [(1366,1024,False,True),(1376,1032,False,True),(1600,1000,True,True),(1280,720,False,True),(1024,768,False,True),(1520,780,False,True),(1440,850,False,False),(1440,900,False,False),(1920,1080,False,False),(800,1000,False,True),(600,800,False,True)]:
  c=b.new_context(viewport={'width':w,'height':h},screen={'width':w,'height':h},has_touch=touch,device_scale_factor=1,reduced_motion='reduce')
  page=c.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto(URL);page.click('#onlineBtn');page.fill('#mpName','Driver');page.select_option('#mpMode','4');page.click('#mpCreate');page.wait_for_function('MP.role==="host"&&MP.room');page.evaluate("()=>{if(typeof chooseOpeningSeat==='function')chooseOpeningSeat=()=>0;}");page.click('#mpStart');page.wait_for_function('G&&canLocalAct()')
  page.evaluate(FIXTURE);page.wait_for_timeout(1100)
  geo=page.evaluate(GEOMETRY);print(w,h,geo,flush=True)
  page.screenshot(path=f'responsive-{w}x{h}.png')
  assert geo['mobile']==compact and geo['rotation']==0,geo
  assert (geo['track']=='0 0 1000 560')!=compact,geo
  assert geo['badges']==16 and geo['visible'] and min(geo['badgeWidths'])>=14,geo
  assert geo['pilesVisible'] and min(geo['piles'])>=18,geo
  assert abs(geo['appBottom']-geo['view'])<=1 and geo['grid'][1]<=geo['grid'][0]+1,geo
  assert geo['pulse']=='none' and geo['bg']=='rgb(22, 93, 55)',geo
  assert page.locator('#turnCue').inner_text()=='▶ YOUR TURN'
  page.click('#discardModeBtn');assert page.locator('#turnCue').inner_text()=='⚠ DISCARD MODE'
  assert page.evaluate("getComputedStyle(document.querySelector('.app-shell')).backgroundColor")!='rgb(22, 93, 55)'
  page.click('#discardModeBtn');assert page.locator('#turnCue').inner_text()=='▶ YOUR TURN'
  if w==1440 and h==900:
   snapshot=page.evaluate('JSON.stringify([G.players[0].hand.map(c=>c.id),G.boards.map(b=>b.km),G.turn])')
   for size,v in [((1280,720),True),((1440,900),False)]:
    page.set_viewport_size({'width':size[0],'height':size[1]});page.wait_for_function(f"document.body.classList.contains('mobile-layout')==={str(v).lower()}")
    assert page.evaluate('JSON.stringify([G.players[0].hand.map(c=>c.id),G.boards.map(b=>b.km),G.turn])')==snapshot
  assert not errors,errors
  c.close()
 # Different browsers see green on their own turn, not their peer's turn.
 c=b.new_context(viewport={'width':1366,'height':1024},reduced_motion='no-preference');host=c.new_page();guest=c.new_page()
 for page,name in [(host,'Host'),(guest,'Guest')]:
  page.goto(URL);page.click('#onlineBtn');page.fill('#mpName',name)
 host.click('#mpCreate');host.wait_for_function('MP.role==="host"&&MP.room')
 guest.wait_for_function('MP.listings.size>0');guest.locator('#mpRooms button').first.click()
 host.wait_for_function('MP.seats.some(s=>!s.cpu&&s.name==="Guest")')
 host.evaluate("()=>{if(typeof chooseOpeningSeat==='function')chooseOpeningSeat=()=>0;}");host.click('#mpStart');host.wait_for_function('canLocalAct()');guest.wait_for_function('G&&MP.phase==="playing"')
 assert host.locator('body.your-turn').count()==1 and guest.locator('body.your-turn').count()==0
 assert host.evaluate("getComputedStyle(document.querySelector('.hand-dock')).animationName")=='readyTurnPulse'
 host.click('#discardModeBtn')
 assert host.evaluate("getComputedStyle(document.querySelector('.hand-dock')).animationName")!='readyTurnPulse'
 host.locator('#handCards .card').first.click()
 guest.wait_for_function('canLocalAct()')
 assert host.locator('body.your-turn').count()==0 and guest.locator('body.your-turn').count()==1
 assert guest.evaluate("getComputedStyle(document.querySelector('.hand-dock')).animationName")=='readyTurnPulse'
 guest.screenshot(path='responsive-guest-turn.png')
 print('PASS responsive selection, all perk icons and piles, live resize, reduced motion and exclusive online turn cues',flush=True)
 b.close()
