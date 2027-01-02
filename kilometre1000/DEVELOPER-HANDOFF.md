# v2.13 addendum — Side-by-side perk rail

- `patch_game.py` places `protections-row` inside `piles-row` as its third child and emits a `has-perks` class only when a board has earned protections. No extra vertical row.
- `adaptive-piles.css` uses two equal card columns and the optional measured rail. CSS size containment prevents the medal grid's intrinsic size from pushing card panels vertically. The old medal art, inspector, accessible labels and coup-fourre indicator are preserved.
- `planPerkRail()` in `adaptive-piles.js` computes diameter, row/column arrangement and total width from count, panel width and remaining height. It prefers a narrow vertical stack with modest reductions, and adds columns only if needed. Ultra-short layouts still fit medals into the actual baseline card row. The active card height and orientation are calculated independently of rail width; only slot width, image fit and label size change.
- `adaptive-hand.js` reserves the same original active-card headroom for every field, whether it has perks or not. This avoids a perk-induced hand resize. The reserve is available for active artwork, not unused padding.
- Run `python patch_game.py` from development, copy index.html to the release root. `python make-test-build.py` produces test-only mock.html. Version 2.13.0 service-worker shell. No gameplay or network changes.
- Tested: `node test_perk_rail.cjs` (28 sizing cases and 15 simulated layout cases) and `node test_fair_deal.cjs` passed. Browser launch failed because the Chromium executable is absent. Added `test_horizontal_perks.py` for actual Chromium viewport checks when available; it was syntax-checked but not executed. Physical Safari and online multiplayer were not retested.

---

# Kilometre 1000 v2.12 — Uniform active cards

- Active battle and speed cards now share one table-wide presentation. Wide panels use side-by-side artwork and labels; narrow/tall panels use stacked artwork and labels. Both fill their slot width and available height, including empty slots. Earning a safety no longer switches an individual player to a different presentation.
- Hand fitting still runs first; all perk tokens and labels retain their reserved space. The original ultra-short viewport fallback is preserved.
- No changes to gameplay, Fair Deal, networking protocol or card assets. PWA shell cache bumped to 2.12.0.
- Tests: `node development/test_fair_deal.cjs` passed. From `development/`, run `python make-test-build.py` then `CHROMIUM_EXECUTABLE=/path/to/chromium python test_uniform_piles.py`. Eight Chromium viewport/player-count combinations passed with mixed and full safety sets, uniform orientation, no clipped cards/labels/perks, and no page errors. The test uses in-memory HTML and a mock transport; no physical Safari or live multiplayer validation was performed.

# v2.11 addendum — Optional Fair Deal

- The setup and host creation checkboxes default to checked. The local preference is stored under `mb-fair-deal`; incoming host rules do not replace that local preference.
- `buildDeck(fairDeal=true)` returns the raw shuffled deck when disabled. Balanced opening hands and stratified safety placement remain unchanged when enabled. `G.fairDeal` is fixed at race initialization and gates both the start-turn help call and the helper itself. Deck recycling remains independent.
- The host's room rule is advertised and transmitted through room metadata, roster and acceptance messages, direct connection creation and game snapshots. The active race's `fairDeal` and the upcoming room's `roomFairDeal` remain separate, so changing the mode between races does not retroactively affect the completed race. Missing flags default to true for compatibility with earlier versions.
- The waiting-room host can edit the next race's setting; guests cannot change it and the setting is locked during play. Humans and CPUs use the same rule. Starting-seat selection and network transport are unchanged.
- Rebuild in development with `python patch_game.py`, copy generated `index.html` to the release root, and use `python make-test-build.py` for the local test build only. Cache version 2.11.0.
- Validation: `node development/test_fair_deal.cjs` passed engine and simulated DOM/transport regression coverage, including preference persistence, both deck modes, exact card conservation, bad-luck assistance, CPU/human parity, recycling, direct and automatic room creation, room/race rule separation and legacy defaults. Live browser/device multiplayer was not retested for v2.11 because Chromium was unavailable in the execution environment.

---

# v2.10 addendum — Random opening player

- In `development/patch_game.py`, the engine creates `chooseOpeningSeat(playerCount)`, which returns `Math.floor(Math.random() * playerCount)`. Instead of hardcoding `G.turn = 0` when creating a new race, it initializes `turn` from the full `players.length`; every participant, including CPUs and either teammate, is eligible. It also logs the randomly selected starter before initial rendering and `startTurn()`.
- The existing initial turn draws exactly one card for that player and handles local human, remote human, or CPU paths normally. Subsequent turns still use the existing cyclic increment and safety extra-turn logic. Each new race/rematch picks independently, so the same participant can legitimately start twice in a row.
- The host alone calls `initGame()` for online races. Guests use the existing snapshot `turn` and private-hand hydration. No changes to transport, room discovery, message schemas, UI styling, card artwork, or multiplayer protocol. Older guests work with updated hosts; older hosts keep the old opening behavior.
- Regression tests that explicitly depend on host-first fixtures pin `chooseOpeningSeat` in the browser test only (guarded for older builds). The production build and mock transport always use the actual random chooser unless a test explicitly overrides it. `test_random_starter.py` separately exercises the real RNG and every forced seat, opening draw, guest-first moves, rematches, old guest compatibility and CPU starts.
- Service worker cache version 2.10.0. Run `python patch_game.py` in development, copy index.html to the root, and update the full published PWA directory.

# v2.9 addendum — Adaptive battle and speed cards

