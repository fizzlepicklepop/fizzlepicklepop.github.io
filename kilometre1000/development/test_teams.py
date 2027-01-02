from playwright.sync_api import sync_playwright
import os
URL='http://127.0.0.1:8766/mock.html'
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE') or None,args=['--no-sandbox','--disable-dev-shm-usage'])
 ctx=b.new_context(viewport={'width':1280,'height':900})
 pages=[ctx.new_page() for _ in range(4)]
 for i,page in enumerate(pages):
  page.on('pageerror',lambda e,i=i:print('PAGE ERROR',i,e,flush=True))
  page.goto(URL,wait_until='domcontentloaded');page.click('#onlineBtn');page.fill('#mpName','Racer '+str(i+1))
 h=pages[0];h.select_option('#mpMode','4t');h.select_option('#mpVisibility','private');h.uncheck('#mpAllowCpu');h.click('#mpCreate')
 h.wait_for_function("MP.role==='host' && MP.room",timeout=10000)
 assert h.locator('#mpStart').is_disabled()
 invite=h.locator('#mpInviteOut').input_value()
 assert invite.split('.')[-1]!='-'
 for i in range(1,4):
  g=pages[i];assert g.evaluate('MP.listings.size===0')
  g.fill('#mpInvite',invite);g.click('#mpJoin');g.wait_for_function("MP.phase==='waiting'",timeout=10000)
  assert g.evaluate('localSeat')==i
  if i<3:assert h.locator('#mpStart').is_disabled()
 h.wait_for_function('MP.seats.length===4&&MP.seats.every(x=>!x.cpu&&x.connected)',timeout=10000)
 assert h.locator('#mpStart').is_enabled()
 h.evaluate("()=>{if(typeof chooseOpeningSeat==='function')chooseOpeningSeat=()=>0;}");h.click('#mpStart')
 for i,g in enumerate(pages):g.wait_for_function('G && MP.phase==="playing"',timeout=10000)
 for i,g in enumerate(pages[1:],1):
  assert g.evaluate('G.boards.length===2 && G.players.length===4')
  assert g.evaluate('G.players.every((p,i)=>i===localSeat||p.hand.length===0)')
  assert g.evaluate('localPlayer().board===G.boards[localSeat%2]')
 def move(g):
  g.wait_for_function('canLocalAct()',timeout=15000)
  if g.evaluate("localPlayer().hand.some(c=>c.key==='greenLight'&&canPlayCard(localPlayer(),c))"):
   g.locator('#handCards .card').filter(has_text='Green Light').first.click()
  else:
   if not g.evaluate('G.discardMode'):g.click('#discardModeBtn')
   g.locator('#handCards .card').first.click()
 for g in pages:move(g)
 h.wait_for_function('G.turn===0&&!G.busy',timeout=15000)
 print('Full human private team round, CPU-start disabled: PASS',flush=True)
 pages[3].close()
 h.wait_for_function('MP.seats[3].cpu&&!G.players[3].isHuman',timeout=10000)
 assert h.evaluate('!MP.paused && G.players[3].board===G.boards[1]')
 for g in pages[:3]:move(g)
 h.wait_for_function('G.turn===0&&!G.busy',timeout=20000)
 print('Team CPU replacement completed turn: PASS',flush=True)
 n=ctx.new_page();n.goto(URL,wait_until='domcontentloaded');n.click('#onlineBtn');n.fill('#mpName','New teammate');n.fill('#mpInvite',invite);n.click('#mpJoin')
 n.wait_for_function('G&&MP.phase==="playing"&&localSeat===3',timeout=15000)
 assert n.evaluate('localPlayer().board===G.boards[1] && localPlayer().name==="New teammate"')
 print('Private race late join preserved team/seat: PASS',flush=True)
 b.close()
