"""Compare the previous and adaptive card sizing on real browser viewports."""
import os
from playwright.sync_api import sync_playwright
ROOT='http://127.0.0.1:8768/'
FIXTURE="""()=>{const cards=[...cardCatalog.values()],keys=Object.keys(SAFETY_UI);G.players[0].hand=[...keys.map(k=>cards.find(c=>c.key===k)),...cards.filter(c=>c.key==='d100').slice(0,3)];G.boards.forEach((b,i)=>{b.km=[975,800,650,250][i];b.count200=2;b.battle=cards.find(c=>c.key==='flatTire');b.speed=cards.find(c=>c.key==='speedLimit');b.safeties=keys.map(k=>({key:k,title:SAFETY_UI[k].name,coupFourre:false}));});G.discardMode=false;renderAll()}"""
GEOMETRY="""()=>{const r=e=>e.getBoundingClientRect(),q=s=>document.querySelector(s),contains=(a,b)=>a.left>=b.left-1&&a.right<=b.right+1&&a.top>=b.top-1&&a.bottom<=b.bottom+1;const hand=q('#handCards'),cards=[...hand.children],zones=[...document.querySelectorAll('.player-zone')],art=cards.map(c=>c.querySelector('.card-art-ring').offsetHeight);return {handHeight:Math.round(r(hand).height),height:cards[0].offsetHeight,width:cards.at(-1).offsetWidth,minArt:Math.min(...art),dock:Math.round(r(q('.hand-dock')).height),bottom:r(q('.app-shell')).bottom,viewport:visualViewport.height,layout:document.body.className,badges:[...document.querySelectorAll('.safety-protection')].every(e=>contains(r(e),r(e.closest('.player-zone')))),piles:[...document.querySelectorAll('.mini-card')].every(e=>contains(r(e),r(e.closest('.player-zone')))&&r(e).height>=18),text:cards.every(c=>r(c.querySelector('.card-banner')).bottom<=r(c).bottom+1),scroll:hand.scrollWidth-hand.clientWidth,fields:zones.map(z=>[z.clientHeight,z.scrollHeight]),fitH:q('.hand-dock').style.getPropertyValue('--card-h'),fitW:q('.hand-dock').style.getPropertyValue('--card-w')}}"""
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE') or None,args=['--no-sandbox','--disable-dev-shm-usage'])
 for w,h,touch in [(1920,1080,False),(2560,1440,False),(1440,850,False),(1366,1024,True),(1180,820,True),(1024,768,True),(932,430,True),(844,390,True),(667,375,True),(844,320,True),(844,286,True),(720,240,True),(667,220,True),(800,1000,False)]:
  results=[]
  for version in ('v2.6','v2.7'):
   c=b.new_context(viewport={'width':w,'height':h},screen={'width':w,'height':h},has_touch=touch,device_scale_factor=1,reduced_motion='reduce')
   page=c.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
   page.goto(ROOT+version+'/mock.html');page.click('#onlineBtn');page.fill('#mpName','Driver');page.select_option('#mpMode','4');page.click('#mpCreate');page.wait_for_function('MP.role==="host"&&MP.room');page.click('#mpStart');page.wait_for_function('G&&canLocalAct()')
   page.evaluate(FIXTURE);page.wait_for_timeout(1250)
   geo=page.evaluate(GEOMETRY);results.append(geo)
   if version=='v2.7':
    page.screenshot(path=f'hand-{w}x{h}.png')
    assert geo['badges'] and geo['piles'] and geo['text'] and abs(geo['bottom']-geo['viewport'])<=1,geo
    assert geo['height']>=results[0]['height'] and geo['minArt']>=results[0]['minArt']-4,geo
    assert geo['scroll']<=max(2,results[0]['scroll']+2),geo
    if w==1366 and h==1024:
     # A shrink must restore the compact baseline, then recover large cards.
     original=geo['height'];page.set_viewport_size({'width':844,'height':390});page.wait_for_timeout(400)
     small=page.evaluate(GEOMETRY);assert small['height']<original and small['badges'] and small['piles'],small
     page.set_viewport_size({'width':w,'height':h});page.wait_for_timeout(400)
     assert abs(page.evaluate(GEOMETRY)['height']-original)<=3
   assert not errors,errors
   c.close()
  print(w,h,'before',results[0],'after',results[1],flush=True)
  if (w,h) in [(1920,1080),(2560,1440),(1366,1024),(1180,820),(1024,768)]:
   assert results[1]['height']>=results[0]['height']+10,(w,h,results)
 print('PASS larger hands where space permits; no lost field content and correct live resizing',flush=True)
 b.close()