- User requested that the active cards in player fields use spare space instead of retaining tiny thumbnails, while the v2.7 adaptive hand sizing remains intact.
- `development/adaptive-piles.css` and `development/adaptive-piles.js` are embedded after the existing hand-fit modules by `patch_game.py`. They measure only the client UI, not any network or game state. Before every hand fit the expanded piles return to the old baseline; after the existing hand fit finishes, each field receives an independent card layout from its actual width and remaining height. The measurement uses offset coordinates to avoid transient animation transforms.
- A portrait card scales the full supplied artwork without cropping and adds a colored English title strip. A wide/shallow field uses a side-by-side card face and title when that makes the artwork taller. Empty battle / No Limit states retain their readable placeholders. The old layout is retained for ultra-short landscape, or where fitting would shrink the artwork or exceed the field. The original artwork, hand size, safety tokens and network state are unaffected.
- Active sizing follows all the existing hand-fit triggers (render, resize, orientation, visual viewport, fonts, new game, and clear). No extra dependencies. Rebuild via `python patch_game.py` in development and copy index.html to the publishing root. Cache version 2.9.0.

# v2.8 addendum — Kilometre 1000 rebrand and replacement card art

- New card source: `development/build-assets/card-sheet.webp`, user-supplied 2048×2048 image. Its bytes are unchanged and embedded in the single-file build by patch_game.py. `card-sheet.js` uses twenty explicit crop rectangles for the 19 gameplay faces plus the title card. SVG viewBox and clipping are 360×464. The previous artwork is not included.
- Title-card artwork is shown in the draw deck; two tiny SVG overlays cover the accent marks in the printed game title while the original French card-face lettering is otherwise retained. Draw count remains readable in all tiers. The earned-medal sheet, modal inspection, card effects and adaptive layout are unchanged.
- All visible branding now says Kilometre 1000. The app name is also in manifest.webmanifest and the Apple web-app title meta tag. Package metadata is renamed. The new service-worker shell cache prefix clears old game caches for this same registration scope. Version 2.8.0.
- The existing v2 matchmaking key remains unchanged as an opaque encoded constant in multiplayer.js; stable local preference keys and card IDs are also retained. This is a presentation-only rebrand and existing v2 clients can continue to join rooms. No changes to transport, game rules or settings storage.
- Rebuild as before with `python patch_game.py` in development, then copy the generated index.html to the release root. Test-only mocks must not be deployed.

---

# v2.7 addendum — Adaptive hand size

- `adaptive-hand.css` reduces desktop/card-dock padding, makes cards lie flat instead of reserving hover/fan room, and reinvests a portion of the freed padding into the desktop baseline. Spacious compact/tablet docks also lose needless padding.
- `adaptive-hand.js` wraps the existing final `renderAll` and listens for viewport changes. In a coalesced animation frame, it measures the original CSS baseline, computes actual space below field content (reserving an empty perk row), checks the available deck tray and desktop map, and sizes the hand against its available width and a typical seven-card hand. Uses actual layout coordinates rather than temporary animation transforms. Final clipping guard resets to the baseline if needed. Ultra-short phone tiers retain their prior sizing.
- Sizes apply only as local inline CSS custom properties on `.hand-dock`; no gameplay state, wire protocol or artwork changes. When the hand is genuinely expanded, readable title/effect text scales with card width.
- New fit pass coalesces game renders/resizes using requestAnimationFrame. The baseline is measured synchronously and restored before paint; it does not grow cumulatively or cause network events.
- Rebuild: run `python patch_game.py` in development, copy generated index.html to the root. PWA cache version 2.7.0. Mock output remains test-only.

---

# v2.6 addendum — Earned perk medals

- Source artwork: `development/build-assets/perk-sheet.webp` (the supplied 2048×2048 WebP, bytes unchanged). Embedded exactly once by `patch_game.py` as SVG image `mb-perk-sheet` and clipped via `mb-perk-clip`. No external image fetch.
- `perk-token.js` maps the stable safety keys rightOfWay, gasTank, punctureProof, flyingAce to four circular sprite crops. Existing card-sheet.js remains unchanged for hand and discard card faces. `safetyBadge()` creates accessible buttons with the artwork, tooltip and existing coup fourre indicator.
- `perk-token.css` sizes each medal with a width capped at one quarter of its player's field minus the gaps, and progressively reduces its maximum size in the existing short-landscape tiers. It is loaded after prior responsive rules.
- `perk-inspector.html` supplies the native modal dialog; a captured click and keydown handler prevent badge inspection from accidentally selecting an attack target. It shows the enlarged medal and existing SAFETY_UI protection description without altering the game or multiplayer state. Escape and Close dismiss the dialog; it closes when a phone/tablet enters prohibited portrait mode.
- Original card art and in-hand rule descriptions, turn cues, room controls, CPU takeover, deck rules and transport are unchanged. Service worker cache and setup version bumped to 2.6.0.
- To rebuild, from development run `python patch_game.py`, then copy generated index.html to the root. Use `python make-test-build.py` for local test-only mock; never deploy mock.html.

---

# v2.5 addendum — Adaptive layout and explicit turn feedback

- Build target: version 2.5.0. No engine or transport changes from v2.4, including live room resizing, CPU takeover, and manual direct rooms.
- `development/mobile.js` uses `visibleViewport()` (the unzoomed visual viewport bounded by inner dimensions; on pinch zoom, layout viewport). `wantsMobileLayout()` returns true for touch/mobile hardware or a viewport below either 1440 CSS px width or 850 CSS px height. Layout is recomputed on visual viewport resize, normal resize, orientation change and pageshow.
- `landscape-required` is separate from `mobile-layout`. The portrait overlay and local-action guard apply to genuine detected mobile devices, not narrow desktop windows. Track pawn positions are rebuilt without changing game state.
- `development/responsive-turn.css` loads after existing compact rules. Played safety badges precede piles in flex order, do not shrink, never internally scroll, and use accessible icon-only representations where space is constrained. Desktop board rows and their mini-card stacks fit remaining height. The local-turn green table/hand and gentle pulse are driven by existing `syncTurnCue()`; discard mode's red palette has precedence. The reduced-motion media query disables the new pulses.
- Rebuild from development directory: `python patch_game.py`, copy generated index.html to ZIP root. Test-only mock with `python make-test-build.py`; don't publish mock.html. Update PWA cache version on every deployed build.

