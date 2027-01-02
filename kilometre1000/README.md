# Kilometre 1000 v2.13 — Right-side perk medals

- Earned safety medals now occupy a narrow strip on the **right of Battle and Speed**, not a row above them. Both active card slots share the remaining horizontal space equally; a perk does not reduce their height. Empty perk strips consume no space.
- The strip uses vertical stacking where possible. In a shorter field (particularly with four perks), the medals resize or arrange into a compact multi-column grid. Artwork retains its aspect ratio and clicking a medal still opens its protection description.
- Hand fitting preserves constant active-card headroom, independently of perk count. The table-wide orientation decision uses the original panel width.
- Fair Deal, recycling, room features and gameplay are unchanged. PWA cache version 2.13.0.
- Validation: automated rail geometry and simulated render tests pass, as do Fair Deal regressions. Live browser verification was unavailable; a Playwright browser regression is included for future device layout testing.

---

# Kilometre 1000 v2.12 — Uniform active cards

- Active battle and speed cards now share one table-wide presentation. Wide panels use side-by-side artwork and labels; narrow/tall panels use stacked artwork and labels. Both fill their slot width and available height, including empty slots. Earning a safety no longer switches an individual player to a different presentation.
- Hand fitting still runs first; all perk tokens and labels retain their reserved space. The original ultra-short viewport fallback is preserved.
- No changes to gameplay, Fair Deal, networking protocol or card assets. PWA shell cache bumped to 2.12.0.
- Tests: `node development/test_fair_deal.cjs` passed. From `development/`, run `python make-test-build.py` then `CHROMIUM_EXECUTABLE=/path/to/chromium python test_uniform_piles.py`. Eight Chromium viewport/player-count combinations passed with mixed and full safety sets, uniform orientation, no clipped cards/labels/perks, and no page errors. The test uses in-memory HTML and a mock transport; no physical Safari or live multiplayer validation was performed.

# Kilometre 1000 v2.11 — Optional Fair Deal

This update preserves v2.2 multiplayer and advanced network settings, CPU seats, optional reshuffling, enlarged mileage, mobile landscape and installable PWA. Normal Play online works as before.

## What's new in v2.11
- **Fair Deal** is enabled by default. It retains the earlier balanced opening hands, distributed safety cards and bad-luck protection for all humans and CPUs.
- Uncheck Fair Deal in solo setup or when creating an online room to use **Pure Random**: the opening deck is an unmodified random shuffle and stalled players receive no special draw assistance.
- Online hosts can change the mode while waiting for players or between races. The chosen rule is locked for each race and shared with guests, including late joiners. Local setup preferences are remembered independently of the host's rules.
- Recycling the deck, random opening player, CPU takeover, card artwork, responsive layouts and transport are unchanged. PWA shell cache version 2.11.0.
- Older hosts that omit the new setting continue to use Fair Deal. To disable it in online play, use an updated host.

## What's new in v2.10
- Every new race and rematch selects the starting seat at random with an equal chance for each participant, including CPUs and players in 2v2 teams. The selected player draws first, then the normal cyclic turn order continues.
- In online matches, only the host engine selects the opening seat. The existing snapshots synchronize the selected turn, initial draw, private hand and turn cue to guests. The game log announces the chosen starter. A rematch makes a new independent selection.
- Offline CPU races use the same random selection. Older v2 clients may join a new host without changes to the wire protocol. PWA shell cache version 2.10.0. A host still using an older build will continue to start first until updated.

## What's new in v2.9
- Battle and speed card faces now scale to the remaining space in each player field, rather than staying at fixed thumbnail sizes. Portrait cards use the full artwork and an English colored title strip. Short, wide fields use a horizontal layout with the title next to the enlarged artwork.
- The adaptive hand measurement runs first, so active card expansion never takes space away from the hand. All earned perk medals, score, progress, pile labels and empty states remain visible. Extremely constrained viewports retain their compact baseline. Resizing, room capacity changes and newly earned safeties trigger a fresh fit.
- The rules, artwork, local settings and multiplayer protocol are unchanged. PWA shell cache version 2.9.0.

