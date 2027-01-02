from pathlib import Path
import base64
s=Path('original.html').read_text() if Path('original.html').exists() else Path('../upload/kilometre_1000.html').read_text()
def rep(a,b,n=1):
 global s
 if s.count(a)<n: raise AssertionError(a)
 s=s.replace(a,b,n)
# Bundle the official Roboto variable Latin font locally; no CDN/network needed.
font_data=base64.b64encode(Path('build-assets/Roboto-latin-wght-normal.woff2').read_bytes()).decode()
fonts=[f'@font-face{{font-family:Roboto;font-style:normal;font-weight:100 900;font-display:swap;src:url(data:font/woff2;base64,{font_data}) format("woff2")}}']
rep('  <link href="https://fonts.googleapis.com/css2?family=Lilita+One&family=Nunito:wght@500;700;800;900&display=swap" rel="stylesheet">','  <style id="local-fonts">'+''.join(fonts)+'</style>')
# New online interface; preserve original setup controls.
rep('  <style id="local-fonts">', '<style id="mp-styles">\n'+Path('online.css').read_text()+'\n</style>\n  <style id="local-fonts">')
rep('id="startBtn">Start Race</button>', 'id="startBtn">Play vs CPUs</button>\n      <button class="mp-online-entry" id="onlineBtn">🌐 Play online</button>\n      <p class="mp-note">Public and private rooms · up to 4 players</p>')
rep('  <!-- Target Picker Modal -->', Path('online-ui.html').read_text()+'\n  <!-- Target Picker Modal -->')
rep('<button id="newGameBtn">New Game</button>', '<button id="mpNetBtn" class="mp-net hidden">🌐 Room</button>\n        <button id="newGameBtn">New Game</button>')
# Introduce local player seat. Never change turn index mechanics.
rep('let G = null;', 'let G = null;\n    let localSeat = 0;\n    function localPlayer(){return G?.players[localSeat];}\n    function canLocalAct(){return !!G && G.turn===localSeat && !G.busy && !G.gameOver && (!document.body.classList.contains("landscape-required") || matchMedia("(orientation: landscape)").matches) && (!MP.role || (MP.phase==="playing" && MP.connected && !MP.paused && !MP.pending && !roomLayoutPending()));}')
# v2.1 optional reshuffle rule. Preserve old finite-deck behavior exactly when off.
rep('      <button class="btn-primary" style="width:100%;padding:14px;font-size:1.05rem;" id="startBtn"', '      <label class="mp-check setup-rule"><input type="checkbox" id="fairDealSelect" checked><span>Fair Deal <small>Balanced hands, spaced perks and help when stuck. Uncheck for Pure Random.</small></span></label>\n      <label class="mp-check setup-rule"><input type="checkbox" id="recycleSelect" checked><span>Reshuffle when draw deck is empty <small>Recycle discarded and spent cards; uncheck for classic rules.</small></span></label>\n      <button class="btn-primary" style="width:100%;padding:14px;font-size:1.05rem;" id="startBtn"')
rep('        discard: [],', '        discard: [],\n        fairDeal,\n        recycle: onlineSeats ? !!MP.roomInfo.recycle : document.getElementById("recycleSelect").checked,\n        spent: [],\n        reshuffles: 0,')
rep('      if (G.deck.length > 0) {\n        p.hand.push(G.deck.pop());\n        SFX.draw();\n      }','      if (drawRaceCard(p)) SFX.draw();')
rep('      if (G.deck.length === 0) {\n        const anyPlayable', '      if (G.recycle) {\n        // In the house rule, exhausting the deck never ends a race while cards can still circulate.\n        if (G.deck.length || G.discard.length || G.spent.length || G.players.some(p=>p.hand.length)) return false;\n        // Defensive fallback only if there is truly nothing left to play or recycle.\n      }\n      if (G.deck.length === 0) {\n        const anyPlayable')
rep("      if (card.type === 'distance') {\n        b.km += card.value;", "      if (card.type === 'distance') {\n        spendCard(card);\n        b.km += card.value;")
rep("if (card.key === 'endLimit') b.speed = card;\n        else b.battle = card;", "if (card.key === 'endLimit') {spendCard(b.speed);b.speed = card;}\n        else {spendCard(b.battle);b.battle = card;}")
rep('if (b.battle && MATCH[b.battle.key]?.safety === card.key) b.battle = null;', 'if (b.battle && MATCH[b.battle.key]?.safety === card.key) {spendCard(b.battle);b.battle = null;}')
rep('if (b.speed && MATCH[b.speed.key]?.safety === card.key) b.speed = null;', 'if (b.speed && MATCH[b.speed.key]?.safety === card.key) {spendCard(b.speed);b.speed = null;}')
rep('if (G.deck.length > 0) defender.hand.push(G.deck.pop());','drawRaceCard(defender);')
rep("if (card.key === 'speedLimit') targetBoard.speed = card;\n        else targetBoard.battle = card;", "if (card.key === 'speedLimit') {spendCard(targetBoard.speed);targetBoard.speed = card;}\n        else {spendCard(targetBoard.battle);targetBoard.battle = card;}")
rep('startTurn=function(){if(!G.gameOver)helpStuck(G.players[G.turn]);baseStart();};', 'startTurn=function(){if(!G.gameOver){refillDrawDeck();if(G.fairDeal!==false)helpStuck(G.players[G.turn]);}baseStart();};')
rep('class="km-badge">${b.km} km${b.count200 ? ` · 200×${b.count200}` : \'\'}</span>', 'class="km-badge"><span class="km-main"><span class="km-number">${b.km}</span> <span class="km-unit">km</span></span>${b.count200 ? `<span class="km-200" title="200 km cards used">200×${b.count200}</span>` : \'\'}</span>')
rep('>Sabot</div>', ' id="deckRule">Sabot</div>')
rep("document.getElementById('deckCount').textContent = G.deck.length;", "document.getElementById('deckCount').textContent = G.deck.length;\n      $('deckRule').textContent=G.recycle?(G.reshuffles?'♻ ×'+G.reshuffles:'♻ Recycle'):'Classic';\n      $('deckRule').title=recycleLabel(G.recycle);")
rep('<div>⭐ <b>Safeties</b>', '<div>♻️ <b>Reshuffle rule:</b> discard and spent cards return to the draw deck when it runs out. Turn it off in setup for the classic finite deck.</div>\n<div>⭐ <b>Safeties</b>')