---

# Kilometre 1000 v2.4 — Developer handoff

## Scope and design decisions

The original submitted HTML is retained in development/original.html. Its artwork, rules and engine are the baseline. The release is completely static; no backend is needed. Desktop layout keeps the original board. On mobile there is a separate responsive presentation of the same state and game engine, not a second implementation of the rules. Online game authority stays on the hosting browser. There is no account system, paid service, persistent server, TURN service, anti-cheat against a malicious host, or host migration.

The v2 protocol deliberately uses a separate application/lobby namespace and mb2 invite format, so v1 participants cannot accidentally enter incompatible races. v2.1 keeps these same v2 identifiers; its optional wire fields are backward compatible with v2.0, and omitted fields mean Classic. Users should reload for the new UI. Trystero versions remain pinned; Nostr and BitTorrent are independently selected signaling strategies. Actual gameplay uses WebRTC data channels; public relays facilitate discovery/signaling, not storage of game state.

## v2.4 additions — live host room resizing and measured-height mobile

### Host resize design
The room capacity is an application-level limit, not a transport-level room change. The existing Trystero game room already allows up to 8 P2P endpoints, and all room IDs, passwords, identities, invite links and peer objects remain unchanged. The host updates MP.roomInfo.mode and the fixed-length MP.seats array, broadcasts the roster and refreshes its existing advertisement. Direct/manual rooms use the same admission and snapshots; subsequent offers carry the room's current mode.

room-resize.js is loaded before multiplayer.js and owns the resize controls, restrictions, deferred commit, and guest layout helpers. The host can choose 2/3/4/4t in a waiting room, provided there are enough seats for all connected humans. An active FFA race can expand or reduce between 2/3/4. Active teams cannot change format; end the race and reopen the same room to switch. A finished race can be resized back into its existing waiting room. Older v2 clients can play unchanged rooms, but every connected guest must advertise resize:1 in hello before the host may resize.

The resize request runs only on the host. Apply at a settled human turn, never during a CPU think or an unresolved play animation. If it cannot commit immediately, keep MP.resizeQueued and recheck after render or session tick. Revalidate connected human count and card availability at commit. Cancel is available. New boards start at 0 km, no protections, six cards from the current deck (and recycling pool when enabled). For a decrease, remove the highest-index CPU seats required, retaining every human and all retained CPU boards. Return removed hands, active piles and played safety IDs to discard; in classic mode the discard pool stays discarded. Compact the arrays, player ids and board teamId indices, and find the active player's new index via its object reference. No duplicate card IDs are minted. Existing tokens/car colors, connected peer identities and retained board objects are preserved. The host cancels obsolete visual targeting and recreates the map pawns at actual mileage positions.

MP.layoutRev is a monotonic room-local layout epoch. Every accepted/roster/snapshot includes it; snapshots additionally contain the public roster and layout information. Guests reject stale layout epochs. When the roster advances during play, freeze local input while waiting for the same epoch's individualized snapshot. Hydration validates the proposed mode, seat, all board/player indices and private hand before installing the new roster/seat and authoritative state together. This is important when removing an interior CPU changes a connected guest's seat index. A layout commit increments normal state revision as well; races retain their match ID. The original host-only move validation and hand privacy remain intact. Old v2 messages omit layoutRev; treat that as epoch zero. Don't change the namespace or old packet handling without compatibility tests. New layout revisions do not imply a new match.

### Adaptive mobile layout
mobile.js measures unzoomed visualViewport.height and innerHeight, subtracts computed safe-area top/bottom padding, and assigns --mb-usable-height plus mobile-compact/tight/micro/ultra classes at 500/360/300/250 usable CSS pixels. compact-mobile.css is injected after mobile.css and safety-ui.css so its styles win only in short landscape viewports. Larger screens preserve the existing layout; desktop winding map is unchanged. The track draws with a viewBox width fitted to the actual SVG pane and a normalized height of 70 on compact screens, 88 on spacious tablets. Pawns remain circular; a ResizeObserver and requestAnimationFrame refresh the track only when geometry actually changes. At ultra height the progress bar and pile captions are redundant and hidden; actual hazard/remedy cards, scores, count, safeties, art and discard mode remain present. The notch and home-indicator safe-area insets are honored. Don't replace measured height with the physical screen's resolution.

### Regression tests
Serve the root using python -m http.server 8766, build mock.html from development using python make-test-build.py (copy mock.html to the served root). Run test_room_resize.py, test_compact_mobile.py, test_direct_resize.py with MB_MOCK_RTC=1 and normal test_dropin.py, test_teams.py, test_mobile_pwa.py. CHROMIUM_EXECUTABLE is optional. These tests passed on a Chromium engine, with mocked signaling/data-channel network transports where noted; native iPhone Safari and real remote WebRTC are not verified in this environment. Test compact UI uses a forced full board and hand fixture. Browser tests verify layout and functionality, not production peer discovery performance.

## v2.3 additions — presentation layer only

