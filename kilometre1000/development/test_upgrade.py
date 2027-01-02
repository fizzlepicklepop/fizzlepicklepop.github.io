"""Update a running v2.0 PWA cache and verify optional v2 protocol fields."""
import os,shutil,zipfile
from pathlib import Path
from playwright.sync_api import sync_playwright
URL='http://127.0.0.1:8766/'
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE') or None,args=['--no-sandbox','--disable-dev-shm-usage'])
 for new_host in [True,False]:
  c=b.new_context(viewport={'width':1280,'height':900})
  h=c.new_page();g=c.new_page()
  h.goto(URL+('mock.html' if new_host else 'old-mock.html'));g.goto(URL+('old-mock.html' if new_host else 'mock.html'))
  for a,name in [(h,'Host'),(g,'Guest')]:a.click('#onlineBtn');a.fill('#mpName',name)
  h.select_option('#mpVisibility','private');h.click('#mpCreate');h.wait_for_function('MP.role==="host"&&MP.room')
  g.fill('#mpInvite',h.locator('#mpInviteOut').input_value());g.click('#mpJoin');g.wait_for_function('MP.phase==="waiting"')
  h.evaluate("()=>{if(typeof chooseOpeningSeat==='function')chooseOpeningSeat=()=>0;}");h.click('#mpStart');g.wait_for_function('G&&MP.phase==="playing"')
  if new_host:
   h.wait_for_function('canLocalAct()');h.evaluate('G.discard.push(...G.deck.splice(0));renderAll()')
   g.wait_for_function('G.deck.length===0')
   if not h.evaluate('G.discardMode'):h.click('#discardModeBtn')
   h.locator('#handCards .card').first.click();g.wait_for_function('canLocalAct()&&G.deck.length>0')
   print('Old v2.0 guest can take turn after v2.1 host reshuffle',flush=True)
  else:
   assert g.evaluate('G.recycle===false&&G.reshuffles===0')
   assert 'Classic' in g.locator('#mpRoomMeta').inner_text()
   print('New guest correctly defaults old v2.0 host to Classic',flush=True)
  c.close()
 # For upgrade tests run against a copy of old PWA at /upgrade/ in the local server.
 root=Path(os.environ.get('MB_TEST_ROOT','.')).resolve()
 c=b.new_context(service_workers='allow',viewport={'width':1180,'height':820},is_mobile=True,has_touch=True)
 a=c.new_page();a.goto(URL+'upgrade/index.html',wait_until='load')
 a.wait_for_function('!!navigator.serviceWorker.controller')
 assert a.evaluate("caches.keys().then(k=>k.some(n=>n.endsWith(':2.0.0')))")
 for n in ['index.html','manifest.webmanifest','sw.js','icons/icon-180.png','icons/icon-192.png','icons/icon-512.png']:shutil.copyfile(root/n,root/'upgrade'/n)
 a.evaluate('navigator.serviceWorker.getRegistration().then(r=>r.update())')
 a.wait_for_function("caches.keys().then(k=>k.some(n=>n.endsWith(':2.1.0'))&&!k.some(n=>n.endsWith(':2.0.0')))",timeout=18000)
 a.reload(wait_until='load')
 assert a.locator('#recycleSelect').is_checked()
 c.set_offline(True);a.reload(wait_until='load');assert a.locator('#recycleSelect').is_checked()
 print('v2.0 installed cache replaced by v2.1; offline v2.1 launch PASS',flush=True)
 b.close()