## What's new in v2.8
- The game is now named **Kilometre 1000**, without an accent in the brand name. The page title, setup, header, PWA manifest, Apple Home Screen title, build package, shell cache and documentation use the new name.
- All 19 playable card faces use the newly supplied 2048×2048 card sheet. Distance, attack, defense and safety card keys are mapped to the appropriate crops; the green-and-gold title card serves as the draw-deck back with the draw count overlaid. Its two title accent marks are covered only at display time. The source sheet is embedded unchanged and is available in development/build-assets/card-sheet.webp.
- The bilingual earned perk medals from v2.6 remain in place. The English effects, adaptive hand sizing, game rules and v2 multiplayer wire protocol are unchanged.
- The previous matchmaking identifier is retained as an opaque compatibility token so older v2 rooms and new clients can communicate. The renamed PWA shell cache removes earlier versions for the same registration scope. Update all publishing files and reload existing tabs; already-installed iOS shortcuts may need to be removed and re-added to refresh their name.

## What's new in v2.7
- The hand uses spare vertical space on the table. It measures the actual player fields, deck, visible safety medals, card piles and map instead of relying on a fixed maximum hand height.
- Desktop cards are flat and have less surrounding padding. Larger hand cards and their more legible effect text appear when space allows; iPad and roomy desktop layouts benefit most. The sizing reserves room for a normal seven-card hand and keeps space for newly earned perks.
- The short-phone layout retains its existing minimums and grows only if there is enough room. Cards fall back to their compact size on resize or when the player fields need the space.
- No rules, artwork or network changes. PWA cache version 2.7.0.

## What's new in v2.6
- The four earned safety perks use the supplied bilingual circular medal artwork: Right of Way, Extra Tank, Puncture-Proof and Driving Ace. Each medal is cropped from a single embedded copy of the original artwork, with the tabletop clipped away.
- Player fields keep all four medals on one row above the battle/speed piles. Their diameter adapts to the available field width and viewport height. A small gold lightning mark continues to distinguish a coup fourre.
- Click or tap an earned medal to inspect a larger version and its full protection description. Inspection is read-only, even during attack targeting; it does not play a card, spend a turn, or send network messages. The original rectangular safety cards and English effect explanations remain in the hand.
- The single-file game embeds its new artwork. No third-party download, server, or dependency is needed. The PWA cache is now 2.6.0. The v2 room protocol and game rules are unchanged.

## What's new in v2.5
- Compact/straight-track layout now activates on all touch-capable devices and any browser window smaller than 1440 × 850 visible CSS pixels. A spacious mouse-oriented desktop retains its original winding map. Ordinary browser resizing, iPad Safari desktop-site mode and changes to the visible viewport are handled without restarting the race.
- Played safeties are above the battle/speed piles. All four icons remain accessible without scrolling; crowded fields retain icon and tooltip/accessible name instead of long labels. Desktop piles fit the height left underneath the score and protections.
- On your actionable turn, the table, header and hand area become visibly green, with a slow pulse on the hand border and YOUR TURN badge. CPU/remote turns use the ordinary theme. Discard mode still overrides green with red. Reduced-motion users get a static green indicator.
- Landscape-only rotation gating remains on detected phones/tablets; narrow desktop browser windows can use the compact UI without a rotation prompt. No multiplayer protocol, room settings or game rule changes. PWA cache version 2.5.0.