- The immutable source supplied by the user is development/build-assets/card-sheet.webp (1400×1399). card-sheet.js defines the 19 crop rectangles by original card key. patch_game.py embeds the sheet once in an SVG image definition and card-sheet.js renders clipped, aspect-ratio-preserving SVG viewports. The same faces appear in the hand, played battle/speed mini cards, discard top card, and fly animations. No external art requests are made. The existing card catalog IDs, rules, snapshot structure, and Trystero signaling are unchanged. The provided sheet must not be assumed to share the dependency license.
- safety-ui.js defines the effects, original protection shield pictograms, accessible descriptions and badge renderer. Only b.safeties (public played protections) drives the badges; no remaining hand information is exposed. The existing gasTank/flyingAce keys remain fixed, but their English display titles have changed to Extra Tank/Driving Ace. In the How to Play modal, Right of Way and the other protections are explained.
- safety-ui.css adds the full-pane desktop checkerboard texture, compact card artwork and effects, responsive badges, Roboto typography, and red discard state. Small landscape layouts hide badge text visually but preserve accessible names and tooltips; on very small screens the hand may scroll sideways. The vector winding board uses its original viewBox, coordinates and pawns. The mobile board remains a straight line.
- syncTurnCue in multiplayer.js applies discard-active only if canLocalAct() and G.discardMode are both true. It also sets aria-pressed, updates the live badge and clears the red state when controls are no longer available. The underlying discard command is unchanged.
- The Google Roboto font is embedded from build-assets/Roboto-latin-wght-normal.woff2, npm source @fontsource-variable/roboto@6.0.1, licensed SIL OFL 1.1. The source font and license are pinned in the archive. No Google CDN is used.
- The PWA cache and app version are 2.3.0. No migration or signaling protocol bump is necessary. Test other browser engines and actual iPad hardware following deployment.

Rebuild offline: cd development, python patch_game.py, copy generated index.html to the deployment root. Run test_safety_ui.py against the served root (default port 8766, CHROMIUM_EXECUTABLE optional). Test fixtures force safety cards to cover all four effects; a separate real game action verifies the protection becomes visible only on the correct player field. The existing test_dropin.py and test_mobile_pwa.py also passed. A safe direct-connect transport and editable network settings remain from 2.2; do not remove them.

## v2.2 additions — network architecture and turn cue

### Turn feedback
syncTurnCue() runs after the shared renderAll and after clearTable. It uses canLocalAct() rather than just checking the seat index, so the highlight is removed during CPU turns, remote turns, pending network moves, busy animations, pause, game over, or portrait lock. The body receives your-turn only while the local player is actionable; the board receives your-turn-board, a thin green outline which does not replace token color or attack-target red. An inline YOUR TURN pill is hidden when inactive. Green opaque header and hand dock make the state visible even on compact phones. Reduced-motion preferences retain the existing no-animation behavior. No protocol changes.

### Pinned library's actual configuration API
The supplied guide described relayUrls/trackerUrls conceptually; Trystero 0.27.0's actual public config is relayConfig.urls and relayConfig.redundancy for both strategies (see installed node_modules/@trystero-p2p/core/dist/relay-manager.mjs and provider dist/index.mjs). Its rtcConfig.iceServers overrides the default ICE list, so v2.2 includes all four original STUN URLs, the requested Mozilla hostname and user-supplied extra addresses. With no custom signaling URLs, the library still derives its Nostr selection deterministically from the unchanged app ID but selects seven instead of five and all five tracker defaults instead of three; the original subset remains included. No live endpoint guarantee was made. Both public discovery and room joins call roomConfig(extra, provider), which now builds the correct provider-specific settings. Do not use an obsolete config key. roomConfig({}, 'nostr') or roomConfig({}, 'torrent') can be inspected in browser DevTools; it may show the locally configured TURN credential, so don't share it publicly.

advanced-network.js owns NET_PREFS from mb_network_v1 localStorage, field validators, save/reset, and network configuration. Lists are deduplicated, capped at 16, and only wss:// signaling and syntactically valid stun:/stuns: URLs accepted. TURN is only appended when its valid turn:/turns: URL, username and password are supplied. User-supplied signaling URL lists replace defaults; custom STUN is additive. Empty custom lists restore defaults. Clear all fields via Reset; no storage dependency if storage throws. Changes restart an existing lobby, but are not editable mid-race. Settings never go on the multiplayer wire. A user who wants zero signaling attempts can use the Advanced entry on initial setup, which does not call openLobby.

### Manual non-trickle WebRTC
direct-connect.js is independent of provider signaling. A ManualRoom implements ready, makeAction/send/onMessage, onPeerJoin, onPeerLeave, onError, getPeers and leave (only the API subset the existing game engine needs). enterRoom accepts a supplied direct room and branches through the same common code; it does not call joinRoom for direct. Direct rooms are private, no lobby or ordinary invite link. A host creates a separate RTCPeerConnection + ordered game DataChannel per guest; one outstanding offer at a time, multiple connected peers supported. No additional backend, peer discovery, or host migration.

Each mbd1. code is JSON encoded as UTF-8 base64 (not encryption) and tagged with version, offer/answer kind, room ID, unique offer ID, host ID, and native SDP. Offer also supplies mode and LAN-only hint; answer supplies guest ID. Input is size-limited and structurally validated, and answer must match current room/offer/host. ICE gathers until complete or up to 22 seconds; a timeout can yield a partial description if at least one candidate exists, otherwise the UI reports an error. Both peers use setRemoteDescription, and host waits for the data channel open event before treating the peer as joined. No STUN/TURN at all when LAN-only selected (iceServers: []). Optional configured mode uses the same ICE config as conventional signaling; both endpoints should choose it for remote links. Handshake codes use native DTLS fingerprints, so share only with trusted intended peers. The human exchange is the signaling step. A direct room does not have a central directory.

