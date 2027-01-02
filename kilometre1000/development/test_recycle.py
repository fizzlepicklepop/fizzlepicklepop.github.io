"""Exercise real engine in solo and the mock peer transport, including old clients."""
import os
from playwright.sync_api import sync_playwright
URL='http://127.0.0.1:8766/'
def setup(page,url='index.html'):
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(URL+url,wait_until='domcontentloaded')
    return errors
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_EXECUTABLE') or None,args=['--no-sandbox','--disable-dev-shm-usage'])
    c=b.new_context(viewport={'width':1440,'height':900})
    a=c.new_page()
    errors=setup(a)
    assert a.locator('#recycleSelect').is_checked()
    a.evaluate("()=>{if(typeof chooseOpeningSeat==='function')chooseOpeningSeat=()=>0;}");a.click('#startBtn')
    a.wait_for_function('G&&canLocalAct()')
    result=a.evaluate("""()=>{
      // Real engine, no animation wait. Every card has exactly one owner.
      const queue=[];later=(fn)=>{queue.push(fn);return 0;};
      animateFly=()=>{};renderAll=()=>{};Object.keys(SFX).forEach(k=>SFX[k]=()=>{});
      const counts=()=>{
        const ids=[...G.deck,...G.discard,...G.spent,...G.players.flatMap(p=>p.hand),
          ...G.boards.flatMap(b=>[b.battle,b.speed].filter(Boolean)),
          ...G.boards.flatMap(b=>b.safeties.map(s=>safetyCatalog.get(s.key)))].map(c=>c.id);
        if(ids.length!==cardCatalog.size||new Set(ids).size!==ids.length)throw Error('Card conservation: '+ids.length+'/'+new Set(ids).size);
      };
      counts();
      // Force an exhausted draw pile while keeping real cards, then discard normally.
      G.discard.push(...G.deck.splice(0));counts();
      const hand=G.players[0].hand.length;
      executeDiscard(G.players[0],0);
      queue.shift()();
      if(G.gameOver||G.reshuffles!==1||G.deck.length===0||G.players[1].hand.length!==7)throw Error('No refill at draw');
      counts();
      let moves=1;
      while(!G.gameOver&&moves<1400){
        if(queue.length)queue.shift()();
        else if(G.players[G.turn].isHuman&&!G.busy)cpuTakeTurn(G.players[G.turn]);
        else throw Error('Turn stalled');
        counts();moves++;
      }
      if(!G.gameOver||!G.boards.some(b=>b.km===1000))throw Error('Not an exact 1000 finish');
      return {moves,reshuffles:G.reshuffles,km:G.boards.map(b=>b.km)};
    }""")
    assert result['reshuffles']>=1
    print('Reshuffle, no duplicate/lost cards, exact-1000 finish',result,flush=True)
    assert not errors,errors
    for mode in ['3','4','4t']:
        a.reload(wait_until='domcontentloaded');a.select_option('#modeSelect',mode);a.evaluate("()=>{if(typeof chooseOpeningSeat==='function')chooseOpeningSeat=()=>0;}");a.click('#startBtn')
        a.wait_for_function('G&&canLocalAct()')
        result=a.evaluate("""()=>{
          const q=[];later=fn=>{q.push(fn);return 0;};animateFly=()=>{};renderAll=()=>{};Object.keys(SFX).forEach(k=>SFX[k]=()=>{});
          let n=0;
          while(!G.gameOver&&n++<1600){
            if(q.length)q.shift()();else if(G.players[G.turn].isHuman&&!G.busy)cpuTakeTurn(G.players[G.turn]);else throw Error('Stalled turn');
            const ids=[...G.deck,...G.discard,...G.spent,...G.players.flatMap(p=>p.hand),...G.boards.flatMap(b=>[b.battle,b.speed].filter(Boolean)),...G.boards.flatMap(b=>b.safeties.map(s=>safetyCatalog.get(s.key)))].map(c=>c.id);
            if(ids.length!==cardCatalog.size||ids.length!==new Set(ids).size)throw Error('Card lost or duplicated');
          }
          if(!G.gameOver||!G.boards.some(b=>b.km===1000))throw Error('Race did not finish at 1000');
          return {moves:n,reshuffles:G.reshuffles,km:G.boards.map(b=>b.km)};
        }""")
        print('Completed natural race mode',mode,result,flush=True)
    # Classic mode should still finish exactly as the previous edition did.
    a.reload(wait_until='domcontentloaded');a.uncheck('#recycleSelect')
    assert not a.locator('#mpRecycle').is_checked()
    a.evaluate("()=>{if(typeof chooseOpeningSeat==='function')chooseOpeningSeat=()=>0;}");a.click('#startBtn')
    a.wait_for_function('G&&canLocalAct()')
    classic=a.evaluate("""()=>{G.deck=[];G.discard=[...cardCatalog.values()].slice(0,4);G.players.forEach(p=>p.hand=[]);G.boards[0].km=300;return {finished:checkEndGame(),over:G.gameOver,shuffles:G.reshuffles,discard:G.discard.length,recycle:G.recycle}}""")
    assert classic==dict(finished=True,over=True,shuffles=0,discard=4,recycle=False),classic
    print('Classic finite deck remains unchanged',classic,flush=True)
    # Independent contexts from other tests, but same origin/transport within one room.
    ctx=b.new_context(viewport={'width':1280,'height':900})
    h=ctx.new_page();g=ctx.new_page()
    errs=setup(h,'mock.html')+setup(g,'mock.html')
    h.click('#onlineBtn');g.click('#onlineBtn')
    h.fill('#mpName','Host');g.fill('#mpName','Guest');h.fill('#mpRoomName','Recycle test private')
    h.select_option('#mpVisibility','private');h.click('#mpCreate')
    h.wait_for_function('MP.role==="host"&&MP.room')
    assert h.locator('#mpRoomRecycle').is_checked()
    invite=h.locator('#mpInviteOut').input_value()
    g.fill('#mpInvite',invite);g.click('#mpJoin')
    g.wait_for_function('MP.phase==="waiting"')
    assert 'Reshuffle' in g.locator('#mpRoomMeta').inner_text()
    # Lobby control changes rule for everyone, then restore for game.
    h.uncheck('#mpRoomRecycle')
    g.wait_for_function('MP.roomInfo.recycle===false')
    h.check('#mpRoomRecycle')
    g.wait_for_function('MP.roomInfo.recycle===true')
    h.evaluate("()=>{if(typeof chooseOpeningSeat==='function')chooseOpeningSeat=()=>0;}");h.click('#mpStart')
    g.wait_for_function('G&&G.recycle===true')
    h.wait_for_function('G&&canLocalAct()')
    h.evaluate('G.discard.push(...G.deck.splice(0));renderAll()')
    g.wait_for_function('G.deck.length===0')
    if not h.evaluate('G.discardMode'):h.click('#discardModeBtn')
    h.locator('#handCards .card').first.click()
    g.wait_for_function('G.reshuffles===1 && G.turn===localSeat && canLocalAct()',timeout=12000)
    assert g.evaluate('G.deck.length>0&&G.deck.every(c=>c===null)&&G.players[0].hand.length===0')
    assert h.evaluate('G.deck.length===0')==False
    assert h.locator('#mpRoomRecycleOption').is_hidden()
    assert '×1' in g.locator('#deckRule').inner_text()
    print('Online host reshuffle synchronized to guest; hidden cards stay private',flush=True)
    b.close()
