"""Compare active pile artwork size, hand size and bounds in v2.8 and current build."""
import os
from playwright.sync_api import sync_playwright
ROOT='http://127.0.0.1:8768/'
FIXTURE="""perks=>{const cards=[...cardCatalog.values()],keys=Object.keys(SAFETY_UI);G.players[0].hand=cards.filter(c=>c.type==='distance').slice(0,7);G.boards.forEach((b,i)=>{b.km=[25,800,650,250][i];b.battle=cards.find(c=>c.key===['spareTire','greenLight','flatTire','redLight'][i]);b.speed=cards.find(c=>c.key==='speedLimit');b.safeties=perks?keys.map(k=>({key:k,title:SAFETY_UI[k].name,coupFourre:false})):[];});G.discardMode=false;renderAll()}"""
GEO="""()=>{const r=e=>e.getBoundingClientRect(),q=s=>document.querySelector(s),contains=(a,b)=>a.left>=b.left-1&&a.right<=b.right+1&&a.top>=b.top-1&&a.bottom<=b.bottom+1;const visible=e=>e.getClientRects().length>0;const hand=q('#handCards'),cards=[...hand.children],art=[...document.querySelectorAll('.mini-card .card-face-svg')].map(e=>{const a=r(e);return Math.min(a.height,a.width*464/360)});return {height:cards[0].offsetHeight,width:cards[0].offsetWidth,art:Math.round(Math.min(...art)*10)/10,fit:document.querySelectorAll('.piles-fit').length,badges:[...document.querySelectorAll('.safety-protection')].every(e=>contains(r(e),r(e.closest('.player-zone')))),piles:[...document.querySelectorAll('.mini-card,.pile-label')].filter(visible).every(e=>contains(r(e),r(e.closest('.player-zone')))),artInside:[...document.querySelectorAll('.mini-card .card-face-svg')].every(e=>contains(r(e),r(e.closest('.mini-card')))),labels:[...document.querySelectorAll('.mini-card:not(.empty)>div:last-child')].every(e=>e.scrollHeight<=e.clientHeight+1&&e.scrollWidth<=e.clientWidth+1&&contains(r(e),r(e.closest('.mini-card')))),bottom:r(q('.app-shell')).bottom,viewport:visualViewport.height,scroll:hand.scrollWidth-hand.clientWidth}}"""
CASES=[
(1366,1024,True,2,False),(1366,1024,True,4,True),(1180,820,True,2,True),(1180,820,True,4,True),
(1920,1080,False,2,False),(1920,1080,False,4,True),(2560,1440,False,4,True),(1440,850,False,4,True),
(1024,768,True,4,True),(932,430,True,2,False),(844,390,True,4,True),(667,375,True,4,True),
(844,320,True,4,True),(720,240,True,4,True),(667,220,True,4,True),(1366,1024,True,3,True),(1366,1024,True,"4t",True)]
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE') or None,args=['--no-sandbox','--disable-dev-shm-usage'])
 for w,h,touch,n,perks in CASES:
  results=[]
  for version in ('v2.8','v2.10'):
   c=b.new_context(viewport={'width':w,'height':h},screen={'width':w,'height':h},has_touch=touch,device_scale_factor=1,reduced_motion='reduce')
   page=c.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
   page.goto(ROOT+version+'/mock.html');page.click('#onlineBtn');page.fill('#mpName','Driver');page.select_option('#mpMode',str(n));page.click('#mpCreate');page.wait_for_function('MP.role==="host"&&MP.room');page.evaluate("()=>{if(typeof chooseOpeningSeat==='function')chooseOpeningSeat=()=>0;}");page.click('#mpStart');page.wait_for_function('G&&canLocalAct()')
   page.evaluate(FIXTURE,perks);page.wait_for_timeout(950)
   geo=page.evaluate(GEO);results.append(geo)
   if version=='v2.10':
    page.screenshot(path=f'active-{w}x{h}-{n}.png')
    print(w,h,n,perks,'before',results[0],'after',geo,flush=True)
    assert geo['badges'] and geo['piles'] and geo['artInside'] and abs(geo['bottom']-geo['viewport'])<=1,geo
    assert geo['height']==results[0]['height'] and geo['width']==results[0]['width'],geo
    assert geo['art']>=results[0]['art']-2,geo
    if results[0]['labels']:assert geo['labels'],geo
    if (w,h)==(1366,1024):
     assert geo['art']>results[0]['art']*1.5,(results[0],geo)
     if n==2:
      page.evaluate("G.boards[1].speed=null;renderAll()");page.wait_for_timeout(200)
      assert page.locator('.mini-card.empty').last.inner_text()=='No Limit'
      assert page.evaluate(GEO)['piles'] and page.evaluate(GEO)['height']==geo['height']
      page.screenshot(path='active-ipad-empty.png')
      page.evaluate(FIXTURE,perks);page.wait_for_timeout(200)
      page.set_viewport_size({'width':844,'height':390});page.wait_for_timeout(400);small=page.evaluate(GEO)
      assert small['piles'] and small['artInside'] and small['art']<geo['art'],small
      page.set_viewport_size({'width':w,'height':h});page.wait_for_timeout(400);restored=page.evaluate(GEO)
      assert abs(restored['art']-geo['art'])<=2,restored
   assert not errors,errors
   c.close()
 print('PASS active artwork, field bounds, preserved hand size and live resizing',flush=True)
 b.close()
