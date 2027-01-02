"""Host resize integration: real UI, isolated tabs, local BroadcastChannel transport."""
import os
from playwright.sync_api import sync_playwright
URL='http://127.0.0.1:8766/mock.html'
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE') or None,args=['--no-sandbox','--disable-dev-shm-usage'])
 ctx=browser.new_context(viewport={'width':1280,'height':900},reduced_motion='reduce')
 h,g,j,k=[ctx.new_page() for _ in range(4)]
 errors=[]
 for page,name in zip((h,g,j,k),('Host','Bob','Carol','Diana')):
  page.on('pageerror',lambda e:errors.append(str(e)));page.on('dialog',lambda d:d.accept())
  page.goto(URL);page.click('#onlineBtn');page.fill('#mpName',name)
 h.fill('#mpRoomName','Resize race');h.select_option('#mpMode','2');h.click('#mpCreate')
 h.wait_for_function('MP.role==="host"&&MP.room&&MP.action')
 def join(page):
  page.wait_for_function('[...MP.listings.values()].some(r=>r.name==="Resize race"&&r.count<r.cap)')
  page.locator('#mpRooms button').first.click()
  page.wait_for_function('MP.role==="guest"&&MP.connected&&MP.guestSeat!==null')
 def resize(mode,guests,room_open=True):
  if h.locator('#roomModal').is_hidden():h.click('#mpNetBtn')
  h.select_option('#mpRoomMode',mode);h.click('#mpApplyRoomMode')
  h.wait_for_function('m=>MP.roomInfo.mode===m&&!MP.resizeQueued',arg=mode)
  for q in guests:q.wait_for_function('m=>MP.roomInfo.mode===m&&!roomLayoutPending()',arg=mode)
  assert h.evaluate('MP.seats.length===capacity(MP.roomInfo.mode)')
  print('room mode',mode,'roster',h.evaluate('rosterView()'),flush=True)
 room=h.evaluate('({id:MP.roomInfo.id,invite:inviteURL(MP.roomInfo)})')
 join(g)
 h.wait_for_function('humanCount()===2')
 assert h.evaluate('MP.seats[1].resizeCapable')
 resize('3',[g])
 j.wait_for_function('[...MP.listings.values()].some(r=>r.cap===3&&r.count===2)')
 join(j);h.wait_for_function('humanCount()===3')
 resize('4t',[g,j])
 assert h.evaluate('MP.seats.length===4')
 resize('3',[g,j])
 assert h.evaluate('humanCount()===3')
 assert h.evaluate('MP.roomInfo.id')==room['id']
 print('Lobby resizing, 2v2 switching, public reopening and third guest PASS',flush=True)
 h.evaluate("()=>{if(typeof chooseOpeningSeat==='function')chooseOpeningSeat=()=>0;}");h.click('#mpStart');h.wait_for_function('G&&canLocalAct()')
 for q in (g,j):q.wait_for_function('G&&MP.phase==="playing"')
 before=h.evaluate('({match:MP.match,hand:G.players.map(p=>p.hand.map(c=>c.id)),km:G.boards.map(b=>b.km),deck:G.deck.length,turn:G.turn,peers:MP.seats.map(s=>s.peer)})')
 resize('4',[g,j])
 after=h.evaluate('({match:MP.match,hand:G.players.map(p=>p.hand.map(c=>c.id)),km:G.boards.map(b=>b.km),deck:G.deck.length,turn:G.turn,peers:MP.seats.map(s=>s.peer)})')
 assert before['match']==after['match'] and before['hand']==after['hand'][:3] and before['km']==after['km'][:3] and after['km'][3]==0 and after['deck']==before['deck']-6 and after['turn']==before['turn'] and after['peers'][:3]==before['peers']
 assert len(after['hand'][3])==6
 assert h.evaluate('inviteURL(MP.roomInfo)')==room['invite']
 assert g.evaluate('G.players.length===4&&G.players[0].hand.length===0&&G.players[2].hand.length===0&&G.deck.every(c=>c===null)')
 k.wait_for_function('[...MP.listings.values()].some(r=>r.cap===4&&r.count===3&&r.phase==="playing")')
 join(k);k.wait_for_function('G&&localSeat===3')
 h.wait_for_function('humanCount()===4')
 assert k.evaluate('localPlayer().hand.map(c=>c.id)')==after['hand'][3]
 assert h.locator('#mpRoomMode option[value="3"]').is_disabled()
 assert h.locator('#mpRoomMode option[value="4t"]').is_disabled()
 print('Live expansion, fourth guest joins existing match and private hands PASS',flush=True)
 # Depart an interior seat, then shrink the running race. The other guests are
 # shifted down but keep their exact hands, identity, tokens and board objects.
 g.click('#mpNetBtn');g.click('#mpLeave');h.wait_for_function('MP.seats[1].cpu&&!G.players[1].isHuman')
 saved=h.evaluate('({j:G.players[2].hand.map(c=>c.id),k:G.players[3].hand.map(c=>c.id),tokenJ:MP.seats[2].token,tokenK:MP.seats[3].token,match:MP.match})')
 resize('3',[j,k])
 h.wait_for_function('G.players.length===3')
 j.wait_for_function('localSeat===1&&G.players.length===3');k.wait_for_function('localSeat===2&&G.players.length===3')
 assert j.evaluate('localPlayer().hand.map(c=>c.id)')==saved['j']
 assert k.evaluate('localPlayer().hand.map(c=>c.id)')==saved['k']
 assert h.evaluate('MP.seats[1].token')==saved['tokenJ'] and h.evaluate('MP.seats[2].token')==saved['tokenK']
 assert h.evaluate('MP.match')==saved['match']
 assert h.evaluate('G.boards.length===3&&pawns.length===3&&new Set(G.players.map(p=>p.id)).size===3')
 assert h.evaluate('(()=>{const ids=[...G.deck,...G.discard,...G.spent,...G.players.flatMap(p=>p.hand),...G.boards.flatMap(b=>[b.battle,b.speed,...b.safeties.map(s=>safetyCatalog.get(s.key))].filter(Boolean))].map(c=>c.id);return ids.length===cardCatalog.size&&new Set(ids).size===ids.length})()')
 print('Interior CPU removal, seat compaction, card conservation and no disconnections PASS',flush=True)
 # Play after seat compaction, verify correct player is acting.
 h.click('#mpReturn');h.wait_for_function('canLocalAct()')
 if not h.evaluate('G.discardMode'):h.click('#discardModeBtn')
 h.locator('#handCards .card').first.click()
 j.wait_for_function('canLocalAct()')
 if not j.evaluate('G.discardMode'):j.click('#discardModeBtn')
 j.locator('#handCards .card').first.click()
 k.wait_for_function('canLocalAct()')
 if not k.evaluate('G.discardMode'):k.click('#discardModeBtn')
 k.locator('#handCards .card').first.click()
 h.wait_for_function('canLocalAct()')
 print('All remaining players successfully completed a turn after resize PASS',flush=True)
 # Resize while animation is settling: queue and commit on next human turn.
 h.click('#paceBtn')
 if not h.evaluate('G.discardMode'):h.click('#discardModeBtn')
 h.locator('#handCards .card').first.click()
 h.click('#mpNetBtn');h.select_option('#mpRoomMode','4');h.click('#mpApplyRoomMode')
 h.wait_for_function('MP.roomInfo.mode==="4"&&G.players.length===4',timeout=15000)
 j.wait_for_function('MP.roomInfo.mode==="4"&&G.players.length===4')
 print('Resize during move resolution PASS',flush=True)
 assert not errors,errors
 browser.close()
 print('PASS',flush=True)