# Each new race chooses one uniformly random starting seat, on the engine
# (solo or online host) only. Guests hydrate the chosen turn from snapshots.
rep('    function initGame() {', '    function chooseOpeningSeat(playerCount) {\n      return Math.floor(Math.random() * playerCount);\n    }\n\n    function initGame() {')
rep('        turn: 0,', '        turn: chooseOpeningSeat(players.length),')
rep("      log(`Race started (${isTeams ? '2v2 Teams' : playerCount + 'P FFA'})! Exact 1,000 km wins.`);", "      log(`Race started (${isTeams ? '2v2 Teams' : playerCount + 'P FFA'})! Exact 1,000 km wins.`);\n      log('Random opening draw: '+players[G.turn].name+' starts the race.');")

# Fair Deal is selected once per race. The raw deck already uses Fisher-Yates.
rep('      const deck = buildDeck();', '      const fairDeal = onlineSeats ? MP.roomInfo.fairDeal !== false : $("fairDealSelect").checked;\n      const deck = buildDeck(fairDeal);')
rep('buildDeck=function(){\n  const all=rawDeck(),safe=all.filter', 'buildDeck=function(fairDeal=true){\n  const all=rawDeck();\n  if(!fairDeal)return all;\n  const safe=all.filter')
rep('function helpStuck(p){\n  const b=p.board;', 'function helpStuck(p){\n  if(G?.fairDeal===false)return;\n  const b=p.board;')
rep('<div>⚖️ Fair deal: safeties are spread through the deck, and if you stay stuck, help rises to the top. Same for CPUs.</div>', '<div>⚖️ <b>Fair Deal (optional):</b> balanced starting hands, evenly spaced safety cards and help when stuck. Applies equally to humans and CPUs. Uncheck in setup for Pure Random, with no assistance.</div>')
rep("      log('Random opening draw: '+players[G.turn].name+' starts the race.');", "      log('Deal: '+fairDealLabel(G.fairDeal)+'.');\n      log('Random opening draw: '+players[G.turn].name+' starts the race.');")