The transport routes bounded JSON messages through the ordered WebRTC channel; application protocol, v2 identity checks, authoritative host validation, per-seat snapshots, CPU ownership, deck rules, heartbeats and revisions are unchanged. Direct user IDs are random 22-character strings and bound to each channel's offer/answer context. No Trystero credentials or persistence are required for direct identity. Channel/connection closure removes the peer; existing seat logic replaces it with a CPU. A failed handshake can be cancelled and retried; host can generate another offer for an open seat even during play. Manual reconnect requires a fresh exchange, because no signaling path exists to renegotiate after closure. A direct guest is not given the regular #mp invitation fragment. The room code, temporary SDP and answer strings are not persisted.

### Testing v2.2
Run from a served dev directory with the existing build fixture instructions:
    python test_advanced.py
    python test_direct.py

The latter is the native test; it should be run on a machine with native network interfaces and WebRTC. For deterministic application-level tests while native ICE is unavailable, set MB_MOCK_RTC=1, then run python test_direct.py. mock-rtc.js is only injected by the test, never included in production HTML. It exercises SDP code routing, cross-tab channel events, private snapshots, real game turn, a late third player and replacement, while checking no WebSocket constructions in direct mode. The native test in the sandbox failed gracefully with no usable candidate (OS network-interface enumeration was denied); do not treat mock success as native connectivity proof. Test on two real devices on same Wi-Fi, then test remote configured ICE, including optional TURN only if you actually have a trusted provider. Browser behavior and infrastructure can change; no permanent free connectivity promise.

The service worker cache was bumped to 2.2.0. v2.2 has the original v2 wire namespace, so old ordinary rooms remain compatible; Direct is a new transport that requires v2.2 or later at both ends.

## v2.1 additions

### Optional card recycling
The original finite-deck engine is retained when G.recycle is false. The new checkbox defaults to checked, is persisted locally as mb-recycle-deck, and is synchronized between solo setup and online room creation. A host may adjust it while waiting or before a rematch. The authoritative choice is captured in G.recycle at initGame so the rule is fixed for that race.

recycle-rules.js defines spendCard(), refillDrawDeck(), drawRaceCard(), and recycleLabel(). G.spent stores inactive cards that originally disappeared from the game. Every played distance card goes there after its mileage is counted; when a defense, hazard, or safety replaces/clears a battle or speed card, that previous card is moved there as well. Explicit discards and blocked hazard cards still go into G.discard. The active battle/speed card, played safeties, hands and permanent statistics remain untouched.
 
On draw, if G.deck is empty, refillDrawDeck takes G.discard and G.spent (emptying both) and applies Fisher–Yates shuffling to their existing unique card objects. It is called before the normal turn's original bad-luck helper and by both normal and Coup-Fourre extra draw paths. The count G.reshuffles increments and a log entry is emitted. No safety in play is returned; no new IDs are minted. G.boards[i].count200's per-board limit is independent of the recycled distance card ID. With the rule enabled, a temporarily empty deck cannot end a race if any cards remain circulating: exact 1,000 km is the ordinary victory condition. A defensive exhausted-all-resources fallback remains for impossible/corrupted states. In Classic, neither spent-card retention nor recycling occurs, and the original finite-deck end condition is retained.

### Multiplayer compatibility
The v2 room protocol is unchanged except optional recycle and reshuffles fields in advertisements, roster, acceptance and snapshots. Guests default missing fields from an older host to false/0. The host controls all changes; only aggregate counts, logs and visible information are shared. G.spent and deck IDs never leave the host. Older v2.0 guests can process v2.1 snapshots with the optional fields ignored; the host remains authoritative. They do not show new rule information. The room setting applies to the next race and cannot be changed in progress.

### iPad and score fixes
mobile.js detects desktop-UA iPads (MacIntel plus multi-touch) as mobile tablets. It updates --mb-viewport-height from the actual unzoomed visual viewport and innerHeight on resize, orientation change, pageshow and visualViewport resize. mobile.css fixes the body canvas and fills all available safe-area edges with the dark theme, removes layered backdrop blur on mobile, and uses opaque header/footer. The apple status-bar metadata is now black instead of black-translucent. An installed iOS shortcut may need to be removed/re-added to refresh status-bar metadata. Native Safari chrome and the OS home indicator are not controlled by the page. Tablets have a larger touch control layout at >=1000px width and >=600px height. Desktop score is 1.55rem, phones scale from ~1.12rem, and tablets are about 1.8–2.05rem. 200 km usage is shown on a smaller separate line to avoid clipping the score. The same original track is still used on desktop.

### Offline-friendly source rebuild
The release includes the exact pinned Trystero bundle from v2.0 and embedded font data and license notices in build-assets. Run python patch_game.py from development to rebuild immediately without npm/network. For updating dependencies instead, run npm ci and npm run build as before. No production backend is needed. The unchanged v2.0 vendor bundle can be regenerated from the pinned lockfile. The v2.1 service worker cache version is 2.1.0 so an installed v2.0 PWA refreshes its assets when next opened online.

## Release structure

- index.html — runtime build with the original engine, all new JS and CSS, embedded fonts, vendor code and notices.
- manifest.webmanifest — app identity, relative scope, relative entry point, landscape orientation, standalone display and icon references.
- sw.js — scoped static shell cache, network-first navigation, offline fallback and activation cleanup.
- icons/ — 180, 192, 512 px icons. 180 is for Apple touch; manifest references 192 and 512.
- .nojekyll — optional marker to keep Pages deployment static.
- licenses/ — dependencies' license notices.
- development/ — complete sources and build/test instructions.

