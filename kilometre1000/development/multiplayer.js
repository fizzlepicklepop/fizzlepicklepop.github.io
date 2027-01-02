/* ==========================================================================
   ONLINE MULTIPLAYER · Trystero 0.27.0, host-authoritative, no backend
   The existing game engine is only executed on the host or in solo mode.
   Guest browsers render sanitized, seat-specific projections of authoritative
   state and submit card IDs/target indices, never a modified game state.
   ========================================================================== */
// Opaque v2 matchmaking key: deliberately stable across the rebrand.
const MP_APP=atob('cm9hZC1yYWNlL21pbGxlLWJvcm5lcy1icm93c2VyLW1wLXYyLTIwMjc=');
const MP_VERSION=2;
const MP_LOBBY='public-lobby-v2';
const MP_MODES={'2':'2 players · Duel','3':'3 players · Free-for-all','4':'4 players · Free-for-all','4t':'4 players · 2v2 teams'};
const MP={
  role:null, phase:'idle', provider:'nostr', identity:null, lobby:null, lobbyAction:null,
  room:null, action:null, roomInfo:null, seats:[], guestSeat:null, token:null,
  connected:false, paused:false, pending:null, match:null, rev:0, lastSig:'',
  logs:[], listings:new Map(), lobbyTimer:0, sessionTimer:0, lobbyGeneration:0,
  sessionGeneration:0, lastHostSeen:0, retiredMatches:new Set(), hostPeer:null, joiningSince:0,
  publishQueued:false, busyUI:false, lastError:'', lastHello:0,cpuThink:null,cpuExecuting:null,
  layoutRev:0,layoutTargetRev:0,resizeQueued:null,resizeChoice:null,resizeNotice:'',resizeChecking:false,
};
const cardCatalog=new Map(rawDeck().map(c=>[c.id,Object.freeze(c)]));
const safetyCatalog=new Map([...cardCatalog.values()].filter(c=>c.type==='safety').map(c=>[c.key,c]));
const hostOriginalPlay=executePlay, hostOriginalDiscard=executeDiscard;
function escapeHTML(v){return String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));}
function cleanText(v,max=32){
  return String(v??'').normalize('NFKC').replace(/[^\p{L}\p{N} ._!?'’&+\-·]/gu,'').trim().slice(0,max);
}
function validMode(v){return typeof v==='string'&&Object.hasOwn(MP_MODES,v);}
function capacity(mode){return mode==='4t'?4:Number(mode);}
function randomHex(bytes=16){
  return Array.from(crypto.getRandomValues(new Uint8Array(bytes)),x=>x.toString(16).padStart(2,'0')).join('');
}
function validID(x){return typeof x==='string'&&/^[a-zA-Z0-9]{22}$/.test(x);}
function validHex(x){return typeof x==='string'&&/^[a-f0-9]{32}$/.test(x);}
function readSetting(key){try{return localStorage.getItem(key)||'';}catch{return '';}}
function writeSetting(key,value){try{localStorage.setItem(key,value);}catch{}}
function readResume(room){try{return sessionStorage.getItem('mb-resume-'+room)||'';}catch{return '';}}
function writeResume(room,token){try{if(token)sessionStorage.setItem('mb-resume-'+room,token);else sessionStorage.removeItem('mb-resume-'+room);}catch{}}
function nickname(){return cleanText($('mpName').value,18)||'Racer';}
function setVisible(id,yes){$(id).classList.toggle('hidden',!yes);}
function text(id,s){$(id).textContent=String(s);}
function providerName(p){return p==='direct'?'Direct (copy-paste)':p==='torrent'?'BitTorrent':'Nostr';}
function inviteCode(info){
  return ['mb2',info.provider,info.id,info.host,info.secret||'-'].join('.');
}
function inviteURL(info){return location.href.split('#')[0]+'#mp='+inviteCode(info);}
function parseInvite(input){
  const v=String(input).trim().replace(/^.*#mp=/,'');
  const a=v.split('.');
  if(a.length!==5||a[0]!=='mb2'||!['nostr','torrent'].includes(a[1])||!validHex(a[2])||!validID(a[3])||!(a[4]==='-'||validHex(a[4])))return null;
  return {provider:a[1],id:a[2],host:a[3],secret:a[4]==='-'?'':a[4]};
}
function send(action, msg, target){
  if(!action)return Promise.resolve();
  return action.send({v:MP_VERSION,...msg},target?{target}:undefined).catch(err=>{
    console.debug('Multiplayer delivery unavailable:',err?.message||err);
  });
}
function peerSend(msg,peer){return send(MP.action,msg,peer);}
function roomConfig(extra={},provider=MP.provider){return {appId:MP_APP,identity:MP.identity,maxReceiveBytes:65536,rtcConfig:iceConfig(),relayConfig:signalingConfig(provider),...extra};}
async function onlineIdentity(){
  if(!window.MPProviders||!window.RTCPeerConnection||!crypto?.subtle)throw new Error('Online play requires a modern browser on HTTPS or localhost.');
  if(!MP.identity)MP.identity=await window.MPProviders.nostr.createUserIdentity();
  return MP.identity;
}
function setOnlineError(msg){
  MP.lastError=String(msg).slice(0,180);
  text('mpLobbyStatus',MP.lastError);
  if(MP.role)text('mpRoomStatus',MP.lastError);
}
function showSetup(){
  setVisible('onlineModal',false);setVisible('roomModal',false);setVisible('setupModal',true);
}
function resetVisuals(){
  timers.forEach(clearTimeout);timers=[];MP.cpuThink=null;MP.cpuExecuting=null;aiming=null;seen=new Set();prevKm=[];prevPiles=[];lastTurn=null;won=false;
  pawns.forEach(p=>{cancelAnimationFrame(p.raf);p.remove();});pawns=[];
  setVisible('targetModal',false);setVisible('winModal',false);
}
function clearTable(){
  resetVisuals();G=null;localSeat=0;
  $('playersGrid').replaceChildren();$('handCards').replaceChildren();$('turnRingSvg').replaceChildren();
  $('pawnsLayer').replaceChildren();$('logBox').replaceChildren();text('deckCount','0');text('discardCount','0 cards');
  $('discardStack').className='discard-stack';text('discardStack','Empty');
  $('discardModeBtn').disabled=true;setStatus('Choose a game mode to begin.');syncTurnCue();
}
function clearLobbyList(){MP.listings.clear();drawLobby();}
function drawLobby(){
  const root=$('mpRooms');root.replaceChildren();
  const now=Date.now(), rows=[...MP.listings.values()].filter(x=>now-x.seen<26000&&x.count<x.cap);
  rows.sort((a,b)=>b.seen-a.seen);
  if(!rows.length){const empty=document.createElement('div');empty.className='mp-empty';empty.textContent='No joinable rooms discovered yet. Create one or share an invite.';root.append(empty);return;}
  for(const r of rows.slice(0,50)){
    const row=document.createElement('div');row.className='mp-row';
    const left=document.createElement('div'),title=document.createElement('strong'),sub=document.createElement('small');
    title.textContent=r.name;sub.textContent=r.hostName+' · '+MP_MODES[r.mode]+' · '+recycleLabel(r.recycle)+' · '+fairDealLabel(r.fairDeal)+' · '+(r.phase==='playing'?'Racing · '+(r.cap-r.count)+' CPU seat'+(r.cap-r.count===1?'':'s'):r.phase==='finished'?'Rematch available':'Waiting');left.append(title,sub);
    const btn=document.createElement('button');btn.textContent=(r.phase==='playing'?'Take over':'Join')+' · '+r.count+'/'+r.cap;
    btn.onclick=()=>joinOnline({provider:MP.provider,id:r.id,host:r.host,secret:''});
    row.append(left,btn);root.append(row);
  }
}
function lobbySummary(){
  if(!MP.lobby)return;
  const peers=Object.keys(MP.lobby.getPeers()).length;
  const sockets=window.MPProviders[MP.provider].getRelaySockets?.()||{};
  const relayCount=Object.values(sockets).filter(s=>s.readyState===1).length;
  text('mpLobbyStatus',relayCount||peers ? providerName(MP.provider)+' · '+peers+' lobby peer'+(peers===1?'':'s')+' discovered' : 'Looking for peers via '+providerName(MP.provider)+'… Try alternate connection if discovery fails.');
}
function advertise(target){
  if(MP.role!=='host'||!MP.roomInfo?.public||!MP.lobbyAction)return;
  const count=MP.seats.filter(s=>s.connected&&!s.cpu).length;
  const r=MP.roomInfo;
  if(count>=capacity(r.mode))return send(MP.lobbyAction,{type:'remove',id:r.id},target);
  const phase=MP.phase==='playing'?(G?.gameOver?'finished':'playing'):'waiting';
  return send(MP.lobbyAction,{type:'ad',id:r.id,name:r.name,hostName:MP.seats[0].name,mode:r.mode,count,phase,recycle:!!r.recycle,fairDeal:r.fairDeal!==false},target);
}
function retract(){
  if(MP.role==='host'&&MP.roomInfo?.public)return send(MP.lobbyAction,{type:'remove',id:MP.roomInfo.id});
}
async function closeLobby(){
  MP.lobbyGeneration++;clearInterval(MP.lobbyTimer);MP.lobbyTimer=0;
  const old=MP.lobby;MP.lobby=null;MP.lobbyAction=null;clearLobbyList();
  if(old)await old.leave().catch(()=>{});
}
async function openLobby(provider=MP.provider){
  if(MP.lobby&&MP.provider===provider){send(MP.lobbyAction,{type:'query'});lobbySummary();return;}
  await closeLobby();
  const generation=++MP.lobbyGeneration;MP.provider=provider;$('mpProvider').value=provider;
  text('mpLobbyStatus','Connecting to '+providerName(provider)+'…');
  try{
    await onlineIdentity();
    if(generation!==MP.lobbyGeneration)return;
    const room=window.MPProviders[provider].joinRoom(roomConfig({maxUsers:32},provider),MP_LOBBY);
    MP.lobby=room;
    const a=room.makeAction('lobby-v2');MP.lobbyAction=a;
    a.onMessage((m,ctx)=>{
      if(room!==MP.lobby||!m||m.v!==MP_VERSION||!validID(ctx.userId))return;
      if(m.type==='query'){advertise(ctx.peerId);return;}
      if(!validHex(m.id))return;
      const key=ctx.userId+':'+m.id;
      if(m.type==='remove'){MP.listings.delete(key);drawLobby();return;}
      if(m.type!=='ad'||!validMode(m.mode)||!Number.isInteger(m.count)||m.count<1||m.count>capacity(m.mode))return;
      if(MP.listings.size>=100&&!MP.listings.has(key))return;
      MP.listings.set(key,{id:m.id,host:ctx.userId,name:cleanText(m.name)||'Race',hostName:cleanText(m.hostName,18)||'Racer',mode:m.mode,count:m.count,cap:capacity(m.mode),recycle:!!m.recycle,fairDeal:m.fairDeal!==false,phase:['waiting','playing','finished'].includes(m.phase)?m.phase:'waiting',seen:Date.now()});
      drawLobby();
    });
    room.onPeerJoin(({peerId})=>{send(a,{type:'query'},peerId);advertise(peerId);lobbySummary();},{replay:true});
    room.onPeerLeave(({userId})=>{for(const [k,r] of MP.listings)if(r.host===userId)MP.listings.delete(k);drawLobby();lobbySummary();});
    room.onError(e=>{if(room===MP.lobby)console.debug('Lobby signaling:',e);});
    MP.lobbyTimer=setInterval(()=>{
      const now=Date.now();for(const [k,r] of MP.listings)if(now-r.seen>=26000)MP.listings.delete(k);
      if(!$('onlineModal').classList.contains('hidden'))drawLobby();
      advertise();lobbySummary();
    },7000);
    await room.ready;
    if(room===MP.lobby){send(a,{type:'query'});lobbySummary();}
  }catch(e){if(generation===MP.lobbyGeneration)setOnlineError('Lobby setup failed: '+(e.message||e)+'. Try alternate connection.');}
}
async function showOnline(){
  ensureAudio();setVisible('setupModal',false);setVisible('onlineModal',true);drawLobby();
  await openLobby($('mpProvider').value);
}
function rosterView(){
  return MP.seats.map((s,i)=>({id:i,name:s.name,car:s.car,connected:!!s.connected,cpu:!!s.cpu}));
}
function normalizeRoster(list,cap){
  if(!Array.isArray(list)||list.length!==cap)return null;
  const result=[];
  for(let i=0;i<list.length;i++){
    const s=list[i];if(!s||s.id!==i||!Number.isInteger(s.car)||s.car<0||s.car>=CHARACTERS.length||typeof s.connected!=='boolean'||typeof s.cpu!=='boolean'||s.connected===s.cpu)return null;
    result.push({name:cleanText(s.name,18)||'Racer',car:s.car,connected:s.connected,cpu:s.cpu});
  }
  if(!result[0].connected||result[0].cpu)return null;
  return result;
}
function showRoom(){
  if(!MP.role)return;
  setVisible('onlineModal',false);setVisible('setupModal',false);setVisible('roomModal',true);drawRoom();
}
function drawRoom(){
  if(!MP.role)return;
  const r=MP.roomInfo;
  text('mpRoomTitle',r.name||'Race room');
  text('mpRoomMeta',(r.public===false?'Private · ':r.public===true?'Public · ':'')+(MP_MODES[r.mode]||'Connecting')+' · '+providerName(r.provider)+(validMode(r.mode)?' · '+recycleLabel(r.recycle)+' · '+fairDealLabel(r.fairDeal):''));
  $('mpInviteOut').value=r.provider==='direct'?'':inviteURL(r);
  const list=$('mpSeats');list.replaceChildren();
  const total=validMode(r.mode)?capacity(r.mode):Math.max(2,MP.seats.length);
  const humanCount=MP.seats.filter(s=>s.connected&&!s.cpu).length, cpuCount=total-humanCount;
  const host=MP.role==='host',running=MP.phase==='playing'&&G&&!G.gameOver;
  for(let i=0;i<total;i++){
    const s=MP.seats[i],row=document.createElement('div');row.className='mp-row';
    if(s)row.style.setProperty('--seat-color',CHARACTERS[s.car].color);
    const l=document.createElement('div'),label=document.createElement('strong'),sub=document.createElement('small');
    label.textContent=s?CHARACTERS[s.car].emoji+' '+s.name+(i===localSeat&&!s.cpu?' (you)':''):'Open seat';
    sub.textContent=s?(s.cpu?(running?'CPU driving · available for takeover':'Open seat · CPU at start'):(i===0?'Host · ':'')+'Connected'):'Waiting for a player';
    l.append(label,sub);row.append(l);list.append(row);
    if(host&&i>0&&s?.connected){
      const kick=document.createElement('button');kick.textContent='Remove';kick.onclick=()=>{
        if(!confirm('Remove '+s.name+'? A CPU will take over this seat.'))return;
        if(s.peer)peerSend({type:'closed',reason:'Host removed this seat.'},s.peer);
        replaceWithCpu(i,false);
      };row.append(kick);
    }
  }
  const all=humanCount===total;
  setVisible('mpRoomCpuOption',host&&!running);
  $('mpRoomAllowCpu').checked=!!r.allowCpu;
  setVisible('mpRoomRecycleOption',host&&!running);
  $('mpRoomRecycle').checked=!!r.recycle;
  setVisible('mpRoomFairDealOption',host&&!running);
  $('mpRoomFairDeal').checked=r.fairDeal!==false;
  $('mpStart').classList.toggle('hidden',!host||running);
  $('mpStart').disabled=!host||(!all&&!r.allowCpu)||running;
  text('mpStart',G?.gameOver&&MP.phase==='playing'?'Start rematch':cpuCount&&r.allowCpu?'Start with '+cpuCount+' CPU'+(cpuCount===1?'':'s'):'Start race');
  setVisible('mpReturn',!!running);
  setVisible('mpReset',host&&!!running);
  $('mpRoomClose').disabled=!running;
  updateDirectControls();drawResizeControls();
  if(roomLayoutPending())text('mpRoomStatus','Synchronizing the new room size…');
  else if(MP.phase==='joining'&&r.provider==='direct')text('mpRoomStatus','Direct connection · exchange the offer and answer below.');
  else if(MP.phase==='joining'){
    const elapsed=Math.floor((Date.now()-MP.joiningSince)/1000);
    text('mpRoomStatus',elapsed>22?'Still unable to reach host. Check invite, provider, VPN or network. You can leave and retry.':'Finding host… ('+elapsed+'s)');
  }else if(!MP.connected||MP.paused)text('mpRoomStatus',r.provider==='direct'?'Host is unreachable. Leave and exchange a new offer if the connection has closed.':'Connection to host lost. Attempting to reconnect; a CPU may take over your seat.');
  else if(MP.phase==='playing')text('mpRoomStatus',G?.gameOver?'Race finished. Host can start a rematch.':'Race in progress · '+humanCount+'/'+total+' humans · '+cpuCount+' CPU'+(cpuCount===1?'':'s')+'.');
  else text('mpRoomStatus',all?(host?'Everyone is connected. Start the race!':'Everyone connected. Waiting for host.'):humanCount+'/'+total+' humans · '+cpuCount+' open seat'+(cpuCount===1?'':'s')+(r.allowCpu?' · CPUs fill empty seats.':' · waiting for players.'));
}
function updateBadge(){
  setVisible('mpNetBtn',!!MP.role);
  $('mpNetBtn').classList.toggle('mp-offline',!!MP.role&&(!MP.connected||MP.paused));
  text('mpNetBtn',MP.role?(MP.paused?'⚠ Room paused':MP.connected?'🌐 Room':'🌐 Connecting'):'🌐 Room');
}
async function createOnline(){
  if(MP.busyUI||MP.role)return;MP.busyUI=true;$('mpCreate').disabled=true;
  const provider=$('mpProvider').value;
  try{
    await onlineIdentity();
    const pub=$('mpVisibility').value==='public';
    const info={provider,id:randomHex(),host:MP.identity.userId,secret:pub?'':randomHex(),public:pub,name:cleanText($('mpRoomName').value)||nickname()+'’s race',mode:$('mpMode').value,allowCpu:$('mpAllowCpu').checked,recycle:$('mpRecycle').checked,fairDeal:$('mpFairDeal').checked};
    await enterRoom(info,true);
  }catch(e){setOnlineError('Could not create room: '+(e.message||e));}
  finally{MP.busyUI=false;$('mpCreate').disabled=false;}
}
async function joinOnline(info){
  if(MP.busyUI||MP.role)return;MP.busyUI=true;$('mpJoin').disabled=true;
  try{await onlineIdentity();if(info.host===MP.identity.userId)throw new Error('You cannot join your own room as a second player. Open a new browser tab.');await enterRoom(info,false);}
  catch(e){setOnlineError('Could not join: '+(e.message||e));}
  finally{MP.busyUI=false;$('mpJoin').disabled=false;}
}
async function enterRoom(info,isHost,directRoom=null){
  if(G&&!G.gameOver&&!confirm('Leave the current solo race and join online?'))return;
  ensureAudio();clearTable();writeSetting('mb-nickname',nickname());
  setVisible('onlineModal',false);setVisible('setupModal',false);
  MP.role=isHost?'host':'guest';MP.phase=isHost?'waiting':'joining';
  MP.roomInfo={...info};MP.seats=[];MP.guestSeat=null;MP.token=null;MP.connected=isHost;MP.paused=false;MP.pending=null;
  MP.layoutRev=0;MP.layoutTargetRev=0;MP.resizeQueued=null;MP.resizeChoice=null;MP.resizeNotice='';MP.logs=[];MP.match=null;MP.retiredMatches.clear();MP.rev=0;MP.lastSig='';MP.hostPeer=null;MP.joiningSince=Date.now();MP.lastHostSeen=0;MP.lastHello=0;
  if(isHost){
    const car=Number($('charSelect').value);
    MP.seats.push({name:nickname(),car,connected:true,cpu:false,user:info.host,peer:null,token:null});
    for(let i=1;i<capacity(info.mode);i++)MP.seats.push(cpuSeat(i,(car+i)%CHARACTERS.length));
  }
  else MP.token=validHex(readResume(info.id))?readResume(info.id):randomHex();
  const generation=++MP.sessionGeneration;
  showRoom();updateBadge();
  try{
    if(isHost&&info.public){await openLobby(info.provider);}else await closeLobby();
    if(generation!==MP.sessionGeneration)return;
    MP.provider=info.provider;
    const room=directRoom||window.MPProviders[info.provider].joinRoom(roomConfig({maxUsers:8,...(info.secret?{password:info.secret}:{})},info.provider),'game-'+info.id);
    MP.room=room;MP.action=room.makeAction('race-v2');
    MP.action.onMessage((m,ctx)=>{if(room===MP.room)onRoomMessage(m,ctx);});
    room.onPeerJoin(ctx=>{
      if(room!==MP.room)return;
      if(MP.role==='guest'&&ctx.userId===info.host){MP.hostPeer=ctx.peerId;hello();}
    },{replay:true});
    room.onPeerLeave(ctx=>{
      if(room!==MP.room)return;
      if(MP.role==='host'){
        const i=MP.seats.findIndex((s,n)=>n>0&&s.peer===ctx.peerId);
        if(i>0)replaceWithCpu(i,true);
      }else if(ctx.peerId===MP.hostPeer){
        MP.connected=false;MP.paused=true;MP.hostPeer=null;MP.pending=null;aiming=null;
        if(G)renderAll();updateBadge();showRoom();text('mpRoomStatus',info.provider==='direct'?'Host disconnected. Leave and exchange a new direct offer.':'Host disconnected. Attempting to reconnect…');
      }
    });
    room.onError(e=>{if(room===MP.room)console.debug('Game room signaling:',e);});
    clearInterval(MP.sessionTimer);MP.sessionTimer=setInterval(sessionTick,2000);
    await room.ready;
    if(generation!==MP.sessionGeneration)return;
    if(isHost){advertise();drawRoom();}else{hello();drawRoom();}
  }catch(e){if(generation===MP.sessionGeneration){await leaveOnline(false);setOnlineError('Room failed: '+(e.message||e));setVisible('onlineModal',true);}}
}
function hello(){
  if(MP.role!=='guest'||!MP.hostPeer||!MP.action)return;
  MP.lastHello=Date.now();
  peerSend({type:'hello',token:MP.token,name:nickname(),car:Number($('charSelect').value),resize:1},MP.hostPeer);
}
// The host owns every seat. CPUs are fixed seats, not transient players.
function cpuSeat(i,car,token=null,resumeName=null){
  return {name:'CPU '+(i+1),car,connected:false,cpu:true,user:null,peer:null,token,resumeName,lastSeen:0};
}
function humanCount(){return MP.seats.filter(s=>s.connected&&!s.cpu).length;}
function scheduleCpuTurn(p,ms){
  const race=G;
  if(!p||p.isHuman||!p.hand.length||G.gameOver)return;
  if(!MP.role){later(()=>{if(G===race&&G.players[G.turn]===p&&!p.isHuman&&!G.gameOver)cpuTakeTurn(p);},ms);return;}
  if(MP.role!=='host'||MP.phase!=='playing')return;
  if(MP.cpuThink?.p===p)return;
  if(MP.cpuThink){clearTimeout(MP.cpuThink.timer);MP.cpuThink=null;}
  const ticket={p,race,timer:null};
  MP.cpuThink=ticket;
  G.busy=true;renderAll();setStatus(p.name+' is thinking…');
  ticket.timer=later(()=>{
    if(MP.cpuThink!==ticket)return;
    MP.cpuThink=null;
    if(G!==race||MP.role!=='host'||MP.phase!=='playing'||G.gameOver||G.players[G.turn]!==p||p.isHuman)return;
    MP.cpuExecuting=p;
    try{cpuTakeTurn(p);}finally{MP.cpuExecuting=null;}
  },ms);
}
function updatePlayerSeat(i){
  if(MP.phase!=='playing'||!G)return;
  const s=MP.seats[i],p=G.players[i];
  if(!s||!p)return;
  p.name=s.name;p.isHuman=!s.cpu;
  if(G.isTeams){
    G.boards.forEach((b,j)=>{b.name='Team '+(j===0?'A':'B')+' · '+G.players[j].name+' & '+G.players[j+2].name;});
  }else p.board.name=p.name;
}
function replaceWithCpu(i,retainToken=true){
  if(MP.role!=='host'||i<1||!MP.seats[i]||MP.seats[i].cpu)return;
  const old=MP.seats[i];
  MP.seats[i]=cpuSeat(i,old.car,retainToken?old.token:null,retainToken?old.name:null);
  updatePlayerSeat(i);
  if(MP.phase==='playing'&&G){
    log(old.name+' left — '+MP.seats[i].name+' takes over.');
    const p=G.players[i];
    if(!G.gameOver&&G.turn===i&&!G.busy&&p.hand.length)scheduleCpuTurn(p,relaxedPace?1750:1100);
    renderAll();localTurnStatus();
  }
  broadcastRoster();advertise();publishNow();
}
function chooseCarForSeat(i,wanted){
  if(MP.phase!=='waiting')return;
  const occupied=MP.seats.findIndex((s,j)=>j!==i&&s.car===wanted);
  if(occupied===-1)MP.seats[i].car=wanted;
  else if(MP.seats[occupied].cpu){const old=MP.seats[i].car;MP.seats[i].car=wanted;MP.seats[occupied].car=old;}
}
function sessionTick(){
  if(!MP.role)return;
  if(MP.role==='host'){
    // The library peer-leave callback is primary. App heartbeats recover from stalled tabs.
    const now=Date.now();
    for(let i=1;i<MP.seats.length;i++){
      const s=MP.seats[i];
      if(!s.connected)continue;
      if(now-s.lastSeen>32000){
        if(s.peer)peerSend({type:'seatLost'},s.peer);
        replaceWithCpu(i,true);
      }else peerSend({type:'heartbeat',match:MP.match,rev:MP.rev},s.peer);
    }
    advertise();
  }else{
    if(MP.hostPeer&&(!MP.connected||MP.phase==='joining'))hello();
    if(MP.connected&&MP.hostPeer)peerSend({type:'alive'},MP.hostPeer);
    if(MP.connected&&Date.now()-MP.lastHostSeen>25000){
      MP.connected=false;MP.paused=true;MP.pending=null;aiming=null;if(G)renderAll();updateBadge();showRoom();
      text('mpRoomStatus','Host stopped responding. Waiting for connection…');
    }
    if(MP.pending&&Date.now()-MP.pending.time>7000&&MP.connected){
      MP.pending=null;peerSend({type:'resync'},MP.hostPeer);if(G)renderAll();setStatus('Move not acknowledged; requesting current race state.');
    }
  }
  if(MP.role==='host')queueResizeCheck();
  if(MP.role==='guest'&&roomLayoutPending()&&MP.hostPeer)peerSend({type:'resync'},MP.hostPeer);
  if(!$('roomModal').classList.contains('hidden'))drawRoom();
}
function broadcastRoster(){
  if(MP.role!=='host')return;
  MP.paused=false;
  const msg={type:'roster',layoutRev:MP.layoutRev,name:MP.roomInfo.name,mode:MP.roomInfo.mode,public:MP.roomInfo.public,allowCpu:!!MP.roomInfo.allowCpu,recycle:!!MP.roomInfo.recycle,fairDeal:MP.roomInfo.fairDeal!==false,seats:rosterView(),phase:MP.phase,paused:false};
  MP.seats.forEach((s,i)=>{if(i&&s.connected&&s.peer)peerSend({...msg,seat:i},s.peer);});
  drawRoom();updateBadge();
}
function reject(peer,reason){peerSend({type:'rejected',reason},peer);}
function admit(m,ctx){
  if(!validHex(m.token)||typeof m.name!=='string'||!Number.isInteger(m.car)||m.car<0||m.car>5)return;
  let i=MP.seats.findIndex((s,n)=>n>0&&s.token===m.token);
  const reclaim=i>=1;
  if(reclaim&&MP.seats[i].connected&&MP.seats[i].peer!==ctx.peerId){
    peerSend({type:'retry',reason:'Waiting for previous browser connection to close…'},ctx.peerId);return;
  }
  if(!reclaim){
    if(MP.seats.some(s=>s.peer===ctx.peerId)){reject(ctx.peerId,'Already seated.');return;}
    i=MP.seats.findIndex((s,n)=>n>0&&s.cpu);
    if(i<1){reject(ctx.peerId,'Room is full. No CPU seat is available.');return;}
  }
  const previous=MP.seats[i],wasCpu=previous.cpu;
  if(wasCpu&&MP.phase==='waiting'&&!reclaim)chooseCarForSeat(i,m.car);
  const s={name:reclaim?(previous.resumeName||(!wasCpu?previous.name:null)||cleanText(m.name,18)||'Racer'):(cleanText(m.name,18)||'Racer'),car:previous.car,cpu:false,connected:true,user:ctx.userId,peer:ctx.peerId,token:m.token,lastSeen:Date.now(),resumeName:null,resizeCapable:m.resize===1};
  MP.seats[i]=s;
  if(wasCpu&&MP.phase==='playing'&&G){
    updatePlayerSeat(i);
    const p=G.players[i];
    // Stop a scheduled (not yet committed) CPU move when the human takes its turn.
    if(MP.cpuThink?.p===p&&G.turn===i){
      clearTimeout(MP.cpuThink.timer);MP.cpuThink=null;G.busy=false;
    }
    log(s.name+' took over seat '+(i+1)+' from the CPU.');
    renderAll();localTurnStatus();
  }
  peerSend({type:'accepted',layoutRev:MP.layoutRev,token:s.token,seat:i,name:MP.roomInfo.name,mode:MP.roomInfo.mode,public:MP.roomInfo.public,allowCpu:!!MP.roomInfo.allowCpu,recycle:!!MP.roomInfo.recycle,fairDeal:MP.roomInfo.fairDeal!==false,phase:MP.phase,seats:rosterView()},ctx.peerId);
  broadcastRoster();advertise();
  if(MP.phase==='playing'&&G){publishNow();sendSnapshot(i);}
}
function onRoomMessage(m,ctx){
  if(!m||typeof m!=='object'||m.v!==MP_VERSION||!validID(ctx.userId))return;
  if(MP.role==='host'){
    if(m.type==='hello'){admit(m,ctx);return;}
    const i=MP.seats.findIndex((s,n)=>n>0&&s.connected&&s.peer===ctx.peerId&&s.user===ctx.userId);
    if(i<1)return;
    MP.seats[i].lastSeen=Date.now();
    if(m.type==='leave'){replaceWithCpu(i,false);return;}
    if(m.type==='alive')return;
    if(m.type==='resync'){if(G&&MP.phase==='playing')sendSnapshot(i);return;}
    if(m.type==='move'){handleMove(i,m,ctx.peerId);return;}
  }else if(MP.role==='guest'&&ctx.userId===MP.roomInfo.host){
    if(MP.hostPeer&&ctx.peerId!==MP.hostPeer)return;
    MP.hostPeer=ctx.peerId;MP.lastHostSeen=Date.now();
    if(m.type==='retry'){text('mpRoomStatus','Waiting for previous browser connection to close…');return;}
    if(m.type==='seatLost'){MP.connected=false;MP.paused=true;MP.pending=null;aiming=null;if(G)renderAll();updateBadge();showRoom();hello();return;}
    if(m.type==='rejected'||m.type==='closed'){
      const reason=cleanText(m.reason,130)||'The host declined the connection.';
      leaveOnline(false).then(()=>{setVisible('setupModal',false);setVisible('onlineModal',true);text('mpLobbyStatus',reason);});return;
    }
    if(m.type==='accepted'){
      if(m.token!==MP.token||!validMode(m.mode)||!Number.isInteger(m.seat)||m.seat<1||m.seat>=capacity(m.mode))return;
      const list=normalizeRoster(m.seats,capacity(m.mode));if(!list||!list[m.seat])return;
      const epoch=layoutVersion(m);if(epoch<MP.layoutRev||epoch<MP.layoutTargetRev)return;
      // Rejoining after compaction: wait for the host's individualized snapshot.
      if(G&&(MP.guestSeat!==m.seat||MP.roomInfo.mode!==m.mode||m.phase!=='playing')){
        const oldMatch=MP.match;if(m.phase!=='playing'&&oldMatch)MP.retiredMatches.add(oldMatch);
        clearTable();MP.match=null;MP.rev=0;MP.pending=null;
      }
      installGuestLayout(m,list,epoch);MP.connected=true;MP.paused=false;MP.phase=m.phase==='playing'?'playing':'waiting';
      writeResume(MP.roomInfo.id,MP.token);if(MP.roomInfo.provider!=='direct')try{history.replaceState(null,'','#mp='+inviteCode(MP.roomInfo));}catch{}updateBadge();drawRoom();
      if(MP.phase==='playing')peerSend({type:'resync'},ctx.peerId);
      return;
    }
    if(MP.guestSeat===null)return;
    if(m.type==='roster'){
      const epoch=layoutVersion(m);if(!validMode(m.mode)||epoch<MP.layoutRev||epoch<MP.layoutTargetRev)return;
      const list=normalizeRoster(m.seats,capacity(m.mode));if(!list||!intRange(m.seat,1,list.length-1)||!list[m.seat].connected)return;
      if(epoch===MP.layoutRev&&(m.mode!==MP.roomInfo.mode||m.seat!==MP.guestSeat))return;
      if(epoch>MP.layoutRev&&m.phase==='playing'){
        // The resize snapshot is the commit point, not this roster notification.
        MP.layoutTargetRev=epoch;MP.pending=null;aiming=null;if(G){renderAll();localTurnStatus();}
        drawRoom();peerSend({type:'resync'},ctx.peerId);return;
      }
      if(epoch>MP.layoutRev&&m.phase==='waiting'&&G){
        if(MP.match)MP.retiredMatches.add(MP.match);clearTable();MP.match=null;MP.rev=0;MP.pending=null;showRoom();
      }
      installGuestLayout(m,list,epoch);MP.paused=!!m.paused;MP.connected=true;
      if(m.phase==='playing')MP.phase='playing';else if(epoch>0&&m.phase==='waiting')MP.phase='waiting';
      updateBadge();drawRoom();if(G){renderAll();localTurnStatus();}return;
    }
    if(m.type==='reset'){if(layoutVersion(m)<MP.layoutRev)return;if(MP.match)MP.retiredMatches.add(MP.match);clearTable();localSeat=MP.guestSeat;MP.phase='waiting';MP.match=null;MP.rev=0;MP.paused=false;MP.pending=null;showRoom();return;}
    if(m.type==='snapshot'){applySnapshot(m);return;}
    if(m.type==='heartbeat'){
      if(!MP.connected)hello();else if(m.match&&(MP.match!==m.match||MP.rev<m.rev))peerSend({type:'resync'},ctx.peerId);
      return;
    }
    if(m.type==='moveDenied'){if(MP.pending&&m.move===MP.pending.id){MP.pending=null;if(G)renderAll();setStatus('Move not accepted: '+cleanText(m.reason,90));}peerSend({type:'resync'},ctx.peerId);}
  }
}
function startOnlineRace(){
  if(MP.role!=='host'||!MP.roomInfo||MP.seats.length!==capacity(MP.roomInfo.mode)||(!MP.roomInfo.allowCpu&&humanCount()!==capacity(MP.roomInfo.mode))||MP.phase==='playing'&&!G?.gameOver)return;
  MP.phase='playing';MP.cpuThink=null;MP.cpuExecuting=null;MP.match=randomHex();MP.rev=0;MP.lastSig='';MP.logs=[];MP.paused=false;MP.pending=null;localSeat=0;
  $('modeSelect').value=MP.roomInfo.mode;
  setVisible('roomModal',false);setVisible('setupModal',false);setVisible('onlineModal',false);
  broadcastRoster();initGame();queuePublish();advertise();
}
function boardProjection(b){
  return {name:b.name,char:CHARACTERS.indexOf(b.char),team:b.teamId,km:b.km,count200:b.count200,battle:b.battle?.id??null,speed:b.speed?.id??null,safeties:b.safeties.map(s=>({key:s.key,cf:!!s.coupFourre}))};
}
function stateSignature(){
  return JSON.stringify({match:MP.match,layoutRev:MP.layoutRev,turn:G.turn,busy:G.busy,over:G.gameOver,paused:MP.paused,
    recycle:G.recycle,fairDeal:G.fairDeal,roomFairDeal:MP.roomInfo.fairDeal,reshuffles:G.reshuffles,deck:G.deck.length,discard:G.discard.map(c=>c.id),boards:G.boards.map(boardProjection),
    players:G.players.map(p=>({id:p.id,name:p.name,human:p.isHuman,hand:p.hand.map(c=>c.id)})),logs:MP.logs});
}
function sendSnapshot(i){
  if(!G||MP.role!=='host'||MP.phase!=='playing')return;
  const s=MP.seats[i];if(!s?.peer||!s.connected)return;
  return peerSend({type:'snapshot',layoutRev:MP.layoutRev,seats:rosterView(),name:MP.roomInfo.name,public:MP.roomInfo.public,allowCpu:!!MP.roomInfo.allowCpu,match:MP.match,rev:MP.rev,mode:MP.roomInfo.mode,turn:G.turn,busy:!!G.busy,over:!!G.gameOver,paused:MP.paused,recycle:!!G.recycle,fairDeal:G.fairDeal!==false,roomFairDeal:MP.roomInfo.fairDeal!==false,reshuffles:G.reshuffles,deck:G.deck.length,discard:G.discard.length,top:G.discard.at(-1)?.id??null,
    boards:G.boards.map(boardProjection),players:G.players.map(p=>({id:p.id,name:p.name,board:G.boards.indexOf(p.board),count:p.hand.length,human:!!p.isHuman})),
    hand:G.players[i].hand.map(c=>c.id),seat:i,logs:MP.logs.slice(0,45)},s.peer);
}
function publishNow(){
  if(!G||MP.role!=='host'||MP.phase!=='playing')return;
  const sig=stateSignature();if(sig===MP.lastSig)return;MP.lastSig=sig;MP.rev++;
  for(let i=1;i<MP.seats.length;i++)sendSnapshot(i);
  if(G.gameOver)advertise();
}
function queuePublish(){
  if(MP.role!=='host'||MP.phase!=='playing'||!G||MP.publishQueued)return;
  MP.publishQueued=true;
  queueMicrotask(()=>{MP.publishQueued=false;publishNow();});
}
function intRange(v,min,max){return Number.isInteger(v)&&v>=min&&v<=max;}
function decodeCard(id){return cardCatalog.get(id)||null;}
function hydrate(m,mode=MP.roomInfo.mode,seat=MP.guestSeat){
  if(!validMode(m.mode)||m.mode!==mode||!validHex(m.match)||!intRange(m.rev,0,Number.MAX_SAFE_INTEGER)||!intRange(m.turn,0,capacity(m.mode)-1)||typeof m.busy!=='boolean'||typeof m.over!=='boolean'||typeof m.paused!=='boolean')return null;
  const n=capacity(m.mode),bcount=m.mode==='4t'?2:n;
  if(!intRange(m.seat,1,n-1)||m.seat!==seat||!intRange(m.deck,0,cardCatalog.size)||!intRange(m.discard,0,cardCatalog.size)||!Array.isArray(m.boards)||m.boards.length!==bcount||!Array.isArray(m.players)||m.players.length!==n||!Array.isArray(m.hand)||m.hand.length>9||new Set(m.hand).size!==m.hand.length)return null;
  const boards=[];
  for(let i=0;i<bcount;i++){
    const b=m.boards[i];if(!b||b.team!==i||!intRange(b.char,0,5)||!intRange(b.km,0,1000)||b.km%25||!intRange(b.count200,0,2)||!Array.isArray(b.safeties)||b.safeties.length>4)return null;
    const battle=decodeCard(b.battle),speed=decodeCard(b.speed);
    if(b.battle!==null&&!battle||b.speed!==null&&!speed)return null;
    const safeties=[];for(const s of b.safeties){const c=safetyCatalog.get(s?.key);if(!c)return null;safeties.push({key:c.key,title:c.title,coupFourre:!!s.cf});}
    boards.push({name:cleanText(b.name,70)||'Racer',char:CHARACTERS[b.char],teamId:i,km:b.km,count200:b.count200,battle,speed,safeties});
  }
  const hand=m.hand.map(decodeCard);if(hand.some(c=>!c))return null;
  const players=[];
  for(let i=0;i<n;i++){
    const p=m.players[i];if(!p||p.id!==i||p.board!==(m.mode==='4t'?i%2:i)||!intRange(p.count,0,9)||typeof p.human!=='boolean'||(i===m.seat&&p.count!==hand.length))return null;
    players.push({id:i,name:cleanText(p.name,18)||'Racer',isHuman:p.human,board:boards[p.board],hand:i===m.seat?hand:[],handCount:p.count});
  }
  const top=decodeCard(m.top);if((m.discard>0&&!top)||(m.discard===0&&m.top!==null))return null;
  return {isTeams:m.mode==='4t',recycle:m.recycle===true,fairDeal:m.fairDeal!==false,reshuffles:intRange(m.reshuffles,0,Number.MAX_SAFE_INTEGER)?m.reshuffles:0,deck:Array(m.deck).fill(null),discard:m.discard?Array(m.discard-1).fill(null).concat(top):[],boards,players,turn:m.turn,busy:m.busy,gameOver:m.over,discardMode:false};
}
function applySnapshot(m){
  const epoch=layoutVersion(m);
  if(MP.guestSeat===null||epoch<MP.layoutRev||epoch<MP.layoutTargetRev||MP.retiredMatches.has(m.match)||m.match===MP.match&&m.rev<MP.rev)return;
  const changed=epoch>MP.layoutRev;
  let list=null;
  if(changed){
    if(!validMode(m.mode))return;
    list=normalizeRoster(m.seats,capacity(m.mode));if(!list||!intRange(m.seat,1,list.length-1)||!list[m.seat].connected)return;
  }
  const next=changed?hydrate(m,m.mode,m.seat):hydrate(m);if(!next)return;
  const fresh=MP.match!==m.match;
  if(changed){installGuestLayout(m,list,epoch);MP.pending=null;aiming=null;}
  if(fresh){if(MP.match)MP.retiredMatches.add(MP.match);resetVisuals();MP.pending=null;}
  else if(MP.pending&&m.rev>MP.pending.rev)MP.pending=null;
  if(!fresh&&!changed&&G&&G.turn===next.turn&&!next.busy&&!next.gameOver)next.discardMode=!!G.discardMode;
  MP.match=m.match;MP.rev=m.rev;MP.phase='playing';MP.connected=true;MP.paused=m.paused;G=next;localSeat=m.seat;
  MP.roomInfo.fairDeal=typeof m.roomFairDeal==='boolean'?m.roomFairDeal:next.fairDeal;
  if(!G.busy&&!G.gameOver&&G.turn===localSeat&&!localPlayer().hand.some(c=>canPlayCard(localPlayer(),c)))G.discardMode=true;
  const box=$('logBox');box.replaceChildren();
  if(Array.isArray(m.logs))m.logs.slice(0,45).forEach(x=>{if(typeof x==='string'){const d=document.createElement('div');d.textContent=x.slice(0,240);box.append(d);}});
  if(fresh){setVisible('roomModal',false);setVisible('setupModal',false);setVisible('onlineModal',false);if(localSeat===G.turn)SFX.draw();}
  if(changed&&!fresh)renderLayoutChange();else renderAll();localTurnStatus();updateBadge();drawRoom();
}
function localTurnStatus(){
  if(!G||!MP.role)return;
  if(G.gameOver){setStatus('Race finished. Open Room for a rematch.');return;}
  if(!MP.connected||MP.paused){setStatus('Race paused — waiting for connection.');return;}
  if(roomLayoutPending()){setStatus('Synchronizing new player count…');return;}
  if(MP.pending){setStatus('Sending move…');return;}
  if(G.busy){setStatus(!G.players[G.turn].isHuman?G.players[G.turn].name+' is thinking…':'Resolving move…');return;}
  if(G.turn!==localSeat){setStatus(G.players[G.turn].name+'’s turn…');return;}
  setStatus(G.discardMode?'Discard Mode ON — select a card to discard.':'Your turn — choose a card to play.');
}
function handleMove(i,m,peer){
  const deny=reason=>{peerSend({type:'moveDenied',move:typeof m.move==='string'?m.move.slice(0,32):'',reason},peer);sendSnapshot(i);};
  if(!G||MP.phase!=='playing'||m.match!==MP.match||m.rev!==MP.rev||MP.paused||G.gameOver||G.busy||G.turn!==i)return deny('The turn or race state changed.');
  if(!validHex(m.move)||!intRange(m.card,1,cardCatalog.size)||!['play','discard'].includes(m.kind))return deny('Invalid move.');
  const p=G.players[i],idx=p.hand.findIndex(c=>c.id===m.card);
  if(idx<0)return deny('Card not in your hand.');
  const card=p.hand[idx];
  if(m.kind==='discard'){hostOriginalDiscard(p,idx);return;}
  let target=null;
  if(card.type==='attack'){if(!intRange(m.target,0,G.boards.length-1))return deny('Invalid target.');target=G.boards[m.target];}
  else if(m.target!==null)return deny('Unexpected target.');
  if(!canPlayCard(p,card,target))return deny('Card cannot be played now.');
  hostOriginalPlay(p,idx,target);
}
function guestMove(kind,player,idx,target=null){
  if(!canLocalAct()||player.id!==localSeat||!MP.hostPeer)return;
  const card=player.hand[idx];if(!card)return;
  const id=randomHex();MP.pending={id,time:Date.now(),rev:MP.rev};
  const m={type:'move',match:MP.match,rev:MP.rev,move:id,kind,card:card.id,target:target?G.boards.indexOf(target):null};
  peerSend(m,MP.hostPeer);renderAll();localTurnStatus();
}
executePlay=function(player,idx,target=null){
  if(MP.role==='guest'){guestMove('play',player,idx,target);return;}
  if(MP.role==='host'&&(!(MP.cpuExecuting===player&&!player.isHuman&&G.turn===player.id)&&(!canLocalAct()||player.id!==localSeat)||!player.hand[idx]||!canPlayCard(player,player.hand[idx],target)))return;
  hostOriginalPlay(player,idx,target);
};
executeDiscard=function(player,idx){
  if(MP.role==='guest'){guestMove('discard',player,idx);return;}
  if(MP.role==='host'&&!(MP.cpuExecuting===player&&!player.isHuman&&G.turn===player.id)&&(!canLocalAct()||player.id!==localSeat))return;
  hostOriginalDiscard(player,idx);
};
const mpBaseRender=renderAll;
function syncTurnCue(){
  const active=!!G&&canLocalAct();
  document.body.classList.toggle('your-turn',active);
  const cue=$('turnCue');
  const discarding=active&&!!G.discardMode;
  document.body.classList.toggle('discard-active',discarding);
  if(cue){cue.hidden=!active;cue.textContent=discarding?'⚠ DISCARD MODE':'▶ YOUR TURN';}
  const discardBtn=$('discardModeBtn');
  if(discardBtn){discardBtn.setAttribute('aria-pressed',String(discarding));
    if(discarding)discardBtn.textContent='✕ Exit Discard Mode';}
  const board=active?G.boards.indexOf(localPlayer().board):-1;
  document.querySelectorAll('.player-zone').forEach((z,i)=>z.classList.toggle('your-turn-board',i===board));
}
renderAll=function(){mpBaseRender();syncTurnCue();queuePublish();queueResizeCheck();};
async function leaveOnline(graceful=true){
  if(!MP.role){await closeLobby();return;}
  if(graceful){
    const deliveries=MP.role==='host'?[retract(),...MP.seats.slice(1).filter(s=>s.connected&&s.peer).map(s=>peerSend({type:'closed',reason:'Host left the room.'},s.peer))]:[peerSend({type:'leave'},MP.hostPeer)];
    await Promise.race([Promise.allSettled(deliveries),new Promise(r=>setTimeout(r,900))]);
    if(MP.role==='guest')writeResume(MP.roomInfo.id,'');
  }
  if(location.hash.startsWith('#mp='))try{history.replaceState(null,'',location.href.split('#')[0]);}catch{}
  MP.sessionGeneration++;clearInterval(MP.sessionTimer);MP.sessionTimer=0;
  const room=MP.room;if(MP.roomInfo?.provider==='direct'){for(const id of ['directOfferIn','directOfferOut','directAnswerIn','directAnswerOut'])$(id).value='';}
  MP.resizeQueued=null;MP.resizeChoice=null;MP.layoutRev=0;MP.layoutTargetRev=0;MP.role=null;MP.phase='idle';MP.room=null;MP.action=null;MP.roomInfo=null;MP.connected=false;MP.paused=false;MP.pending=null;MP.match=null;MP.seats=[];MP.guestSeat=null;
  clearTable();updateBadge();showSetup();
  if(room)await room.leave().catch(()=>{});
  await closeLobby();
}
$('mpName').value=cleanText(readSetting('mb-nickname'),18);
const fairDealPref=readSetting('mb-fair-deal')!=='false';
$('fairDealSelect').checked=$('mpFairDeal').checked=fairDealPref;
function setFairDealPreference(value){
  $('fairDealSelect').checked=$('mpFairDeal').checked=!!value;
  writeSetting('mb-fair-deal',String(!!value));
}
$('fairDealSelect').onchange=()=>setFairDealPreference($('fairDealSelect').checked);
$('mpFairDeal').onchange=()=>setFairDealPreference($('mpFairDeal').checked);
const recyclePref=readSetting('mb-recycle-deck')!=='false';
$('recycleSelect').checked=$('mpRecycle').checked=recyclePref;
function setRecyclePreference(value){
  $('recycleSelect').checked=$('mpRecycle').checked=!!value;
  writeSetting('mb-recycle-deck',String(!!value));
}
$('recycleSelect').onchange=()=>setRecyclePreference($('recycleSelect').checked);
$('mpRecycle').onchange=()=>setRecyclePreference($('mpRecycle').checked);
$('onlineBtn').onclick=showOnline;
$('mpClose').onclick=async()=>{await closeLobby();showSetup();};
$('mpProvider').onchange=()=>{if(!MP.role)openLobby($('mpProvider').value);};
$('mpRefresh').onclick=()=>{if(MP.lobby){send(MP.lobbyAction,{type:'query'});drawLobby();lobbySummary();}else openLobby($('mpProvider').value);};
$('mpCreate').onclick=createOnline;
$('mpJoin').onclick=()=>{const info=parseInvite($('mpInvite').value);if(!info){text('mpLobbyStatus','Invalid invite. Paste the complete link or mb2 code.');return;}joinOnline(info);};
$('mpInvite').addEventListener('keydown',e=>{if(e.key==='Enter')$('mpJoin').click();});
$('mpStart').onclick=startOnlineRace;
$('mpRoomMode').onchange=()=>{if(MP.role==='host'){MP.resizeChoice=$('mpRoomMode').value;MP.resizeNotice='';drawResizeControls();}};
$('mpApplyRoomMode').onclick=()=>requestRoomResize($('mpRoomMode').value);
$('mpCancelRoomResize').onclick=()=>{MP.resizeQueued=null;MP.resizeChoice=null;MP.resizeNotice='Pending change cancelled.';drawRoom();};
$('mpRoomFairDeal').onchange=()=>{
  if(MP.role!=='host'||MP.phase==='playing'&&!G?.gameOver)return;
  MP.roomInfo.fairDeal=$('mpRoomFairDeal').checked;
  setFairDealPreference(MP.roomInfo.fairDeal);broadcastRoster();advertise();
};
$('mpRoomRecycle').onchange=()=>{
  if(MP.role!=='host'||MP.phase==='playing'&&!G?.gameOver)return;
  MP.roomInfo.recycle=$('mpRoomRecycle').checked;
  setRecyclePreference(MP.roomInfo.recycle);broadcastRoster();advertise();
};
$('mpRoomAllowCpu').onchange=()=>{if(MP.role==='host'){MP.roomInfo.allowCpu=$('mpRoomAllowCpu').checked;broadcastRoster();}};
$('mpNetBtn').onclick=showRoom;
$('mpRoomClose').onclick=()=>{if(G&&MP.phase==='playing')setVisible('roomModal',false);};
$('mpReturn').onclick=()=>setVisible('roomModal',false);
$('mpReset').onclick=()=>{if(MP.role!=='host'||!confirm('End this race and reopen the room?'))return;MP.resizeQueued=null;MP.resizeChoice=null;MP.phase='waiting';MP.match=null;MP.rev=0;MP.lastSig='';MP.pending=null;MP.paused=false;for(const s of MP.seats.slice(1))if(s.connected&&s.peer)peerSend({type:'reset',layoutRev:MP.layoutRev},s.peer);clearTable();broadcastRoster();advertise();showRoom();};
$('mpLeave').onclick=()=>{if(MP.phase==='playing'&&!G?.gameOver&&!confirm(MP.role==='host'?'Leave and end this hosted race?':'Leave this race? A CPU will take over your seat.'))return;leaveOnline();};
$('mpCopy').onclick=async()=>{try{await navigator.clipboard.writeText($('mpInviteOut').value);text('mpCopy','Copied!');setTimeout(()=>text('mpCopy','Copy'),1400);}catch{$('mpInviteOut').focus();$('mpInviteOut').select();text('mpCopy','Select + copy');}};
window.addEventListener('online',()=>{if(MP.role==='guest')hello();});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&MP.role==='guest'&&MP.hostPeer){hello();peerSend({type:'resync'},MP.hostPeer);}});
if(location.hash.startsWith('#mp=')){
  const invite=parseInvite(location.hash);
  if(invite){$('mpInvite').value=inviteCode(invite);$('mpProvider').value=invite.provider;setVisible('setupModal',false);setVisible('onlineModal',true);drawLobby();text('mpLobbyStatus','Invitation ready. Enter a nickname and press Join.');}
}

initNetworkSettings();
initDirectControls();