## What's new in v2.4
- As host, open **Room → Room player count**, choose a new size (2, 3 or 4) or team format and press **Apply**. No need to close or recreate the room, regenerate the invitation, or disconnect connected guests. Public discovery immediately publishes the new size and available seats. Private invites remain valid. Direct room offers use the revised size.
- While waiting or between races, the host can select any format that can hold all connected humans, including 2v2. During an active free-for-all, 2/3/4 racers can be increased or decreased. Team format stays fixed mid-race because changing teams would alter shared scores and piles; use End race and reopen room to change it without disconnecting anyone.
- Newly added live seats are CPUs with zero mileage and six cards dealt from the available deck/recycling pool. A joining human takes over a CPU seat using the normal race state. Existing players retain their cards, scores, protection, token, connection and turn order. A decrease removes CPU seats only, never a connected human. Removed CPU cards go into the discard pool; if the recycling rule is disabled, those cards are never reshuffled. A new live seat needs six available cards; if a depleted classic deck cannot supply them, wait for the next race.
- A resize during move resolution waits until the next settled human turn; the host may cancel a pending change. A layout revision plus private snapshots synchronizes guests even if their seat index changes. All connected guests must use v2.4 or later to resize; older v2 clients may still join fixed-size races.
- Phone landscape adapts to the measured visual viewport (including safe-area height), using compact tiers at 500 / 360 / 300 / 250 usable CSS pixels. The straight track is fitted to its pane. Tight modes cut borders, gaps and padding; the smallest mode removes redundant progress bars and pile captions, retaining the current mileage, hazards, hand counts, safety icons, cards and actions. Spacious tablets receive the larger variant of the compact layout; in v2.5 the winding board is reserved for large desktop windows.
- No new backend, service or configuration. PWA cache bumped to 2.4.0.

## What's new in v2.3
- All 19 distinct card faces display the supplied vintage French card sheet directly. The image is embedded in the standalone HTML once, with each face clipped to its own rectangle. English card names and move feedback remain below the artwork; the entire source sheet is retained unchanged in development/build-assets/card-sheet.webp.
- Safety cards explain their permanent protection and extra turn on the card itself. Four original shield icons identify played protections on the applicable player/team panel; coup fourre badges include a lightning mark. No hidden safety cards are revealed. Right of Way blocks Stop and Speed Limit and eliminates the Green Light requirement; Extra Tank blocks Out of Gas; Puncture-Proof blocks Flat Tire; Driving Ace blocks Accident. The existing keys and game logic are unchanged; Gas Tank and Flying Ace are now labeled Extra Tank and Driving Ace in English. 
- Discard mode is unmistakable: red header, red hand area, red card outlines, explicit DISCARD MODE badge, Exit Discard Mode button and a gentle border pulse. It is local to the player taking the turn, clears on turn changes, and honors reduced-motion settings.
- Desktop grass checkerboard now fills the entire map pane, independently of the winding SVG track. Mobile retains its straight track.
- Google Roboto variable font (Fontsource 6.0.1 Latin subset, SIL Open Font License) is embedded, with no external font request. Card artwork retains its original printed lettering.
- All changes work with the same v2 multiplayer wire protocol. Cache version is 2.3.0. Reload existing installed game tabs after updating Pages.
- The supplied card artwork is not covered by the software dependency licenses. Verify that you have permission to redistribute it if publishing on a public site.



## Quick guide: advanced networking

The default multiplayer remains the simplest choice. Use the automatic Nostr method or the existing alternate BitTorrent method. Nothing in Advanced network settings is necessary for ordinary use. A green header, green hand dock, highlighted local board and persistent **YOUR TURN** badge identify an actionable turn.

### Editable public relay and tracker pools
Open **Play online → Advanced network settings**, or the smaller **Advanced network settings** button on initial setup (this second entry starts without contacting the public lobby). Nostr and WebTorrent each have their own editable list, one wss:// URL per line. Blank means bundled defaults. Nonempty lists replace the selected strategy's default list. Invalid URLs, duplicates, and excessive entries are filtered; a list with no valid entries reverts to defaults. Save settings, or Reset to defaults. Settings are stored in the current browser and used for both public lobby and game room. The active public lobby is restarted when settings change. Players using custom signaling need a common working endpoint for their chosen strategy.

The pinned Trystero v0.27.0 package already contains a pool of 30 Nostr relays and five WebTorrent trackers. v2.2 selects seven Nostr relays using the original deterministic app-ID ordering (retaining the original first five), and all five trackers (retaining the original first three). The bundled pools can be viewed from Advanced network. Endpoint availability is best effort and not individually verified.

