from playwright.sync_api import sync_playwright
import os
URL='http://127.0.0.1:8766/mock.html'
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE') or None,args=['--no-sandbox','--disable-dev-shm-usage'])
 c=b.new_context(viewport={'width':1280,'height':900})
 h=c.new_page();g=c.new_page();w=c.new_page()
 def error(e):print("PAGE ERROR",e,flush=True)
 for page in [h,g,w]:
  page.on('pageerror',error);page.on('dialog',lambda d:d.accept());page.goto(URL,wait_until='domcontentloaded')
  page.click('#onlineBtn')
 h.fill('#mpName','Alice');g.fill('#mpName','Bob');w.fill('#mpName','Carol')
 h.fill('#mpRoomName','Drop-in test');h.click('#mpCreate')
 h.wait_for_function('MP.role==="host"&&MP.room')
 assert h.locator('#mpStart').is_enabled()
 assert h.evaluate('MP.seats.length===2&&MP.seats[1].cpu')
 h.evaluate("()=>{if(typeof chooseOpeningSeat==='function')chooseOpeningSeat=()=>0;}");h.click('#mpStart')
 h.wait_for_function('G&&canLocalAct()')
 # prove CPU actually moves without any guest
 h.locator('#handCards .card').filter(has_text='Green Light').first.click()
 h.wait_for_function('G.turn===1 && MP.cpuThink',timeout=10000)
 h.wait_for_function('G.turn===0&&!G.busy&&G.boards[1].battle?.key==="greenLight"',timeout=15000)
 print('CPU completed first turn',h.evaluate('({turn:G.turn,deck:G.deck.length,rev:MP.rev})'),flush=True)
 # Public listing must say running and takeover.
 g.wait_for_function('[...MP.listings.values()].some(r=>r.phase==="playing")',timeout=15000)
 print('Live room listing',g.locator('#mpRooms').inner_text(),flush=True)
 # Start CPU turn and accept guest during scheduled thinking, using host's relaxed pace.
 h.click('#paceBtn')
 h.click('#discardModeBtn');h.locator('#handCards .card').first.click()
 h.wait_for_function('G.turn===1&&MP.cpuThink',timeout=10000)
 before=h.evaluate('({hand:G.players[1].hand.map(c=>c.id),deck:G.deck.length,km:G.boards[1].km,match:MP.match})')
 g.locator('#mpRooms button').first.click()
 g.wait_for_function('G&&MP.phase==="playing"&&localSeat===1',timeout=15000)
 print('Takeover',g.evaluate('({hand:G.players[1].hand.map(c=>c.id),deck:G.deck.length,match:MP.match,turn:G.turn,busy:G.busy})'),flush=True)
 # Test exact continuity if the takeover came before CPU commit.
 after=h.evaluate('({hand:G.players[1].hand.map(c=>c.id),deck:G.deck.length,km:G.boards[1].km,match:MP.match,human:G.players[1].isHuman,turn:G.turn,busy:G.busy,think:!!MP.cpuThink})')
 assert after['match']==before['match'] and after['human'] and not after['think']
 if after['turn']==1:
  assert after['hand']==before['hand'] and after['deck']==before['deck'] and after['km']==before['km'] and not after['busy'],(after,before)
  assert g.evaluate('canLocalAct()')
 print('Saved existing hand and race; took over scheduled CPU',after,flush=True)
 assert g.evaluate('G.players[0].hand.length===0 && G.deck.every(c=>c===null)')
 w.wait_for_function('MP.listings.size===0',timeout=15000)
 # Move from guest if still on its turn.
 if g.evaluate('canLocalAct()'):
  if not g.evaluate('G.discardMode'):g.click('#discardModeBtn')
  g.locator('#handCards .card').first.click()
 h.wait_for_function('G.turn===0&&!G.busy',timeout=15000)
 # Host discards and guest goes away during the guest turn, becomes bot.
 h.click('#discardModeBtn');h.locator('#handCards .card').first.click()
 g.wait_for_function('canLocalAct()',timeout=10000)
 g.click('#mpNetBtn');g.click('#mpLeave')
 h.wait_for_function('MP.seats[1].cpu&&!G.players[1].isHuman',timeout=10000)
 assert h.evaluate('MP.paused===false')
 h.wait_for_function('G.turn===0&&!G.busy',timeout=15000)
 print('CPU replaced leaving player and continued',h.evaluate('({turn:G.turn,deck:G.deck.length,rev:MP.rev})'),flush=True)
 w.wait_for_function('[...MP.listings.values()].some(r=>r.phase==="playing")',timeout=15000)
 w.locator('#mpRooms button').first.click()
 w.wait_for_function('G&&MP.phase==="playing"&&localSeat===1',timeout=15000)
 assert h.evaluate('MP.seats[1].name==="Carol" && G.players[1].isHuman')
 print('Second guest took same seat',w.evaluate('({name:localPlayer().name,match:MP.match,seat:localSeat,turn:G.turn})'),flush=True)
 # Reload guest; keep invite+session token, CPU temporarily takes seat, reconnect.
 w.reload(wait_until='domcontentloaded');w.click('#mpJoin')
 w.wait_for_function('G&&localSeat===1&&MP.connected',timeout=15000)
 assert h.evaluate('MP.seats[1].name==="Carol" && G.players[1].isHuman')
 print('Recovered seat after reload',flush=True)
 print('PASS',flush=True)
 b.close()