## Rebuild

Install Node.js/npm and Python 3 if making changes. In a shell or PowerShell:

    cd development
    npm ci
    npm run build

The pinned npm dependencies provide the bundler and Trystero. Roboto and the user-supplied card sheet are included as checked-in build assets. No Node.js process runs in production. The build bundles vendor.js into vendor.bundle.js and patch_game.py injects the multiplayer, mobile, CSS, metadata, notices, and original engine integration. Generated development/index.html is the playable game file. Copy it to the release root. Use the release's alongside manifest, SW, and icons. The patcher uses checked exact source substitutions: if changing original.html, verify all its expected matches and run the tests. Never manually edit just the generated build without porting changes back into the sources.

For future PWA changes increment the CACHE version in sw.js and the app/package release version. Bump the multiplayer protocol namespace only for incompatible wire-format or game-engine changes; explain this to players. Regenerate icons with make-icons.py (requires Pillow) if desired. The pre-generated icons are included in the release, so Pillow is not required for the normal build.

## Game state and fixed seats

G is the game-engine state. Host has authoritative full hands/deck, boards, turn index, busy flag, and game-over flag. Guests receive individualized snapshots: their own hand IDs, public pile/board data, other players' hand counts, deck count (not deck IDs), current turn/revision, logs, and room roster. They rehydrate against the original raw card catalog. Local input uses localSeat instead of always seat 0. A guest submits a specific card ID, action, target, match/revision and unique move identifier; host validates ownership, turn, legal target, legal card, current revision and busy status before invoking the original engine. Guests do not run CPU logic or mutate authority.

MP.seats always has exactly the capacity of the room (2/3/4/4t). Seat 0 is the host; remaining seats start as CPUs. A seat record tracks car, name, cpu, connected, peer/user IDs, resume token, and lastSeen. The original players and boards are created once at match start; replacements do not rebuild them. Before a race starts a human is allowed to select an unoccupied token. During races the occupied seat's token stays fixed. In 2v2, seats 0/2 share board A; 1/3 share board B. Individual hands remain separate.

### CPU transition

- A host can start with empty seats when allowCpu is enabled (default); otherwise Start waits for all seats to be human.
- admit() finds the matching resume token or first CPU. The existing race and seat ID stay intact. updatePlayerSeat() changes the player name, human flag, and board/team label.
- scheduleCpuTurn() owns a cancellable ticket scoped to the current match and player. At admission during a not-yet-committed CPU thought, cancel it and clear busy, leaving the already-drawn hand unchanged for the joining player. If the move has already committed, normal engine resolution continues and the human joins existing state.
- replaceWithCpu() swaps the seat record but retains the actual G player hand, board, and stats. For an idle current human turn it schedules a CPU move; if an action animation is already in flight, the original turn flow handles the next turn. An explicit leave clears its token; transient disconnects preserve it to support rejoin while vacant.
- Peer-leave events are primary; the host also receives app heartbeats and replaces a stalled guest after around 32 seconds without an application message. Do not expect this exact timing when a browser's background timers are throttled.
- A replacement join can take a vacant CPU seat before the old guest returns; the old guest may only reclaim it if the token was retained and the seat not reassigned. A full room rejects extra joins.
- The host never becomes a CPU because there is no authority migration. Closing or refreshing the host loses its running race.

## Lobby, invitations, and publication

MP_APP and MP_LOBBY isolate the v2 network. Public rooms use periodic advertisements and expire when stale. The count is current humans, not total occupied seats. A running race with a CPU seat is advertised as Racing / Take over; full-human races retract the listing. Finished races with room can be joined for a rematch. Public listings are best-effort and are not a guaranteed central directory.

Private rooms are unlisted and use a random secret capability in the invite. The invitation includes provider, unique room ID, host identity, and optional secret. A private invitation must be shared only with intended players. Peer connections are identified per browser identity rather than IP address. A guest's resume token is stored in same-tab sessionStorage; nickname and settings are local. Invites use the deployed URL's fragment (not a server query). Public providers are shared services with no uptime guarantee. No new backend or maintenance obligation was introduced.

## UI and input

online-ui.html provides lobby/room dialogs. online.css controls their presentation plus the token accents. patch_game.py inserts --seat-color from existing character metadata on each player board. The tint, accent edge and progress fill track the color; active-turn and hazard-target highlights are distinct. All normal card game logic is common.

mobile.js detects mobile/touch devices and builds a straight SVG track using 41 positions from 0 to 1000 km. Only the pawn coordinates change, not the race distance rules. Desktop keeps the existing winding SVG and path. mobile.css sets a compact horizontal road, drawer/deck area, two/three/four board columns, bottom hand with horizontal scroll if needed, and compact dialogs. Use viewport-fit=cover plus safe-area environment variables. The orientation gate makes the app and modal backdrops inert when portrait, and local actions check orientation. It does not disconnect peers or pause the network. The game requests fullscreen and screen.orientation.lock('landscape') on supported browsers; failures are handled with instructions. Native lock cannot be promised on all devices. Mobile launch also uses manifest orientation. Relevant reference: https://developer.mozilla.org/en-US/docs/Web/API/ScreenOrientation/lock and https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Manifest/Reference/orientation .

## PWA

All URLs are relative, compatible with /repository/ Pages paths. Installation requires HTTPS (localhost allowed for development), the HTML and its manifest/app icons, and a supporting browser. The service worker pre-caches only required static shell files. It never intercepts external relay traffic or persists online game state. A network-first navigation to the root or index returns current content when connected, and cached index offline. A versioned cache scoped to registration avoids deleting other apps' caches. A new SW claims clients and deletes older caches of this same game scope only. This supports offline launch and solo CPU play, not offline online multiplayer. If an old cache interferes, close app tabs, reopen while online, or clear site data (preferences and resume data can be lost).

