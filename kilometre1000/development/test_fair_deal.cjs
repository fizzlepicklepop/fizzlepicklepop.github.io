// Node-only regression of the actual generated engine and network handlers.
// DOM and transport are test doubles: no browser, WebRTC or layout is claimed.
// Run: node development/test_fair_deal.cjs
const assert=require('node:assert/strict'), fs=require('node:fs'), path=require('node:path'), vm=require('node:vm');
const dir=__dirname, html=fs.readFileSync(path.join(dir,'index.html'),'utf8');
const scripts=[...html.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/gi)].map(m=>m[1]);
const code=scripts.find(s=>s.includes('function chooseOpeningSeat(playerCount)'));
assert(code,'No engine script found');
new vm.Script(code); // Entire production runtime syntax check.
function slice(a,b){const i=code.indexOf(a),j=code.indexOf(b,i+a.length);assert(i>=0&&j>i,[a,b]);return code.slice(i,j)}
function source(name){const s=fs.readFileSync(path.join(dir,name),'utf8');assert(code.includes(s),'Source not embedded: '+name);return s;}
function store(map=new Map()){return {getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,String(v)),removeItem:k=>map.delete(k)};}
function rig(shared=new Map()){
  const elems=new Map();
  function el(id=''){
    if(id&&elems.has(id))return elems.get(id);
    const classes=new Set(),children=[];
    const e={id,value:'',checked:false,disabled:false,innerHTML:'',textContent:'',children,options:[],style:{setProperty(){}},
      classList:{add(...c){c.forEach(x=>classes.add(x))},remove(...c){c.forEach(x=>classes.delete(x))},contains:c=>classes.has(c),toggle(c,v=!classes.has(c)){if(v)classes.add(c);else classes.delete(c);return v;}},
      append(...c){children.push(...c)},prepend(...c){children.unshift(...c)},replaceChildren(...c){children.splice(0,children.length,...c)},
      addEventListener(){},remove(){},setAttribute(){},focus(){},select(){}};
    if(id)elems.set(id,e);return e;
  }
  const doc={getElementById:el,createElement:()=>el(),body:el('body'),querySelectorAll:()=>[],addEventListener(){}};
  const ctx=vm.createContext({console,atob,btoa,crypto:globalThis.crypto,TextEncoder,TextDecoder,structuredClone,queueMicrotask,
    setTimeout:()=>0,clearTimeout(){},setInterval:()=>0,clearInterval(){},cancelAnimationFrame(){},
    document:doc,$:el,localStorage:store(shared),sessionStorage:store(),location:{href:'http://localhost/',hash:''},history:{replaceState(){}},
    matchMedia:()=>({matches:true}),ensureAudio(){},setStatus(){},initNetworkSettings(){},initDirectControls(){},updateDirectControls(){},
    SFX:{draw(){}},renderAll(){},executePlay(){},executeDiscard(){},timers:[],seen:new Set(),prevKm:[],prevPiles:[],lastTurn:null,won:false,pawns:[],aiming:null,
    later:()=>0,confirm:()=>true,navigator:{},sent:[]});
  ctx.window=ctx;ctx.addEventListener=()=>{};
  el('modeSelect').value='4';el('charSelect').value='0';
  Object.assign(el('mpMode'),{value:'4'});el('mpProvider').value='nostr';el('mpVisibility').value='public';el('mpAllowCpu').checked=true;
  const run=s=>vm.runInContext(s,ctx);
  run(slice('    const CHARACTERS = [','    const TRACK_POINTS = ['));
  run(slice('    const MATCH = {','    function cardPip('));
  run(slice('    function buildDeck() {','    /* =====================================================================\n       GAME STATE & RULES ENGINE'));
  run(slice('    let G = null;','    function animateFly(')); // state, init, logging, legal moves
  run(slice('    function startTurn() {','    function endTurn('));
  run(slice('const rawDeck=buildDeck;','/* ===== Karts drive along the road ===== */'));
  run(source('recycle-rules.js'));
  run(source('room-resize.js'));
  run(source('multiplayer.js'));
  // Test uses actual handlers + game engine; drawing functions not needed.
  return {run,ctx,el,shared};
}
function plain(v){return JSON.parse(JSON.stringify(v));}
function eq(actual,expected){assert.deepEqual(plain(actual),expected)}
const a=rig();
for(const id of ['fairDealSelect','mpFairDeal','mpRoomFairDeal']){
  assert.match(html,new RegExp('<input[^>]+id="'+id+'"[^>]+checked'));
  assert.equal((html.match(new RegExp('id="'+id+'"','g'))||[]).length,1);
}
assert(a.el('fairDealSelect').checked&&a.el('mpFairDeal').checked);
a.run("$('fairDealSelect').checked=false;$('fairDealSelect').onchange()");
assert.equal(a.el('mpFairDeal').checked,false);
assert.equal(a.shared.get('mb-fair-deal'),'false');
assert(a.el('recycleSelect').checked&&a.el('mpRecycle').checked);
const resumed=rig(a.shared);assert.equal(resumed.el('fairDealSelect').checked,false);
resumed.run("$('mpFairDeal').checked=true;$('mpFairDeal').onchange()");
assert(resumed.el('fairDealSelect').checked);
console.log('Default, cross-setup toggle synchronization, persistence and independent recycling: PASS');
// A deterministic shuffle makes exact comparisons possible: with this RNG
// raw Fisher-Yates leaves the deck in ID order, including adjacent safeties.
for(const mode of ['2','3','4','4t']){
  a.el('modeSelect').value=mode;
  const n=mode==='4t'?4:Number(mode);
  const output=a.run(`(()=>{const old=Math.random;Math.random=()=>.999999;try{
    const raw=rawDeck(),pure=buildDeck(false),fair=buildDeck(true),first=fair.slice(0,${n}*6);
    const quarter=new Set(fair.slice(${n}*6).reverse().flatMap((c,i,arr)=>c.type==='safety'?[Math.floor(i*4/arr.length)]:[]));
    return {raw:raw.map(c=>c.id),pure:pure.map(c=>c.id),fair:fair.map(c=>c.id),quarter:[...quarter],hands:Array.from({length:${n}},(_,i)=>first.slice(i*6,i*6+6).map(c=>[c.key,c.type,c.value]))};
  }finally{Math.random=old}})()`);
  eq(output.pure,plain(output.raw));
  assert.equal(new Set(output.fair).size,output.raw.length);
  eq([...output.fair].sort((a,b)=>a-b),[...output.raw].sort((a,b)=>a-b));
  assert.equal(output.quarter.length,4);
  for(const h of output.hands){
    assert.equal(h[0][0],'greenLight');
    assert(h.slice(1,3).every(c=>c[1]==='distance'&&c[2]<=100));
    assert.equal(h[3][1],'attack');assert.equal(h[4][1],'defense');assert.notEqual(h[5][2],200);
  }
}
console.log('Pure Random is exactly the unmodified Fisher-Yates deck; Fair Deal conserves all IDs and maintains hand guarantees/one safety per quarter: PASS');
for(const enabled of [true,false])for(const seat of [0,1]){
  const got=a.run(`(()=>{
    $('fairDealSelect').checked=${enabled};$('modeSelect').value='2';chooseOpeningSeat=()=>0;initGame();
    const p=G.players[${seat}],all=[...cardCatalog.values()],take=k=>all.find(c=>c.key===k),want=take('spareTire');
    G.turn=${seat};G.busy=false;p.board.battle=take('flatTire');p.hand=[take('d25')];p.stuck=0;
    G.deck=[want,take('d100'),take('d75'),take('d50')];G.discard=[];G.spent=[];
    const drawn=[];for(let i=0;i<3;i++){startTurn();drawn.push(p.hand.at(-1).key)}
    return {rule:G.fairDeal,drawn,stuck:p.stuck,remaining:G.deck.map(c=>c.key)};
  })()`);
  eq(got.drawn,['d50','d75',enabled?'spareTire':'d100']);
  eq(got.remaining,[enabled?'d100':'spareTire']);
  assert.equal(got.rule,enabled);assert.equal(got.stuck,0);
}
console.log('Third-turn bad-luck protection only with Fair Deal enabled, identical human/CPU treatment: PASS');
a.run("$('fairDealSelect').checked=false;$('recycleSelect').checked=true;initGame();const first=G.fairDeal;$('fairDealSelect').checked=true;$('fairDealSelect').onchange();");
assert.equal(a.run('G.fairDeal'),false);
assert.equal(a.run('G.recycle'),true);
a.run("G.deck=[];G.discard=[...cardCatalog.values()].slice(0,3);G.spent=[];refillDrawDeck()");
assert.equal(a.run('G.deck.length===3&&G.reshuffles===1&&!G.fairDeal'),true);
console.log('Active race rule is immutable; Pure Random can still recycle a depleted deck: PASS');