### Additional STUN and optional TURN
The default ICE configuration retains Google's three STUN hosts and Cloudflare, and adds the requested Mozilla hostname as another best-effort endpoint. Extra STUN URLs are appended to this list (deduplicated). The Mozilla hostname and public endpoints are not guaranteed to respond; the browser may simply ignore unreachable ones. A TURN URL, username and credential are optional and all three must be supplied to enable it. TURN is never required by default. Credentials are saved locally in browser storage (not encrypted by the game) and provided to the configured TURN service, not to other players or the signaling lobby. Use a trusted service; external TURN providers may have fees, limits or require self-hosting. Reset removes all custom settings and stored credentials.

### Direct Connect: manual copy/paste, no signaling or public rooms
This fallback uses native browser WebRTC data channels directly, with no Trystero relay/tracker connection. The default LAN-only checkbox uses **zero ICE servers**, i.e. no STUN or TURN at all. On a routable local network, this is a true offline multiplayer attempt. A direct connection cannot guarantee traversal of every NAT/firewall; for internet play, both people may uncheck LAN-only and use the configured STUN/TURN servers. No signaling service is used in either mode.

1. Both players open the same game on their devices. From initial setup use **Advanced network settings**, then expand **Direct connect (offline / copy-paste)**. Enter nicknames. A host selects player count, CPU fill, and deck rules in the regular room-creation controls above. Select LAN-only mode or save and use the ICE settings.
2. Host presses **Create direct room**. In the room press **Generate offer**, wait for gathering, then **Copy offer**. Send the whole offer to one intended player via any desired out-of-band channel (e.g. a messaging app or local file).
3. Guest pastes it into **Received host offer**, then chooses **Accept offer & create answer**. In the room choose **Copy answer** and return the answer to the host.
4. Host pastes it in **Guest answer**, presses **Connect guest**, and waits for the guest to appear in the roster. Repeat with a new offer for each additional guest. This supports 2–4 seats including teams; late guests take over CPUs.
5. Host starts normally, or starts earlier with CPUs enabled. If a guest leaves, their CPU takes over. For a closed connection, exchange a fresh offer and answer to rejoin; automatic signaling reconnect and public room discovery are intentionally absent in direct mode.

Keep the app open while exchanging codes. Each offer is single-use and tied to one room/handshake. Codes contain temporary network addresses and ICE/DTLS connection information; share only with intended players. Copy buttons select the text if the clipboard API is blocked. If no ICE candidates are found, the UI explains the problem; try another browser/network or use configured ICE servers. If browser security blocks file://, run python -m http.server 8000 in the game folder and open http://localhost:8000/ (use localhost on the same computer or static HTTPS hosting for other devices). Once the game shell is locally available, Direct LAN does not need internet access. Offline direct mode still requires a functioning local path between browsers.



## Deck rule
- **Reshuffle when draw deck is empty** is on by default. When a card must be drawn and the pile is empty, all discarded and spent cards are shuffled into a fresh draw pile. Spent cards include played distance cards and replaced/cleared battle or speed cards. Hands, visible active cards, safety protections, scores and the limit of two 200 km cards are preserved. Races continue toward exactly 1,000 km.
- Uncheck the setting for **Classic**: the original one-deck rules and original end-of-deck ending condition.
- The checkbox is available in the initial setup and online room creation. In the waiting room or before a rematch, the host can change it; it cannot be changed mid-race. The lobby lists the host's rule. The last local choice is remembered, and a guest always uses the host's rule.
- Reshuffles are counted beside the draw deck and logged. The shuffle occurs only when necessary; no duplicate cards are created.