# Keep original rules and deck. Allow host to initialize with real player names.
rep("const modeVal = document.getElementById('modeSelect').value;", "const modeVal = MP.role==='host' && MP.phase==='playing' ? MP.roomInfo.mode : document.getElementById('modeSelect').value;")
rep("const userChar = parseInt(document.getElementById('charSelect').value, 10);", "const onlineSeats=MP.role==='host' && MP.phase==='playing' ? MP.seats : null;\n      const userChar = onlineSeats ? onlineSeats[0].car : parseInt(document.getElementById('charSelect').value, 10);")
rep("boards.push(createBoard('Team A (You+CPU)', userChar, 0));\n        boards.push(createBoard('Team B (CPUs)', (userChar + 1) % 6, 1));", "boards.push(createBoard(onlineSeats ? 'Team A · '+onlineSeats[0].name+' & '+onlineSeats[2].name : 'Team A (You+CPU)', userChar, 0));\n        boards.push(createBoard(onlineSeats ? 'Team B · '+onlineSeats[1].name+' & '+onlineSeats[3].name : 'Team B (CPUs)', onlineSeats ? onlineSeats[1].car : (userChar + 1) % 6, 1));")
rep("boards.push(createBoard(i === 0 ? 'You' : `CPU ${i}`, (userChar + i) % 6, i));", "boards.push(createBoard(onlineSeats ? onlineSeats[i].name : (i === 0 ? 'You' : `CPU ${i}`), onlineSeats ? onlineSeats[i].car : (userChar + i) % 6, i));")
rep("isHuman: i === 0,\n          name: i === 0 ? 'You' : `CPU ${i}`,", "isHuman: onlineSeats ? !onlineSeats[i].cpu : i === 0,\n          name: onlineSeats ? onlineSeats[i].name : (i === 0 ? 'You' : `CPU ${i}`),")
rep("      const box = document.getElementById('logBox');\n      const div", "      if (MP.role==='host' && MP.phase==='playing'){MP.logs.unshift(String(msg).slice(0,240));MP.logs.length=Math.min(MP.logs.length,70);}\n      const box = document.getElementById('logBox');\n      const div")
rep("      if (p.isHuman) {\n        const hasPlayable", "      if (p.isHuman && p.id !== localSeat && MP.role==='host') {\n        setStatus(p.name+'’s turn…');\n      } else if (p.isHuman) {\n        const hasPlayable")
# Host CPU timers must be cancelable at seat takeover.
rep("later(() => cpuTakeTurn(p), thinkMs);","scheduleCpuTurn(p, thinkMs);")
rep("function later(fn,ms){timers.push(setTimeout(fn,ms));}", "function later(fn,ms){const t=setTimeout(fn,ms);timers.push(t);return t;}")
# A token-color accent on every board, with the active-turn/target border still obvious.
rep('data-board="${bi}">','data-board="${bi}" style="--seat-color:${b.char.color}">')
# Local input. Make UI work with any seat.
s=s.replace('const human = G.players[0];','const human = localPlayer();')
s=s.replace('const isHumanTurn = G.turn === 0 && !G.busy && !G.gameOver;', 'const isHumanTurn = canLocalAct();')
s=s.replace('const me=G.players[0]','const me=localPlayer()')
s=s.replace('myTurn=G.turn===0&&!G.busy&&!G.gameOver','myTurn=canLocalAct()')
s=s.replace('if(!G.gameOver&&G.turn===0&&lastTurn!==0)', 'if(canLocalAct()&&lastTurn!==localSeat)')
s=s.replace('if(G.turn!==0||G.discardMode||G.gameOver)aiming=null;', 'if(!canLocalAct()||G.discardMode)aiming=null;')
s=s.replace('if(!aiming||G.busy)return;', 'if(!aiming||!canLocalAct())return;')
s=s.replace("if(G.turn!==0||G.busy||G.gameOver||G.discardMode||c.type!=='attack'||!canPlayCard(me,c))", "if(!canLocalAct()||G.discardMode||!c||c.type!=='attack'||!canPlayCard(me,c))")
s=s.replace("if (!G || G.turn !== 0 || G.busy || G.gameOver) return;", "if (!canLocalAct()) return;")
# Use local seat (rather than all human players) for card fly animations
s=s.replace('const fromEl = player.isHuman', 'const fromEl = player.id === localSeat')
# Escaping: online name input sanitized plus defense in depth
s=s.replace('${b.char.emoji} ${b.name} ${isCurrent', '${b.char.emoji} ${escapeHTML(b.name)} ${isCurrent')
# Only currently held cards count as already displayed; recycled cards can be dealt again.
rep('  const cards=[...$(\'handCards\').children];', '  seen=new Set([...seen].filter(id=>me.hand.some(c=>c.id===id)));\n  const cards=[...$(\'handCards\').children];')
# Guest rehydration creates fresh objects; don't retrigger impact FX for same piles.
s=s.replace('piles[k]!==old[k]', 'piles[k]?.id!==old[k]?.id')
rep('            <div class="piles-row">', '''            ${MP.role ? '<div class="mp-hand-count">'+G.players.filter(p=>p.board===b).map(p=>(G.isTeams?escapeHTML(p.name)+(p.id===localSeat?' (you)':'')+': ':'')+(p.id===localSeat||MP.role==='host'?p.hand.length:p.handCount)+' cards').join(' · ')+'</div>' : ''}
            <div class="piles-row">''')

