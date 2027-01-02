"""Opening seat selection, initial draw, turn cues, rematches and old-client sync.
Serve sibling v2.9 and v2.10 directories from http://127.0.0.1:8768.
Only the browser test overrides the random selector to exercise every seat."""
import os
from playwright.sync_api import sync_playwright
ROOT='http://127.0.0.1:8768/'
NEW=ROOT+'v2.10/'
OLD=ROOT+'v2.9/'
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE') or None,args=['--no-sandbox','--disable-dev-shm-usage'])
 errors=[]
 def watch(pg):pg.on('pageerror',lambda e:errors.append(str(e)))
 c=b.new_context(viewport={'width':1366,'height':1024},reduced_motion='reduce')
 a=c.new_page();watch(a);a.goto(NEW+'index.html')
 # Exercise the real random function, independently for each player count.
 distribution=a.evaluate("""()=>[2,3,4].map(n=>{const counts=Array(n).fill(0);for(let i=0;i<40000;i++)counts[chooseOpeningSeat(n)]++;return counts;})""")
 for hist in distribution:
  expected=40000/len(hist)
  assert len(hist) in (2,3,4) and sum(hist)==40000 and all(abs(x-expected)<expected*.05 for x in hist),hist
 print('Real random selection distribution (40,000 per size):',distribution,flush=True)
 # Exercise every possible local starting position, including 2v2.
 for mode in ('2','3','4','4t'):
  n=4 if mode=='4t' else int(mode)
  for seat in range(n):
   a.select_option('#modeSelect',mode) if a.locator('#setupModal').is_visible() else a.evaluate("(mode)=>$('modeSelect').value=mode",mode)
   result=a.evaluate("""seat=>{chooseOpeningSeat=n=>seat;setVisible('setupModal',false);initGame();const act=canLocalAct();return {turn:G.turn,hands:G.players.map(p=>p.hand.length),deck:G.deck.length,catalog:cardCatalog.size,busy:G.busy,act,cue:document.body.classList.contains('your-turn'),log:$('logBox').innerText};}""",seat)
   assert result['turn']==seat and result['hands']==[7 if i==seat else 6 for i in range(n)],result
   assert result['deck']==result['catalog']-(n*6+1)
   assert result['act']==result['cue']==(seat==0) and result['busy']==(seat!=0),result
   assert 'Random opening draw:' in result['log']
   # Cancel queued AI timers before setting up the next isolated test.
   a.evaluate('resetVisuals()')
 print('All solo starter seats for 2/3/4 players and teams: PASS',flush=True)
 a.evaluate("chooseOpeningSeat=()=>1;$('modeSelect').value='2';initGame()")
 a.wait_for_function('G.turn===0&&canLocalAct()',timeout=15000)
 assert a.evaluate('G.players[1].hand.length===6')
 print('Solo CPU opening turn completes normally: PASS',flush=True)
 c.close()

 # Four real tabs in one private team room. Seat 2 intentionally uses v2.9.
 c=b.new_context(viewport={'width':1366,'height':1024},reduced_motion='reduce')
 pages=[c.new_page() for _ in range(4)]
 for i,g in enumerate(pages):
  watch(g);g.goto((OLD if i==2 else NEW)+'mock.html');g.click('#onlineBtn');g.fill('#mpName',f'Racer {i+1}')
  if i in (1,3):g.evaluate("()=>{chooseOpeningSeat=()=>{throw Error('Guest must not roll opening seat')};}")
 h=pages[0];h.select_option('#mpMode','4t');h.select_option('#mpVisibility','private');h.uncheck('#mpAllowCpu');h.click('#mpCreate')
 h.wait_for_function('MP.role==="host"&&MP.room')
 invite=h.locator('#mpInviteOut').input_value()
 for i,g in enumerate(pages[1:],1):
  g.fill('#mpInvite',invite);g.click('#mpJoin');g.wait_for_function('MP.phase==="waiting"')
  assert g.evaluate('localSeat')==i
 h.wait_for_function('MP.seats.every(s=>s.connected&&!s.cpu)')
 old_match=None
 for seat in (1,2,3,0):
  if old_match is not None:
   h.evaluate('G.gameOver=true;renderAll();showRoom();')
  h.evaluate('seat=>{window.openRolls=0;chooseOpeningSeat=n=>{window.openRolls++;window.openRollSize=n;return seat;};}',seat)
  h.click('#mpStart')
  h.wait_for_function('old=>MP.match!==old&&G&&!G.gameOver',arg=old_match)
  match=h.evaluate('MP.match')
  for i,g in enumerate(pages):
   g.wait_for_function('m=>MP.match===m&&G&&!G.gameOver',arg=match)
   g.wait_for_function('s=>G.turn===s&&!G.busy',arg=seat)
   assert g.evaluate('canLocalAct()')==(i==seat)
   assert g.evaluate("document.body.classList.contains('your-turn')")==(i==seat)
   assert g.evaluate('localPlayer().hand.length')==(7 if i==seat else 6)
   assert f'Racer {seat+1} starts the race.' in g.locator('#logBox').inner_text()
   if i: assert g.evaluate('G.players.every(p=>p.id===localSeat||p.hand.length===0)')
  assert h.evaluate('openRolls===1&&openRollSize===4')
  assert h.evaluate('G.players.map(p=>p.hand.length)')==[7 if i==seat else 6 for i in range(4)]
  # Actual opening player discards; the same next seat is active for all clients.
  active=pages[seat]
  if not active.evaluate('G.discardMode'):active.click('#discardModeBtn')
  active.locator('#handCards .card').first.click()
  next_seat=(seat+1)%4
  for g in pages:g.wait_for_function('s=>G.turn===s&&!G.busy',arg=next_seat,timeout=15000)
  print(f'Online team opener {seat}, next {next_seat}, same match/turn/log on every client: PASS',flush=True)
  old_match=match
 c.close()

 # CPU-enabled public room starts with CPU rather than the host.
 c=b.new_context(viewport={'width':1280,'height':900},reduced_motion='reduce')
 h=c.new_page();watch(h);h.goto(NEW+'mock.html');h.click('#onlineBtn');h.fill('#mpName','Driver');h.select_option('#mpMode','2');h.click('#mpCreate')
 h.wait_for_function('MP.role==="host"&&MP.room')
 h.evaluate('()=>{chooseOpeningSeat=()=>1;}')
 h.click('#mpStart')
 h.wait_for_function('G&&G.turn===1&&MP.cpuThink')
 assert h.evaluate('G.players[1].hand.length===7&&G.players[0].hand.length===6&&!canLocalAct()')
 h.wait_for_function('G.turn===0&&canLocalAct()',timeout=15000)
 assert h.evaluate('G.players[1].hand.length===6&&G.players[0].hand.length===7')
 print('Online CPU opener draws and advances to host: PASS',flush=True)
 assert not errors,errors
 print('PASS random starter selection, all seats, rematch, CPU opening, v2.9 guest and turn sync',flush=True)
 b.close()
