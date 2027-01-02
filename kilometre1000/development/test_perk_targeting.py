"""A perk on a valid target opens a read-only inspector, never fires an attack."""
import os
from playwright.sync_api import sync_playwright
URL=os.environ.get('MB_TEST_URL','http://127.0.0.1:8766/index.html')
with sync_playwright() as p:
 b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE') or None,args=['--no-sandbox','--disable-dev-shm-usage'])
 c=b.new_context(viewport={'width':844,'height':390},has_touch=True,screen={'width':844,'height':390},is_mobile=True)
 page=c.new_page();page.goto(URL);page.evaluate("()=>{if(typeof chooseOpeningSeat==='function')chooseOpeningSeat=()=>0;}");page.click('#startBtn');page.wait_for_function('G&&canLocalAct()')
 page.evaluate("""()=>{const cards=[...cardCatalog.values()];G.players[0].hand=[cards.find(c=>c.key==='redLight')];G.boards[1].safeties=[{key:'gasTank',title:'Extra Tank',coupFourre:false}];G.boards[1].battle=cards.find(c=>c.key==='greenLight');G.boards[1].speed=null;G.discardMode=false;renderAll()}""")
 page.locator('#handCards .card').first.click()
 assert page.locator('[data-board="1"].target').count()==1
 badge=page.locator('[data-board="1"] [data-safety="gasTank"]')
 badge.focus();badge.press('Enter')
 assert page.locator('#perkInspector').is_visible()
 assert page.evaluate("G.boards[1].battle.key==='greenLight'&&localPlayer().hand.length===1&&!!aiming")
 page.keyboard.press('Escape');assert not page.locator('#perkInspector').is_visible()
 assert page.evaluate("G.boards[1].battle.key==='greenLight'&&localPlayer().hand.length===1&&!!aiming")
 badge.click();assert page.locator('#perkInspector').is_visible()
 page.set_viewport_size({'width':390,'height':844});page.wait_for_function("!document.querySelector('#perkInspector').open&&document.querySelector('.app-shell').inert")
 page.set_viewport_size({'width':844,'height':390});page.wait_for_function("!document.querySelector('.app-shell').inert && canLocalAct()")
 assert page.evaluate("G.boards[1].battle.key==='greenLight'&&localPlayer().hand.length===1")
 print('PASS keyboard inspection, Escape, portrait guard and no accidental attack',flush=True)
 b.close()