# Use a proper mode in fair deal while hosting independent of setup field.
rep("for(let p=0;p<parseInt($('modeSelect').value,10);p++){", "for(let p=0;p<parseInt(MP.role==='host'&&MP.phase==='playing'?MP.roomInfo.mode:$('modeSelect').value,10);p++){")
# Ensure old setup/rematch handlers delegate appropriately.
rep("      ensureAudio();\n      document.getElementById('setupModal').classList.add('hidden');\n      initGame();","      if(MP.role)return;\n      ensureAudio();\n      localSeat=0;\n      document.getElementById('setupModal').classList.add('hidden');\n      initGame();")
rep("      document.getElementById('setupModal').classList.remove('hidden');\n    });", "      if(MP.role){showRoom();return;}\n      document.getElementById('setupModal').classList.remove('hidden');\n    });")
rep("$('againBtn').onclick=()=>{$('winModal').classList.add('hidden');initGame();};", "$('againBtn').onclick=()=>{$('winModal').classList.add('hidden');if(MP.role){showRoom();return;}initGame();};")
# Installable PWA metadata and a dedicated mobile landscape layout.
rep('content="width=device-width, initial-scale=1.0"','content="width=device-width, initial-scale=1.0, viewport-fit=cover"')
rep('<title>Kilometre 1000</title>', '<title>Kilometre 1000</title>\n  <meta name="theme-color" content="#141238">\n  <meta name="apple-mobile-web-app-capable" content="yes">\n  <meta name="apple-mobile-web-app-title" content="Kilometre 1000">\n  <meta name="apple-mobile-web-app-status-bar-style" content="black">\n  <link rel="manifest" href="./manifest.webmanifest">\n  <link rel="apple-touch-icon" href="./icons/icon-180.png">\n  <link rel="icon" href="./icons/icon-192.png">')
rep('  <style id="local-fonts">','  <style id="mobile-styles">\n'+Path('mobile.css').read_text()+'\n</style>\n  <style id="local-fonts">')
rep('<p class="mp-note">Public and private rooms · up to 4 players</p>','<p class="mp-note">v2.13 · Public and private rooms · up to 4 players</p><button class="advanced-entry" id="advancedEntry">Advanced network settings</button><button id="installGameBtn">Install game</button><p id="pwaInstallInfo" role="status"></p>')
rep('<button id="newGameBtn">New Game</button>','<button id="landscapeBtn" class="mobile-only" title="Fullscreen / landscape" aria-label="Fullscreen and lock landscape">⛶</button><button id="newGameBtn">New Game</button>')
rep('  <!-- Setup Modal -->','  <div id="rotateOverlay" role="dialog" aria-modal="true" aria-labelledby="rotateTitle"><div class="rotate-card"><svg width="110" height="72" viewBox="0 0 110 72" aria-hidden="true"><rect x="15" y="13" width="80" height="46" rx="9" fill="#29244c" stroke="#ffd23f" stroke-width="3"/><rect x="24" y="21" width="60" height="30" rx="4" fill="#1a5038"/><path d="M30 36H78" stroke="#fff" stroke-width="3" stroke-dasharray="7 5"/><path d="M6 25Q2 6 24 4M24 4l-7-3M24 4l-4 8" stroke="#ffd23f" fill="none" stroke-width="3" stroke-linecap="round"/></svg><h2 id="rotateTitle">Rotate to landscape</h2><p id="rotateHelp">Turn your phone sideways for the mobile race layout. Disable your device’s portrait lock if needed.</p><button class="btn-primary" id="rotateBtn">Try landscape fullscreen</button></div></div>\n  <!-- Setup Modal -->')
rep('    function buildBoardSVG() {','    let activeTrackPoints=TRACK_POINTS;\n    let snapTrackPawns=false;\n    function buildBoardSVG() {')
# Only pawn coordinates use the responsive track; original SVG still uses the winding track.
s=s.replace('TRACK_POINTS[idx]','activeTrackPoints[idx]').replace('TRACK_POINTS[g.goal]','activeTrackPoints[g.goal]').replace('a=TRACK_POINTS[n],z=TRACK_POINTS[Math.min(40,n+1)]','a=activeTrackPoints[n],z=activeTrackPoints[Math.min(40,n+1)]')
rep('g.at=g.goal=0;', 'g.at=g.goal=snapTrackPawns?Math.round(b.km/25):0;')
# Persistent local turn cue (independent of the token's own color).
rep('<div class="action-bar">','<div class="action-bar"><span id="turnCue" class="turn-cue" role="status" hidden>▶ YOUR TURN</span>')
# v2.3: visible safety effects, player protection pictograms, full-pane grass.
# Keep the supplied artwork byte-for-byte and crop its 19 card faces with SVG viewBoxes.
sheet=base64.b64encode(Path('build-assets/card-sheet.webp').read_bytes()).decode()
rep('<body>','<body>\n<svg width="0" height="0" aria-hidden="true" style="position:absolute;overflow:hidden"><defs><clipPath id="mb-card-face-clip" clipPathUnits="userSpaceOnUse"><rect width="360" height="464"/></clipPath><image id="mb-card-sheet" width="2048" height="2048" href="data:image/webp;base64,'+sheet+'"/></defs></svg>')
# v2.6: one embedded user-supplied medal sheet; circular in-browser crops.
perk_sheet=base64.b64encode(Path('build-assets/perk-sheet.webp').read_bytes()).decode()
rep('href="data:image/webp;base64,'+sheet+'"/></defs></svg>','href="data:image/webp;base64,'+sheet+'"/><clipPath id="mb-perk-clip" clipPathUnits="userSpaceOnUse"><circle cx="425" cy="425" r="425"/></clipPath><image id="mb-perk-sheet" width="2048" height="2048" href="data:image/webp;base64,'+perk_sheet+'"/></defs></svg>')
rep('  <!-- Setup Modal -->', Path('perk-inspector.html').read_text()+'\n  <!-- Setup Modal -->')
rep("document.querySelector('.modal-backdrop:not(.hidden)')", "document.querySelector('.modal-backdrop:not(.hidden),#perkInspector[open]')")
rep('ds.innerHTML = `<div style="font-size:0.62rem;">${top.title}</div>`;', 'ds.innerHTML = `<div class="discard-face">${cardSVG(top.key)}</div><div class="discard-name">${top.title}</div>`;')

