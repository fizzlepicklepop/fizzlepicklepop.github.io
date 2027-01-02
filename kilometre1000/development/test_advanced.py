"""Validate configuration persistence, correct pinned-library args, and turn highlight."""
import os
from playwright.sync_api import sync_playwright
URL='http://127.0.0.1:8766/'
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE') or None,args=['--no-sandbox','--disable-dev-shm-usage'])
 c=b.new_context(viewport={'width':1280,'height':900})
 a=c.new_page()
 errors=[];a.on('pageerror',lambda e:errors.append(str(e)))
 a.goto(URL+'mock.html')
 assert a.locator('#advancedNetwork').get_attribute('open') is None
 a.click('#advancedEntry')
 assert a.evaluate('!MP.lobby && !MP.role')
 assert a.locator('#advancedNetwork').get_attribute('open') is not None
 a.fill('#netNostr','wss://relay.example.test\n  wss://relay.example.test\nhttp://bad.test')
 a.fill('#netTorrent','wss://tracker.example.test/announce')
 a.fill('#netStun','stun:stun.example.test:1234\nhttps://bad.test')
 a.fill('#netTurnUrl','turn:turn.example.test:3478')
 a.fill('#netTurnUser','dummy-user');a.fill('#netTurnPass','dummy-pass')
 a.click('#netSave')
 assert a.locator('#netNostr').input_value()=='wss://relay.example.test'
 assert 'ignored' in a.locator('#netSettingsStatus').inner_text()
 a.reload(wait_until='domcontentloaded');a.click('#advancedEntry')
 assert a.locator('#netNostr').input_value()=='wss://relay.example.test'
 assert a.locator('#netTurnPass').input_value()=='dummy-pass'
 assert a.evaluate('iceConfig(true).iceServers.length===0')
 a.evaluate("""()=>{window.configCalls=[]; const api=MPProviders.nostr;const original=api.joinRoom;api.joinRoom=(cfg,id)=>{configCalls.push({cfg,id});return original(cfg,id)}}""")
 a.click('#mpRefresh')
 a.wait_for_function('configCalls.length>=1')
 assert a.evaluate("""configCalls[0].cfg.relayConfig.urls[0]==='wss://relay.example.test' && configCalls[0].cfg.rtcConfig.iceServers.some(x=>x.urls==='turn:turn.example.test:3478'&&x.username==='dummy-user'&&x.credential==='dummy-pass') && configCalls[0].cfg.rtcConfig.iceServers.some(x=>x.urls==='stun:stun.example.test:1234')""")
 assert a.evaluate("roomConfig({},'torrent').relayConfig.urls[0]==='wss://tracker.example.test/announce'")
 a.click('#netReset')
 a.wait_for_function('NET_PREFS.nostr.length===0 && configCalls.length>=2')
 assert a.evaluate('roomConfig({},"nostr").relayConfig.redundancy===7&&roomConfig({},"torrent").relayConfig.redundancy===5 && iceConfig().iceServers.length===5')
 assert a.evaluate("!localStorage.getItem(NET_PREF_KEY)")
 print('Custom lists, sanitized persistence, exact config args, STUN/TURN, reset PASS',flush=True)
 a.click('#mpClose');a.evaluate("()=>{if(typeof chooseOpeningSeat==='function')chooseOpeningSeat=()=>0;}");a.click('#startBtn')
 a.wait_for_function('canLocalAct()')
 assert a.locator('#turnCue').is_visible() and a.evaluate('document.body.classList.contains("your-turn")')
 a.locator('#handCards .card').filter(has_text='Green Light').first.click()
 a.wait_for_function('!canLocalAct()')
 assert a.locator('#turnCue').is_hidden()
 a.wait_for_function('G.turn===0&&canLocalAct()',timeout=20000)
 assert a.locator('#turnCue').is_visible()
 assert not errors,errors
 print('Persistent local turn cue enters/exits on real turns PASS',flush=True)
 b.close()