(async()=>{
 // Execute the real room creation route with a test enterRoom boundary.
 const creation=rig();
 await creation.run(`(async()=>{onlineIdentity=async()=>{MP.identity={userId:'AAAAAAAAAAAAAAAAAAAAAA'}};enterRoom=async info=>{MP.roomInfo=info};$('mpFairDeal').checked=false;await createOnline()})()`);
 assert.equal(creation.run('MP.roomInfo.fairDeal'),false);
 // Direct-connect host path shares exactly the same selectable rule.
 creation.run(source('direct-connect.js'));
 await creation.run(`(async()=>{checkDirectSupport=()=>{};ManualRoom=class{constructor(info){this.info=info}};MP.role=null;$('mpFairDeal').checked=true;await startDirectHost()})()`);
 assert.equal(creation.run('MP.roomInfo.fairDeal'),true);
 assert.equal(creation.run("MP.roomInfo.provider==='direct'"),true);
 console.log('Automatic and direct room creation use selected deal preference: PASS');
 const host=rig(), guest=rig();
 const hostId='AAAAAAAAAAAAAAAAAAAAAA',guestId='BBBBBBBBBBBBBBBBBBBBBB';
 host.run(`MP.role='host';MP.phase='waiting';MP.identity={userId:'${hostId}'};MP.roomInfo={provider:'nostr',id:'a'.repeat(32),host:'${hostId}',public:true,name:'Test race',mode:'3',allowCpu:true,recycle:false,fairDeal:true};
 MP.connected=true;MP.seats=[{name:'Host',car:0,connected:true,cpu:false,user:'${hostId}',peer:null}, {name:'Guest',car:1,connected:true,cpu:false,user:'${guestId}',peer:'g',token:'b'.repeat(32),resizeCapable:true},cpuSeat(2,2)];
 MP.action={send:(m,o)=>{sent.push(m);return Promise.resolve()}};MP.lobbyAction=MP.action;
 $('modeSelect').value='3';$('mpRoomFairDeal').checked=false;$('mpRoomFairDeal').onchange();
 `);
 assert.equal(host.run('MP.roomInfo.fairDeal'),false);
 assert(host.ctx.sent.some(m=>m.type==='ad'&&m.fairDeal===false));
 const roster=host.ctx.sent.find(m=>m.type==='roster');
 assert.equal(roster.fairDeal,false);
 guest.run(`MP.role='guest';MP.phase='waiting';MP.roomInfo={provider:'nostr',host:'${hostId}',mode:'3',id:'a'.repeat(32)};MP.hostPeer='h';MP.token='b'.repeat(32);MP.guestSeat=1;localSeat=1;`);
 guest.ctx.message=plain(roster);guest.run(`onRoomMessage(message,{userId:'${hostId}',peerId:'h'})`);
 assert.equal(guest.run('MP.roomInfo.fairDeal'),false);
 assert.match(guest.el('mpRoomMeta').textContent,/Pure Random/);
 assert(guest.el('mpRoomFairDealOption').classList.contains('hidden'));
 // Start from guest seat, then verify authoritative snapshot incl private hand.
 host.run('chooseOpeningSeat=()=>1;startOnlineRace()');
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(host.run('G.fairDeal'),false);
 const shot=host.ctx.sent.filter(m=>m.type==='snapshot').at(-1);
 assert(shot&&shot.fairDeal===false&&shot.roomFairDeal===false&&shot.turn===1&&shot.hand.length===7);
 guest.ctx.message=plain(shot);guest.run(`onRoomMessage(message,{userId:'${hostId}',peerId:'h'})`);
 assert.equal(guest.run('G.fairDeal'),false);
 assert.equal(guest.run('canLocalAct()'),true);
 assert.equal(guest.run('G.players[0].hand.length'),0);
 assert.equal(guest.run('G.players[1].hand.length'),7);
 assert.match(guest.el('mpRoomMeta').textContent,/Pure Random/);
 host.run('showRoom()');
 assert(host.el('mpRoomFairDealOption').classList.contains('hidden'));
 host.run("$('mpRoomFairDeal').checked=true;$('mpRoomFairDeal').onchange()");
 assert.equal(host.run('G.fairDeal===false&&MP.roomInfo.fairDeal===false'),true);
 // Change only the next race after the current race ends.
 host.run("G.gameOver=true;drawRoom();$('mpRoomFairDeal').checked=true;$('mpRoomFairDeal').onchange()");
 assert.equal(host.run('G.fairDeal===false&&MP.roomInfo.fairDeal===true'),true);
 host.run('publishNow()');
 const ending=host.ctx.sent.filter(m=>m.type==='snapshot').at(-1);
 assert.equal(ending.fairDeal,false);assert.equal(ending.roomFairDeal,true);
 guest.ctx.message=plain(ending);guest.run(`onRoomMessage(message,{userId:'${hostId}',peerId:'h'})`);
 assert.equal(guest.run('G.fairDeal===false&&MP.roomInfo.fairDeal===true'),true);
 host.run('startOnlineRace()');await new Promise(resolve=>setImmediate(resolve));
 const rematch=host.ctx.sent.filter(m=>m.type==='snapshot').at(-1);
 assert(rematch.fairDeal===true&&rematch.roomFairDeal===true&&rematch.match!==shot.match);
 guest.ctx.message=plain(rematch);guest.run(`onRoomMessage(message,{userId:'${hostId}',peerId:'h'})`);
 assert.equal(guest.run('G.fairDeal===true&&MP.roomInfo.fairDeal===true'),true);
 // Omitted optional fields in a legacy host snapshot default to Fair Deal.
 const legacy=plain(rematch);delete legacy.fairDeal;delete legacy.roomFairDeal;
 guest.ctx.message=legacy;assert.equal(guest.run('hydrate(message).fairDeal'),true);
 guest.ctx.message=plain(roster);delete guest.ctx.message.fairDeal;
 guest.run('installGuestLayout(message,normalizeRoster(message.seats,3),0)');
 assert.equal(guest.run('MP.roomInfo.fairDeal'),true);
 console.log('Ad, roster, guest metadata/private snapshot, locked in-game rule, rematch and legacy-field defaults: PASS');
 console.log('PASS all Fair Deal engine and network-handler tests (simulated DOM and transport)');
})().catch(e=>{console.error(e);process.exitCode=1});