## Tests

Browser automation requires Python Playwright and a Chromium executable:

    python -m pip install playwright
    python -m playwright install chromium

The scripts use CHROMIUM_EXECUTABLE if set, otherwise Playwright's installed Chromium. For local testing rebuild development/index.html and vendor.bundle.js, then in development run:

    python make-test-build.py

This creates mock.html that substitutes the test-only local BroadcastChannel transport. Never deploy mock.html. Copy ../sw.js, ../manifest.webmanifest and ../icons/ into development temporarily so the production PWA tests can run there. From development serve the folder:

    python -m http.server 8766 --bind 127.0.0.1

In another terminal (with the same working directory) run:

    python test_dropin.py
    python test_teams.py
    python test_mobile_pwa.py
    python test_recycle.py
    python test_ipad.py
    python test_safety_ui.py

test_dropin covers public lobby visibility while running, CPU starting and moving, takeover during think period, hand/deck privacy, full room retract, explicit guest leave, CPU continuation, another guest assuming same seat, and reload recovery. test_teams covers full-human-only start, unlisted private invitation, four-player team turn round, disconnected replacement, same team late takeover. test_mobile_pwa uses the actual game HTML (not the transport mock) to validate shell service worker, offline load, local CPU gameplay, mobile/desktop track, original token colors, portrait gate, and two phone viewport sizes. test_recycle exercises a forced exhausted deck, card conservation on every simulated turn, natural exact-1000-km finishes across the four modes, unchanged Classic ending, and online guest synchronization. test_ipad checks desktop-UA touch tablet detection, opaque header/body, scores at small and large landscape viewport sizes, and dynamic viewport resizing. Both remain browser emulations; real iPad Safari should be tested. Test screenshots remain development output, not deployment assets. Optional test_upgrade.py exercises communication with v2.0 and cache upgrading; to prepare it use the previous v2.0 release ZIP and prepare_upgrade_test.py in the served test directory. Set MB_TEST_ROOT to the served directory when running test_upgrade.py.

The mock verifies application protocol and state continuity only; real-world ICE/STUN, relay availability and network timing still need device testing. The user confirmed earlier multiplayer worked and played a full game in the prior edition. The v2 underlying transport remains pinned to the same version, but no v2 real Internet game was validated in this sandbox. Real-device acceptance: test two phones/laptops on same Wi-Fi, remote friend entering a running room, guest closing/reopening, 2v2 with a dropped guest, installed Android and iOS app rotation, toolbars/safe areas, and offline solo. Test at the GitHub Pages subpath.

## Limitations and maintenance

1. Application session requires a living host. Host migration, spectator mode, server saves and matchmaking accounts are out of scope.
2. Public relays/STUN are best-effort free third-party infrastructure; lifetime availability is not guaranteed.
3. Direct WebRTC may fail through certain networks without a TURN relay; no paid or operational relay was added; optional user-configured TURN is available.
4. Other players' hidden cards are concealed from guests but the host knows them. This is intended for casual games rather than verified competitive play.
5. Mobile browser operating systems may suspend foreground/background tabs, preventing reliable networking or orientation lock. Landscape portrait gate is the graceful fallback.
6. SW offline cache supports new CPU games, not resumable solo state or offline remote multiplayer. v2 remains separate from v1.
7. Keep source, pinned package lock, release files and notices together. Periodically verify browser compatibility and public relay reachability if you maintain the game long term.


## v2.1 verification results

- Real Chromium engine: forced exhausted deck, unique original card IDs conserved, exact 1,000 km finish, natural three-player/four-player/2v2 races, unchanged Classic finite-deck ending.
- Test-only peer transport: public drop-in CPU takeovers, four-human private team games, CPU replacement, refresh recovery, host-selected reshuffle synchronization and hidden-hand preservation.
- Actual v2.0 HTML plus test transport: an old guest took a turn after a new host reshuffled, and a new guest recognized an old host's Classic rule.
- Chromium mobile emulation: desktop-UA iPad 1366×1024 and 1180×820, phones 844×390 and 667×375, desktop 1440×900, and tablet viewport shrink/regrowth checked. No white web-canvas edge; scores remained inside player fields.
- Production PWA: offline reload; old 2.0.0 service-worker cache replaced by 2.1.0 and offline launch on updated build.

Native iPadOS Safari, actual system safe-area/status bar rendering, and v2.1's live public WebRTC connection were not tested on physical devices. The in-page fixes are verified in emulation; user should retest on the same iPad after deploying.

### v2.5 validation (automated Chromium, simulated device viewports)
- `test_responsive_turn.py`: PASS — desktop-UA 1366×1024 and 1376×1032 tablet-sized windows, large touch window, smaller/narrow/tall desktop windows, 1440×850 through 1920×1080 desktop, sixteen safety badges and all battle/speed cards visible, live viewport switch retains game state, reduced motion, correct local-only turn cue for host/guest.
- `test_compact_mobile.py`: PASS — seven short landscape viewports, 430 down to 220 CSS px height, with every safety shown in the four fields.
- `test_mobile_pwa.py`: PASS — landscape-only touch portrait gate, manifest, offline local game, desktop track and token accents.
- `test_safety_ui.py`: PASS — seven viewports, real safety play / extra turn, discard-mode precedence.
- `test_room_resize.py`: PASS — live expansion, join, CPU removal and compaction, subsequent turns, queued resize.
- These are automated browser tests, not a physical iPad or iPhone Safari validation. The mock transport is used for deterministic multiplayer state tests; the production P2P bundle is unchanged.

