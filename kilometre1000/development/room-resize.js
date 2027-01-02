/* Host-authoritative capacity changes. Keep the same transport, room ID,
   invitations and connected peer identities. A monotonic layout revision makes
   a resized roster and its private snapshot an atomic guest-side transition. */
function layoutVersion(m){return intRange(m?.layoutRev,0,Number.MAX_SAFE_INTEGER)?m.layoutRev:0;}
function roomLayoutPending(){return MP.layoutTargetRev>MP.layoutRev;}
function resizeRestriction(mode){
  if(MP.role!=='host'||!validMode(mode))return 'Only the host can change the room size.';
  if(mode===MP.roomInfo.mode)return '';
  if(!MP.room||!MP.action)return 'Wait for the room to connect.';
  if(MP.seats.some((s,i)=>i&&s.connected&&!s.resizeCapable))return 'All connected guests need v2.4 or newer.';
  if(capacity(mode)<humanCount())return 'Not enough seats for all connected players.';
  if(MP.phase==='playing'&&G&&!G.gameOver){
    if(G.isTeams||mode==='4t')return 'Team format can only change between races.';
    const extra=capacity(mode)-MP.seats.length;
    if(extra>0&&G.deck.length+(G.recycle?G.discard.length+G.spent.length:0)<extra*6)
      return 'Not enough cards to deal complete starting hands. Resize in the lobby or next race.';
  }
  return '';
}
function drawResizeControls(){
  const host=MP.role==='host',active=host&&MP.phase==='playing'&&G&&!G.gameOver;
  setVisible('mpRoomResizeOption',host);
  if(!host)return;
  const current=MP.roomInfo.mode,select=$('mpRoomMode');
  const chosen=MP.resizeQueued||MP.resizeChoice||current;
  select.value=validMode(chosen)?chosen:current;
  for(const opt of select.options){
    const reason=resizeRestriction(opt.value);
    opt.disabled=!!reason&&opt.value!==current;
    opt.title=reason;
  }
  select.disabled=!!MP.resizeQueued;
  $('mpApplyRoomMode').disabled=!!MP.resizeQueued||select.value===current||!!resizeRestriction(select.value);
  setVisible('mpCancelRoomResize',!!MP.resizeQueued);
  const upgrade=MP.seats.some((s,i)=>i&&s.connected&&!s.resizeCapable);
  const help=MP.resizeNotice||(upgrade?'All connected guests need v2.4 or newer before resizing.':active?(G.isTeams?'Team format stays fixed until the race ends.':'New seats start at 0 km with six cards. Reducing size removes CPUs only; connected players keep their cards and mileage.'):'Change the number of seats or race format. Connected players and the invite stay in this room.');
  text('mpResizeHelp',MP.resizeQueued?'Waiting for the current move to finish… '+help:help);
}
function requestRoomResize(mode){
  if(MP.role!=='host')return false;
  const reason=resizeRestriction(mode);
  if(reason){MP.resizeNotice=reason;MP.resizeChoice=null;drawRoom();return false;}
  if(mode===MP.roomInfo.mode)return false;
  MP.resizeChoice=mode;MP.resizeQueued=mode;MP.resizeNotice='';
  attemptRoomResize();drawRoom();return true;
}
function resetLayoutPawns(){
  aiming=null;setVisible('targetModal',false);
  pawns.forEach(p=>{cancelAnimationFrame(p.raf);p.remove();});pawns=[];
  if(G){prevKm=G.boards.map(b=>b.km);prevPiles=G.boards.map(b=>[b.battle,b.speed]);}
}
function renderLayoutChange(){
  resetLayoutPawns();snapTrackPawns=true;
  try{renderAll();}finally{snapTrackPawns=false;}
}
function cpuCarForNewSeat(){
  const used=new Set(MP.seats.map(s=>s.car));return CHARACTERS.findIndex((_,i)=>!used.has(i));
}
function attemptRoomResize(){
  const mode=MP.resizeQueued;
  if(MP.role!=='host'||!mode)return;
  const reason=resizeRestriction(mode);
  if(reason){MP.resizeQueued=null;MP.resizeChoice=null;MP.resizeNotice=reason;drawRoom();return;}
  const live=MP.phase==='playing'&&G&&!G.gameOver;
  // A CPU or animation can have a pending callback with the old turn index.
  // Only change the layout after a complete move, during a human input turn.
  if(live&&(G.busy||!G.players[G.turn]?.isHuman))return;
  const oldSize=MP.seats.length,newSize=capacity(mode);
  MP.resizeQueued=null;MP.resizeChoice=null;
  if(MP.phase==='playing'&&!live){
    // No active race to preserve. Return to the already-connected lobby.
    MP.phase='waiting';MP.match=null;MP.rev=0;MP.lastSig='';MP.pending=null;MP.logs=[];
    clearTable();
  }
  if(newSize<oldSize){
    const current=live?G.players[G.turn]:null;
    const remove=new Set();
    for(let i=oldSize-1;i>=1&&remove.size<oldSize-newSize;i--)if(MP.seats[i].cpu)remove.add(i);
    if(remove.size!==oldSize-newSize){MP.resizeNotice='Cannot remove connected players.';drawRoom();return;}
    if(live){
      // Return all cards from retired CPU boards to the public discard pool.
      // Classic never recycles discards, and the recycling rule conserves IDs.
      for(const i of remove){
        const p=G.players[i],b=p.board;
        G.discard.push(...p.hand);
        if(b.battle)G.discard.push(b.battle);
        if(b.speed)G.discard.push(b.speed);
        for(const safety of b.safeties){const c=safetyCatalog.get(safety.key);if(c)G.discard.push(c);}
      }
      G.players=G.players.filter((_,i)=>!remove.has(i));
      G.boards=G.players.map(p=>p.board);
      G.players.forEach((p,i)=>{p.id=i;p.board.teamId=i;});
      G.turn=G.players.indexOf(current);
    }
    MP.seats=MP.seats.filter((_,i)=>!remove.has(i));
  }else{
    while(MP.seats.length<newSize){
      const i=MP.seats.length,s=cpuSeat(i,cpuCarForNewSeat());
      MP.seats.push(s);
      if(live){
        const board=createBoard(s.name,s.car,i);
        const p={id:i,isHuman:false,name:s.name,board,hand:[]};
        for(let n=0;n<6;n++)drawRaceCard(p);
        G.boards.push(board);G.players.push(p);
      }
    }
  }
  MP.seats.forEach((s,i)=>{
    if(s.cpu)s.name='CPU '+(i+1);
    if(live){const p=G.players[i];p.name=s.name;p.board.name=s.name;}
  });
  MP.roomInfo.mode=mode;MP.layoutRev++;MP.layoutTargetRev=MP.layoutRev;
  if(MP.room?.info)MP.room.info.mode=mode; // new manual offers carry the current mode
  $('modeSelect').value=mode;
  MP.resizeNotice='Room updated to '+MP_MODES[mode]+'. Invite and connections unchanged.';
  if(live){log('Room changed from '+oldSize+' to '+newSize+' seats. '+(newSize>oldSize?'New CPU seats are available for players.':'Removed CPU seats only.'));renderLayoutChange();localTurnStatus();}
  broadcastRoster();advertise();publishNow();
}
function queueResizeCheck(){
  if(!MP.resizeQueued||MP.resizeChecking)return;
  MP.resizeChecking=true;
  queueMicrotask(()=>{MP.resizeChecking=false;attemptRoomResize();});
}
// Apply a validated guest layout, with no transient old-game/new-seat render.
function installGuestLayout(m,list,epoch){
  MP.guestSeat=m.seat;localSeat=m.seat;MP.seats=list;MP.layoutRev=epoch;MP.layoutTargetRev=epoch;
  MP.roomInfo={...MP.roomInfo,name:cleanText(m.name??MP.roomInfo.name)||'Race',mode:m.mode,public:typeof m.public==='boolean'?m.public:MP.roomInfo.public,allowCpu:typeof m.allowCpu==='boolean'?m.allowCpu:MP.roomInfo.allowCpu,recycle:typeof m.recycle==='boolean'?m.recycle:MP.roomInfo.recycle,fairDeal:typeof m.roomFairDeal==='boolean'?m.roomFairDeal:m.fairDeal!==false};
}
