"""Real viewport sizing including very short browser-visible landscape layouts."""
import os
from playwright.sync_api import sync_playwright
URL='http://127.0.0.1:8766/mock.html'
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE') or None,args=['--no-sandbox','--disable-dev-shm-usage'])
 for width,height in [(932,430),(844,390),(667,375),(844,320),(844,286),(720,240),(667,220)]:
  c=b.new_context(viewport={'width':width,'height':height},screen={'width':width,'height':430},is_mobile=True,has_touch=True,device_scale_factor=1,reduced_motion='reduce')
  page=c.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.goto(URL);page.click('#onlineBtn');page.fill('#mpName','Driver');page.select_option('#mpMode','4');page.click('#mpCreate');page.wait_for_function('MP.role==="host"&&MP.room')
  page.evaluate("()=>{if(typeof chooseOpeningSeat==='function')chooseOpeningSeat=()=>0;}");page.click('#mpStart');page.wait_for_function('G&&canLocalAct()')
  page.evaluate("""()=>{const cards=[...cardCatalog.values()],keys=Object.keys(SAFETY_UI);G.players[0].hand=[...keys.map(k=>cards.find(c=>c.key===k)),...cards.filter(c=>c.key==='d100').slice(0,3)];G.boards.forEach((b,i)=>{b.km=[975,800,650,250][i];b.count200=2;b.battle=cards.find(c=>c.key==='flatTire');b.speed=cards.find(c=>c.key==='speedLimit');b.safeties=keys.map(k=>({key:k,title:SAFETY_UI[k].name,coupFourre:false}));});G.discardMode=false;renderAll();}""")
  page.wait_for_timeout(1400)
  geo=page.evaluate("""()=>{const q=x=>document.querySelector(x),r=x=>q(x).getBoundingClientRect(),rect=e=>e.getBoundingClientRect(),bottom=(e)=>rect(e).bottom;return {view:[innerWidth,visualViewport.height],usable:getComputedStyle(document.documentElement).getPropertyValue('--mb-usable-height'),head:r('header').height,track:r('.board-pane').height,trackWidth:r('.board-pane').width,trackRatio:q('#boardSvg').getAttribute('viewBox').split(' ').map(Number),field:r('.player-zone').height,hand:r('.hand-dock').height,appBottom:r('.app-shell').bottom,handBottom:r('.hand-dock').bottom,cardHeight:r('.card').height,scores:[...document.querySelectorAll('.km-badge')].every(e=>rect(e).right<=rect(e.closest('.player-zone')).right),badges:[...document.querySelectorAll('.protections-row')].every(e=>bottom(e)<=bottom(e.closest('.player-zone'))+1),safety:[...document.querySelectorAll('.card.safety')].map(e=>({art:rect(e.querySelector('.card-art-ring')).height,clipped:bottom(e.querySelector('.card-banner'))>bottom(e)+1})),miniHeights:[...document.querySelectorAll('.mini-card')].map(e=>rect(e).height),actions:rect(q('#discardModeBtn')).bottom<=r('.hand-dock').bottom,playerZoneScroll: Array.from(document.querySelectorAll('.player-zone')).map(e=>[e.clientHeight,e.scrollHeight])}}""")
  print(width,height,geo,flush=True)
  assert abs(geo['appBottom']-geo['view'][1])<=1 and geo['handBottom']<=geo['view'][1]+1
  assert geo['scores'] and geo['actions'] and geo['badges'] and min(geo['miniHeights'])>=18,geo
  assert all(not x['clipped'] and x['art']>=7 for x in geo['safety']),geo
  assert geo['trackRatio'][2]/geo['trackRatio'][3]>=geo['trackWidth']/geo['track']*.90,geo
  page.screenshot(path=f'compact-{width}x{height}.png')
  page.click('#discardModeBtn');assert page.locator('body.discard-active').count()
  assert page.evaluate("Array.from(document.querySelectorAll('.card.safety')).every(c=>c.querySelector('.card-banner').getBoundingClientRect().bottom<=c.getBoundingClientRect().bottom+1)")
  page.screenshot(path=f'compact-discard-{width}x{height}.png')
  page.click('#discardModeBtn');page.click('#mpNetBtn')
  assert page.locator('#mpRoomMode').is_visible()
  assert page.evaluate("document.querySelector('#roomModal .modal').getBoundingClientRect().bottom<=visualViewport.height+1")
  assert not errors,errors
  c.close()
 print('PASS all compact landscape sizes',flush=True)
 b.close()