rep('  <style id="local-fonts">','  <style id="safety-ui-styles">\n'+Path('safety-ui.css').read_text()+'\n</style>\n  <style id="local-fonts">')
rep('  <style id="local-fonts">','  <style id="compact-mobile-styles">\n'+Path('compact-mobile.css').read_text()+'\n</style>\n  <style id="local-fonts">')
rep('  <style id="local-fonts">','  <style id="responsive-turn-styles">\n'+Path('responsive-turn.css').read_text()+'\n</style>\n  <style id="local-fonts">')
rep('  <style id="local-fonts">','  <style id="perk-token-styles">\n'+Path('perk-token.css').read_text()+'\n</style>\n  <style id="local-fonts">')
rep('  <style id="local-fonts">','  <style id="adaptive-hand-styles">\n'+Path('adaptive-hand.css').read_text()+'\n</style>\n  <style id="local-fonts">')
rep('  <style id="local-fonts">','  <style id="new-deck-styles">\n'+Path('new-deck.css').read_text()+'\n</style>\n  <style id="local-fonts">')
rep('  <style id="local-fonts">','  <style id="adaptive-piles-styles">\n'+Path('adaptive-piles.css').read_text()+'\n</style>\n  <style id="local-fonts">')
rep('<div class="deck-stack" id="deckStack">\n                <div style="font-size:1.1rem;">🂠</div>', '<div class="deck-stack rebranded-deck" id="deckStack">\n                <div id="deckBackArt" aria-hidden="true"></div>')
rep('<rect width="1000" height="560" fill="url(#grassChecker)"/>','<!-- The pane now supplies the continuous desktop grass texture. -->')
old_prot=next(line.strip() for line in s.splitlines() if 'const protHTML = b.safeties.map' in line)
rep(old_prot,"const protHTML = b.safeties.map(s => safetyBadge(s)).join('');")
# Move earned medals into a third, right-side column of the same card row.
rep('<div class="piles-row">', '<div class="piles-row${b.safeties.length?" has-perks":""}">')
rep('            </div>\n            <div class="protections-row">${protHTML}</div>', '              <div class="protections-row${b.safeties.length>=3?" protections-many":""}">${protHTML}</div>\n            </div>')
rep('data-cid="${c.id}">','data-cid="${c.id}"${safetyCardAttributes(c)}>')
rep('<div class="card-title">${c.title}</div>','<div class="card-title">${c.title}</div>${safetyCardEffect(c)}')
rep('<div class="card-title">${card.title}</div></div>','<div class="card-title">${card.title}</div>${safetyCardEffect(card)}</div>')
rep(" 'Gas Tank', 'Block Gas'", " 'Extra Tank', 'Block Gas'")
rep(" 'Flying Ace', 'Block Accident'", " 'Driving Ace', 'Block Accident'")
rep('<div>⭐ <b>Safeties</b> protect you for the whole race and give an extra turn.</div>', '<div>⭐ <b>Safeties</b> protect your player or team for the whole race and give an extra turn. Right of Way prevents Stop and Speed Limit and removes the Green Light requirement. Extra Tank prevents Out of Gas; Puncture-Proof prevents Flat Tire; Driving Ace prevents Accident. The matching hazard is also cleared when played. A lightning mark on a player’s protection means a coup fourre.</div>')
# Replace display font names after the exact original CSS/link substitutions.
s=s.replace("'Lilita One','Nunito'","Roboto").replace("'Lilita One'","Roboto").replace("'Nunito'","Roboto")
# Preserve third-party licenses in the single-file build as well as the ZIP.
notice=Path('build-assets/third-party-licenses.txt').read_text()
rep('</head>','<script type="text/plain" id="third-party-licenses">'+notice.replace('</script','<\\/script')+'</script>\n</head>')
# Wire vendor and network code; all runtime code is included in the HTML.
rep('  <script>\n    /* =====================================================================', '  <script>\n'+Path('vendor.bundle.js').read_text().replace('</script','<\\/script')+'\n  </script>\n  <script>\n    /* =====================================================================')
rep('  </script>\n</body>', '\n'+Path('safety-ui.js').read_text()+'\n'+Path('perk-token.js').read_text()+'\n'+Path('card-sheet.js').read_text()+'\n'+Path('recycle-rules.js').read_text()+'\n'+Path('advanced-network.js').read_text()+'\n'+Path('direct-connect.js').read_text()+'\n'+Path('room-resize.js').read_text()+'\n'+Path('multiplayer.js').read_text()+'\n'+Path('mobile.js').read_text()+'\n'+Path('adaptive-hand.js').read_text()+'\n'+Path('adaptive-piles.js').read_text()+'\n  </script>\n</body>')
Path('index.html').write_text(s)
