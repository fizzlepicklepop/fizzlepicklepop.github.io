import os
from pathlib import Path
from playwright.sync_api import sync_playwright
os.chdir(Path(__file__).resolve().parent)
# Run make-test-build.py first. No network is required for this geometry test.
fixture="""()=>{const cards=[...cardCatalog.values()],keys=Object.keys(SAFETY_UI);G.players[0].hand=cards.filter(c=>c.type==='distance').slice(0,7);G.boards.forEach((b,i)=>{b.km=[25,175,200,100][i];b.battle=cards.find(c=>c.key===['gas','redLight','flatTire','greenLight'][i]);b.speed=i===2?cards.find(c=>c.key==='speedLimit'):null;b.safeties=i===1?keys.slice(0,1).map(k=>({key:k,title:SAFETY_UI[k].name,coupFourre:true})):[];});G.discardMode=false;renderAll()}"""
geo="""()=>{const r=e=>e.getBoundingClientRect(),contains=(a,b)=>a.left>=b.left-1&&a.right<=b.right+1&&a.top>=b.top-1&&a.bottom<=b.bottom+1;const rows=[...document.querySelectorAll('.piles-row')];return {rows:rows.map(e=>[e.classList.contains('piles-fit'),e.classList.contains('piles-horizontal'),Math.round(r(e).width),Math.round(r(e).height)]),bounds:[...document.querySelectorAll('.mini-card,.pile-label,.safety-protection')].filter(e=>e.getClientRects().length).every(e=>contains(r(e),r(e.closest('.player-zone')))),labels:[...document.querySelectorAll('.mini-card:not(.empty)>div:last-child')].every(e=>e.scrollHeight<=e.clientHeight+1&&e.scrollWidth<=e.clientWidth+1),hand:document.querySelector('#handCards').firstElementChild.offsetHeight}}"""
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE') or None,args=['--no-sandbox','--disable-dev-shm-usage'])
 for w,h,touch,n in [(1276,900,True,4),(1366,1024,True,2),(1366,1024,True,4),(1920,1080,False,4),(844,390,True,4),(667,220,True,4),(932,430,True,2),(1180,820,True,3)]:
  c=b.new_context(viewport={'width':w,'height':h},screen={'width':w,'height':h},has_touch=touch,device_scale_factor=1,reduced_motion='reduce')
  page=c.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.set_content(open('mock.html').read(),wait_until='load');page.select_option('#modeSelect',str(n));page.evaluate('chooseOpeningSeat=()=>0');page.click('#startBtn');page.wait_for_function('G&&canLocalAct()');page.evaluate(fixture);page.wait_for_timeout(1000)
  data=page.evaluate(geo);print(w,h,n,data,errors,flush=True)
  assert data['bounds'] and data['labels'] and not errors,data
  assert len({tuple(r[:2]) for r in data['rows']})==1,data
  page.evaluate("""()=>{const keys=Object.keys(SAFETY_UI);G.boards.forEach(b=>b.safeties=keys.map(k=>({key:k,title:SAFETY_UI[k].name,coupFourre:false})));renderAll()}""")
  page.wait_for_timeout(350)
  full=page.evaluate(geo);print('all perks',full,flush=True)
  assert full['bounds'] and full['labels'] and len({tuple(r[:2]) for r in full['rows']})==1 and not errors,full
  c.close()
 b.close()
