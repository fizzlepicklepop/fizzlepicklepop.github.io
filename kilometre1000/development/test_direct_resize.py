"""Native WebRTC, actual SDP exchange (no mock, no signaling service).
   If the browser sandbox forbids local ICE, set MB_ALLOW_LOOPBACK=1 for testing."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright
URL='http://127.0.0.1:8766/index.html'
with sync_playwright() as p:
 args=['--no-sandbox','--disable-dev-shm-usage']
 if os.environ.get('MB_ALLOW_LOOPBACK'):args+=['--allow-loopback-in-peer-connection','--disable-features=WebRtcHideLocalIpsWithMdns']
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE') or None,args=args)
 ctx=b.new_context(viewport={'width':1280,'height':900})
 if os.environ.get('MB_MOCK_RTC'):
  ctx.add_init_script(path=str(Path(__file__).with_name('mock-rtc.js')))
 ctx.add_init_script("""window.socketCalls=0; const W=window.WebSocket; window.WebSocket=new Proxy(W,{construct(target,args){window.socketCalls++;return Reflect.construct(target,args)}});""")
 pages=[]
 errors=[]
 def page(name):
  a=ctx.new_page();pages.append(a);a.on('pageerror',lambda e:errors.append(str(e)));a.on('dialog',lambda d:d.accept())
  a.goto(URL,wait_until='domcontentloaded');a.click('#advancedEntry');a.fill('#mpName',name)
  a.locator('#directSettings summary').click()
  assert a.evaluate('!MP.lobby && iceConfig(true).iceServers.length===0')
  return a
 h=page('Host');g=page('Guest');w=page('Late guest')
 h.select_option('#mpMode','2');h.fill('#mpRoomName','Local room');h.click('#directHost')
 h.wait_for_function('MP.role==="host"&&MP.room instanceof ManualRoom')
 assert h.evaluate('!MP.lobby&&MP.room.config.iceServers.length===0')
 def handshake(guest):
  h.click('#directGenerate')
  h.wait_for_function("MP.room.offerCode.length>0 || (!MP.room.pending&&!manualBusy)",timeout=26000)
  offer=h.locator('#directOfferOut').input_value()
  assert offer,h.locator('#directRoomStatus').inner_text()
  print('Offer candidate count:',h.evaluate("unpackDirect(MP.room.offerCode,'offer').sdp.sdp.match(/^a=candidate:/gm).length"),flush=True)
  guest.fill('#directOfferIn',offer);guest.click('#directJoin')
  guest.wait_for_function("MP.room?.answerCode?.length>0 || (MP.role==='guest'&&!MP.busyUI)",timeout=26000)
  answer=guest.locator('#directAnswerOut').input_value()
  assert answer,guest.locator('#directRoomStatus').inner_text()
  h.fill('#directAnswerIn',answer);h.click('#directApplyAnswer')
  guest.wait_for_function('MP.connected&&MP.guestSeat!==null',timeout=22000)
  assert guest.evaluate('!MP.lobby&&MP.room.config.iceServers.length===0&&socketCalls===0')
  print('Direct guest seat',guest.evaluate('localSeat'),flush=True)
 handshake(g)
 h.evaluate("()=>{if(typeof chooseOpeningSeat==='function')chooseOpeningSeat=()=>0;}");h.click('#mpStart');g.wait_for_function('G&&MP.phase==="playing"')
 h.wait_for_function('canLocalAct()')
 assert h.locator('#turnCue').is_visible() and g.locator('#turnCue').is_hidden()
 h.locator('#handCards .card').filter(has_text='Green Light').first.click()
 g.wait_for_function('canLocalAct()',timeout=15000)
 assert g.locator('#turnCue').is_visible() and h.locator('#turnCue').is_hidden()
 g.locator('#handCards .card').filter(has_text='Green Light').first.click()
 h.wait_for_function('G.turn===0&&canLocalAct()',timeout=20000)
 match=h.evaluate('MP.match')
 h.click('#mpNetBtn')
 h.select_option('#mpRoomMode','3');h.click('#mpApplyRoomMode')
 h.wait_for_function('MP.roomInfo.mode==="3"&&G.players.length===3')
 g.wait_for_function('MP.roomInfo.mode==="3"&&G.players.length===3')
 assert h.evaluate('MP.room.info.mode==="3"&&MP.match')==match
 handshake(w)
 w.wait_for_function('G&&MP.phase==="playing"')
 assert w.evaluate('localSeat')==2 and w.evaluate('MP.match')==match
 assert w.evaluate('G.deck.every(c=>c===null)&&G.players[0].hand.length===0')
 w.click('#mpNetBtn');w.click('#mpLeave')
 h.wait_for_function('MP.seats[2].cpu&&!G.players[2].isHuman',timeout=12000)
 assert not errors,errors
 assert h.evaluate('socketCalls===0')
 print(('SIMULATED' if os.environ.get('MB_MOCK_RTC') else 'NATIVE')+' direct race/resize/late third player/CPU takeover with no ICE servers or WebSockets PASS',flush=True)
 b.close()