## iPad/mobile update
The app uses a dark opaque page and header/footer, an opaque iOS standalone status bar instead of a translucent one, live viewport sizing, safe-area padding and tablet-scale controls. Desktop-UA iPads are detected as touch tablets. Mileage now uses a much larger number on every screen, with the 200 km usage count separately displayed. Native Safari/browser toolbars and the device's home indicator are OS-controlled; real-hardware verification may still be needed. If an existing installed PWA retains its old status-bar style after updating, remove its Home Screen shortcut and re-add from the updated Safari page.

## Update your GitHub Pages site (no build necessary)

1. Extract this ZIP into a temporary folder.
2. Upload **index.html**, **sw.js**, **manifest.webmanifest**, the complete **icons/** folder, and optionally **.nojekyll** to the existing GitHub Pages publishing folder (normally the root of your main branch). Also keep **licenses/** with the distribution.
3. Commit/push. If creating a new repository, enable Pages under Settings → Pages → Deploy from a branch → main → /(root).
4. After publication, open your Pages HTTPS URL. Reload any existing game tabs. Everyone should reload for the v2.10 interface; room-resizing remains compatible with v2.4 and v2.5. v2.2 retains the same v2 protocol/room namespace; older v2.0 hosts default to Classic and old guests can play in a v2.2-hosted race, but do not show the new rule. v1 rooms remain separate.
5. If installed already, close and reopen the app while online. A regular browser reload may be needed to get the new app code. If it is still outdated, clear the site's cached data and reopen; this removes saved local preferences/rejoin data.

The root game is ready to play. The development/ folder and handoff are optional and do not need to be uploaded. You can also host the same root files at another HTTPS static web host. Absolute paths are avoided, so GitHub project subdirectories work.

The accompanying standalone HTML works for playing in a browser (online networking is intended for HTTPS or localhost). It is the same game, but a single HTML file alone does not supply the manifest, service worker or icons needed for the full PWA.

## Online play

1. Choose **Play online**, enter a nickname, select Public or Private and choose 2, 3, 4 or 2v2 team mode.
2. Leave **Fill empty seats with CPUs** enabled for immediate play. Create your room and press Start race even if you are alone. Uncheck the option before creating your room to require all humans at the start.
3. Share the invite link/code. A public race remains discoverable while any CPU seats remain. A private race is unlisted and requires its secret invite.
4. New players can take over an available CPU even after a race has begun: the same token, existing hand, distance, protections, hazards, and team are retained. If the CPU's turn was already committed, the human waits for their next turn; an uncommitted CPU thought is canceled.
5. When a guest leaves, a CPU takes over automatically. A new guest may fill that seat, or the returning guest may reclaim it if the original seat is still available and their browser retains its session token.
6. Use the Room button to manage invitations and inspect seats. The host browser must stay open and connected. Host migration is not available.

The host controls the deck rule for the whole game. The default Nostr connection method and alternate BitTorrent method remain selectable. Both devices need the same method; changing it requires creating a new room. No player account, server deployment, database, API key, or paid subscription is required. The public relays and STUN services are best-effort, not guaranteed perpetual infrastructure.

## Mixed household / remote play

Players can connect from the same Wi-Fi or separate internet connections; each needs their own browser session. Shared public IPs do not count as one player. Restrictive NATs, guest Wi-Fi, VPNs and firewalls can still prevent direct WebRTC. No TURN service is configured by default; optional credentials can be entered in Advanced network settings. Try the alternate connection method or a different network if needed.

## Mobile and installation

Phones and touch tablets automatically get a compact landscape layout. The road is a straight 0–1000 km track; the desktop keeps its winding board. Tap cards and opposing player fields, and use the Discard Mode button. Swipe the hand horizontally if a very small viewport needs extra room.

- Android Chromium browsers: use **Install game** (when the browser offers it) or the browser menu → Install app / Add to Home Screen.
- iPhone/iPad: open the HTTPS site in Safari, tap Share → Add to Home Screen. Launch the installed icon.
- The manifest requests landscape. A fullscreen button attempts landscape lock where the device/browser allows it. If unavailable, rotate the device manually and turn off system portrait lock. In portrait the game displays a rotation prompt and blocks interaction; the game may continue to process remote or CPU turns while you rotate.
- Browser chrome may reduce usable height, so installed/fullscreen play is recommended for the smallest phones.
- Once the service worker finishes caching the game, the installed app can load and start a CPU game offline. Online discovery and live multiplayer still require connectivity. Reloading does not persist a solo race.

## Testing & known limits

Local Chromium integration tests use a test-only BroadcastChannel transport for reliable protocol tests. v2.1 added forced deck exhaustion, exact 1,000 km finishes across all four race modes, card-ID conservation, classic-deck regression, and guest resynchronization after reshuffling. The 1180×820 and 1366×1024 desktop-UA iPad emulations confirm full viewport coverage, along with small phones and desktop. These are browser emulations, not native iPad Safari tests. They cover public race discovery, CPU start and takeover, hand secrecy, leaving/replacement, returning guests, all-human team play, and private invites. The production HTML was tested for local CPU play and service-worker offline reload. Mobile layout was checked in 844×390 and 667×375 touch emulation. The user reported playing a full game of the prior edition; v2.2's public Internet WebRTC transport was not retested end-to-end in this environment. Test phones and home/remote devices after deployment. Native orientation enforcement varies by browser, especially iOS; the portrait gate is the fallback. The host must remain active.

See DEVELOPER-HANDOFF.md for the implementation, maintenance, and test commands. All dependency licenses are in licenses/ and embedded in the HTML where applicable.

## v2.2 verification
- Custom URL save/filter/reload/reset; verified actual config arguments use relayConfig.urls and rtcConfig.iceServers.
- Default redundancy 7 Nostr / 5 tracker, five default STUN URLs, optional TURN credential object, zero ICE servers in LAN-only mode.
- Local-turn cue appears/disappears on actual game turns and scales to phone/desktop.
- Browser integration with the test-only local transport passed ordinary drop-in play, teams, CPU replacement, refresh recovery, and reshuffle synchronization. Production static PWA passed offline loading.
- Manual offer/answer workflow and three-player game round/CPU takeover passed using a test-only deterministic RTCPeerConnection substitute; zero WebSocket constructions and zero configured ICE servers were observed. Native Chromium test reported no usable ICE candidates because the sandbox blocks network-interface enumeration. Real native manual connections require a follow-up test on your own devices. This release does not claim verified native WebRTC connectivity or guaranteed lifetime service availability.

## v2.3 verification
- Chromium layout test exercised desktop 1440×900 and 1024×768, landscape 667×375, 844×390, 600×320, and desktop-UA iPad emulations 1180×820 and 1366×1024. Checked all four visible effect strips, custom badges, coup fourre indicator, embedded Roboto, full desktop background, discard entry/exit/turn transitions and actual played-safety extra turn.
- Passed ordinary multiplayer CPU takeover, leave/replacement, refresh reconnect using the local test transport; passed production PWA cache, offline reload/CPU play, portrait gate and mobile/desktop board tests. Native iPad Safari and live remote WebRTC still require device testing.

## v2.4 verification
- Four independent browser tabs with the test-only local transport: full two-seat lobby expanded to three, guest arrived, switched to and from 2v2 in lobby, started, expanded the running race to four, new guest took the newly created CPU seat, interior CPU seat removed, connected guests compacted with their exact cards and tokens intact, all remaining guests completed turns, queued resize during move resolution, full card-ID conservation.
- Existing public takeover/leave/reconnect, private teams, and CPU replacement tests passed. Direct copy-paste resize and late third guest passed using the deterministic mock WebRTC data-channel transport; actual native remote/LAN WebRTC was not retried.
- Chromium phone touch/landscape emulation: 932×430, 844×390, 667×375, 844×320, 844×286, 720×240 and 667×220 pixels. Checked viewport fit, four player fields, all four safety badges, both active piles, full hand effects, discard toggle and room dialog. Actual browser safe areas and iPhone Safari still need real-hardware testing.
- Production PWA cache/portrait gate/offline solo/small phone/desktop track checks passed.