### v2.6 validation (automated Chromium)
- `test_perk_tokens.py`: PASS — correct artwork mapping and click-to-inspect behavior, all sixteen visible medals and both piles on 12 tested desktop/tablet/landscape-phone viewports down to 667 × 220 CSS pixels. Coin sizes remain circular and inspection does not change the race.
- `test_perk_targeting.py`: PASS — keyboard inspection, Escape while aiming, no accidental attack, rotation gate closes the inspector and restores gameplay.
- `test_responsive_turn.py`: PASS — responsive desktop/tablet selection, all protections and piles, resize keeps state, correct local-only green turn cue for mock host/guest.
- `test_safety_ui.py`: PASS — safety play, extra turns, discard mode, in-hand descriptions.
- `test_mobile_pwa.py`: PASS — offline PWA loading and play, landscape gate, desktop track and token colors.
- Real iPhone/iPad Safari hardware was not available. The mock transport was used for deterministic multiplayer-state tests; production P2P transport is byte-identical to v2.5.

### v2.7 validation (automated Chromium)
- `test_adaptive_hand.py`: PASS, compared the v2.6 and v2.7 mock builds in sibling directories served by one HTTP server. All 14 viewports with a full 7-card hand, four players, sixteen medals and active piles retained visible content and no additional horizontal hand scrolling. The iPad Pro-sized 1366×1024 view grew from 215 to 314 px; desktop 1920×1080 from 198 to 320 px; 2560×1440 from 198 to 450 px; 844×390 phone from 117 to 132 px. The 667×220 ultra-short viewport remained at 76 px. Verified live resize to a phone-sized viewport and back.
- `test_perk_tokens.py`: PASS — all 12 viewports and perk inspector.
- `test_compact_mobile.py`: PASS — seven short landscape viewports, including 220 px.
- `test_mobile_pwa.py`: PASS — standalone/offline shell, local race, mobile rotation, original desktop track/token colors.
- `test_room_resize.py`: PASS — expansion, join, CPU removal, compaction, queued resize and turns continue.
- Clearing a race removes the locally calculated hand size, confirmed with an automated browser check. The production vendor and multiplayer scripts are unchanged.
- Physical iPad/iPhone Safari was not available; tests use actual Chromium layout in simulated device viewports.
- `test_responsive_turn.py`: PASS — responsive layout and all field content, live resize, reduced motion, local-only host/guest turn indicators.

### v2.8 validation (automated Chromium)
- `test_rebrand.py`: PASS — all 20 sprite regions (19 playable faces and title/back), brand and accent-free UI text, stable multiplayer namespace, deck count, and four responsive viewports.
- `test_safety_ui.py`: PASS — seven viewports, safety effects and extra turns, discard-mode precedence.
- `test_mobile_pwa.py`: PASS — offline PWA shell and local game, landscape gate, desktop track and token colors.
- `test_room_resize.py`: PASS — multiplayer expansion, joins, CPU removal, compaction and resumed turns using the mock transport.
- Physical iOS/iPadOS Safari and a live remote WebRTC room were not tested in this revision; production networking retains its prior namespace and behavior.

### v2.9 validation (automated Chromium)
- `test_adaptive_piles.py`: PASS — 17 desktop/tablet/phone and player-count scenarios, including 2/3/4 players and 2v2, visible pile captions and English titles, all safety medals, no art clipping, empty speed pile, retained hand height and width, and live viewport shrink/regrowth. Compared v2.8 with v2.9 side by side. On a 1366×1024 tablet, two-player printed artwork grew from 64 to 291 CSS px (4.55×), and four-player with all perks from 64 to 161 CSS px (2.52×); the 314 px hand height stayed identical. At 1920×1080, two-player artwork grew from 67 to 147 px, four-player from 67 to 89 px. Ultra-short phones preserve the compact baseline.
- `test_compact_mobile.py`: PASS — seven short landscape viewports from 430 to 220 px tall, including all perks, safety cards, discard controls and room UI.
- `test_room_resize.py`: PASS — player joins, host increase/decrease, CPU compaction, turns resume and queued resize using the mock transport.
- `test_mobile_pwa.py`: PASS — offline reload/CPU play, rotation gate, desktop track and token accents.
- Physical iOS Safari and live remote WebRTC connections were not tested in this revision. The production multiplayer bundle, card art and hand-fit code are byte-identical to v2.8. The new sizing is local presentation only.

### v2.10 validation (automated Chromium)
- `test_random_starter.py`: PASS. The real selector produced near-uniform results over 40,000 draws for each of two, three and four seats. All 13 eligible starting-seat cases across solo 2P/3P/4P/2v2 received exactly one first draw and the correct busy/turn cue. A solo CPU opened and completed its move normally.
- Four-tab private 2v2 test: all four possible opening seats, including three guest-first races, independent rematches, first move from the chosen client, correct next turn and synchronized log on all clients. One guest ran v2.9 and opened successfully; updated guests were prevented from rolling their own opener during the test. Every guest retained private-hand isolation.
- CPU-enabled online room: CPU chose the opening seat, received the first card, and completed its turn before the host's first draw.
- `test_room_resize.py`, `test_dropin.py` and `test_mobile_pwa.py`: PASS — host room expansion/compaction, CPU takeover, leaving and reconnecting, offline play and rotation, respectively. Every regression fixture that requires the old host-first behavior pins opening selection exclusively in the test.
- The production vendor, multiplayer transport and adaptive layout modules are byte-identical to v2.9. Live remote relay/WebRTC and physical Safari were not tested; multiplayer-state checks used mock transport in Chromium.
