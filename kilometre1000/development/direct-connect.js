/* Manual, non-trickle WebRTC signaling. A direct room implements the subset
 * of Trystero's room API consumed by multiplayer.js. Game authority, player
 * seats, validation and private snapshots remain shared with automatic mode. */
const DIRECT_PREFIX='mbd1.';
const DIRECT_MAX_CODE=100000;
const DIRECT_MAX_MESSAGE=65536;
function directUserID(){return randomHex(11);}
function packDirect(data){
  const bytes=new TextEncoder().encode(JSON.stringify(data));
  let binary='';for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));
  return DIRECT_PREFIX+btoa(binary);
}
function unpackDirect(code,type){
  const raw=String(code??'').replace(/\s/g,'');
  if(!raw.startsWith(DIRECT_PREFIX)||raw.length>DIRECT_MAX_CODE)throw new Error('Invalid or oversized direct connection code.');
  let v;try{v=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(raw.slice(DIRECT_PREFIX.length)),x=>x.charCodeAt(0))));}catch{throw new Error('Cannot decode the connection code. Copy the entire string.');}
  if(!v||v.v!==1||v.kind!==type||!validHex(v.room)||!validHex(v.offer)||!validID(v.host)||!v.sdp||typeof v.sdp.sdp!=='string'||v.sdp.sdp.length>65000||v.sdp.type!==type||!v.sdp.sdp.startsWith('v=0'))throw new Error('Invalid '+type+' code.');
  if(type==='answer'&&!validID(v.guest))throw new Error('Invalid guest identity.');
  if(type==='offer'&&(!validMode(v.mode)||typeof v.lanOnly!=='boolean'))throw new Error('Invalid room information.');
  return v;
}
function waitDirectICE(pc,ms=22000){
  if(pc.iceGatheringState==='complete')return Promise.resolve(true);
  return new Promise(resolve=>{
    let timer;
    function finish(complete){clearTimeout(timer);pc.removeEventListener('icegatheringstatechange',check);pc.removeEventListener('connectionstatechange',check);resolve(complete);}
    function check(){if(pc.iceGatheringState==='complete')finish(true);else if(pc.connectionState==='closed'||pc.connectionState==='failed')finish(false);}
    pc.addEventListener('icegatheringstatechange',check);pc.addEventListener('connectionstatechange',check);
    timer=setTimeout(()=>finish(false),ms);
    check();
  });
}
function directDescription(pc){
  const d=pc.localDescription;if(!d||!d.sdp)throw new Error('Browser did not produce a connection description.');
  if(!/^a=candidate:/m.test(d.sdp))throw new Error('No usable ICE candidates gathered. Try configured STUN, another browser, or another network.');
  return {type:d.type,sdp:d.sdp};
}
function directError(e){return String(e?.message||e).slice(0,220);}
function checkDirectSupport(){
  if(!window.RTCPeerConnection||!window.crypto?.getRandomValues)throw new Error('WebRTC unavailable. Open the game on HTTPS or http://localhost:8000/.');
}
class ManualRoom{
  constructor(info,isHost,lanOnly){
    this.info=info;this.isHost=isHost;this.lanOnly=lanOnly;
    this.config=iceConfig(lanOnly);this.entries=new Map();this.pending=null;
    this.joinListeners=[];this.leaveListeners=[];this.errorListeners=[];
    this.actionListener=null;this.closed=false;this.ready=Promise.resolve();
    this.answerCode='';this.offerCode='';this.status=isHost?'Generate an offer for one guest.':'Waiting to generate an answer.';
  }
  makeAction(){
    return {
      onMessage:fn=>{this.actionListener=fn;},
      send:async(msg,opts={})=>{
        if(this.closed)throw new Error('Direct room closed.');
        const wire=JSON.stringify(msg);
        if(new TextEncoder().encode(wire).length>DIRECT_MAX_MESSAGE)throw new Error('Game message too large.');
        const targets=opts.target?(Array.isArray(opts.target)?opts.target:[opts.target]):[...this.entries.keys()];
        for(const id of targets){
          const e=this.entries.get(id);
          if(e?.dc?.readyState==='open'&&e.open){
            if(e.dc.bufferedAmount>262144){this.drop(e,'Connection stalled.');continue;}
            e.dc.send(wire);
          }
        }
      }
    };
  }
  ctx(e){return {peerId:e.id,userId:e.user};}
  getPeers(){return Object.fromEntries([...this.entries].filter(([,e])=>e.open).map(([id,e])=>[id,e.pc]));}
  onPeerJoin(fn,opts={}){this.joinListeners.push(fn);if(opts.replay)for(const e of this.entries.values())if(e.open)fn(this.ctx(e));}
  onPeerLeave(fn){this.leaveListeners.push(fn);}
  onError(fn){this.errorListeners.push(fn);}
  update(status){
    if(status)this.status=status;
    if(typeof MP!=='undefined'&&MP.room===this)updateDirectControls();
  }
  newEntry(id,user){
    if(this.closed)throw new Error('Direct room closed.');
    const pc=new RTCPeerConnection(this.config);
    const e={id,user,pc,dc:null,open:false,timer:0,disconnectTimer:0};
    this.entries.set(id,e);
    pc.addEventListener('connectionstatechange',()=>{
      if(!this.entries.has(e.id))return;
      const state=pc.connectionState;
      if(state==='failed'||state==='closed')this.drop(e,'Direct connection failed. Create a new offer to retry.');
      else if(state==='disconnected'&&!e.disconnectTimer)e.disconnectTimer=setTimeout(()=>{
        if(pc.connectionState==='disconnected')this.drop(e,'Direct peer disconnected. A new handshake is needed.');
      },8000);
      else if(state!=='disconnected'){clearTimeout(e.disconnectTimer);e.disconnectTimer=0;}
    });
    return e;
  }
  bind(e,dc){
    if(this.closed||!this.entries.has(e.id)||dc.label!=='game'||e.dc){try{dc.close();}catch{}return;}
    e.dc=dc;
    const opened=()=>{
      if(this.closed||!this.entries.has(e.id)||e.open||!validID(e.user))return;
      e.open=true;clearTimeout(e.timer);
      if(this.pending===e){this.pending=null;this.offerCode='';}
      this.update(this.isHost?'Direct guest connected. You can generate another offer for an open seat.':'Direct connection open. Waiting for host to admit your seat.');
      for(const fn of this.joinListeners)fn(this.ctx(e));
    };
    dc.addEventListener('open',opened);
    dc.addEventListener('message',ev=>{
      if(this.closed||!e.open||!this.entries.has(e.id)||typeof ev.data!=='string'||ev.data.length>DIRECT_MAX_MESSAGE)return;
      if(new TextEncoder().encode(ev.data).length>DIRECT_MAX_MESSAGE)return;
      try{const m=JSON.parse(ev.data);this.actionListener?.(m,this.ctx(e));}catch{}
    });
    dc.addEventListener('close',()=>this.drop(e,'Direct peer disconnected. A new handshake is needed.'));
    dc.addEventListener('error',()=>this.drop(e,'Direct data channel failed.'));
    if(dc.readyState==='open')opened();
  }
  drop(e,status='Direct connection closed.'){
    if(!e||!this.entries.has(e.id))return;
    this.entries.delete(e.id);
    clearTimeout(e.timer);clearTimeout(e.disconnectTimer);
    if(this.pending===e){this.pending=null;this.offerCode='';}
    const wasOpen=e.open;e.open=false;
    try{e.dc?.close();}catch{}try{e.pc.close();}catch{}
    this.update(status);
    if(wasOpen&&!this.closed)for(const fn of this.leaveListeners)fn(this.ctx(e));
  }
  cancelOffer(){if(this.pending)this.drop(this.pending,'Offer cancelled. Generate a new one when ready.');}
  connectionTimeout(e){
    clearTimeout(e.timer);
    e.timer=setTimeout(()=>{if(!e.open)this.drop(e,'No direct connection yet. Generate a new offer or try configured STUN/TURN.');},90000);
  }
  async generateOffer(){
    if(!this.isHost||this.pending||this.closed)throw new Error('Finish or cancel the pending offer first.');
    const e=this.newEntry(randomHex(),null);this.pending=e;
    try{
      this.update('Gathering local connection addresses…');
      this.bind(e,e.pc.createDataChannel('game',{ordered:true}));
      await e.pc.setLocalDescription(await e.pc.createOffer());
      const complete=await waitDirectICE(e.pc);
      if(this.closed||this.pending!==e)throw new Error('Offer cancelled.');
      this.offerCode=packDirect({v:1,kind:'offer',room:this.info.id,offer:e.id,host:this.info.host,mode:this.info.mode,lanOnly:this.lanOnly,sdp:directDescription(e.pc)});
      this.update((complete?'Offer ready.':'ICE timed out; partial offer ready.')+' Send it to one guest, then paste their answer.');
      return this.offerCode;
    }catch(err){this.drop(e,directError(err));throw err;}
  }
  async acceptAnswer(code){
    if(!this.isHost||!this.pending||!this.offerCode)throw new Error('Generate an offer first.');
    const e=this.pending;
    const a=unpackDirect(code,'answer');
    if(a.room!==this.info.id||a.offer!==e.id||a.host!==this.info.host||a.guest===this.info.host)throw new Error('This answer belongs to a different offer.');
    if([...this.entries.values()].some(x=>x!==e&&x.user===a.guest))throw new Error('This guest is already connected.');
    if(e.pc.signalingState!=='have-local-offer')throw new Error('Answer already submitted. Wait for the connection or cancel the offer.');
    e.user=a.guest;
    try{
      await e.pc.setRemoteDescription(a.sdp);
      if(!e.open){this.connectionTimeout(e);this.update('Answer accepted. Establishing direct connection…');}
    }catch(err){this.drop(e,directError(err));throw err;}
  }
  async generateAnswer(offer){
    if(this.isHost||this.closed||this.entries.size)throw new Error('Already handling a direct offer.');
    const e=this.newEntry(offer.offer,offer.host);
    e.pc.addEventListener('datachannel',evt=>this.bind(e,evt.channel));
    try{
      this.update('Gathering local connection addresses for the answer…');
      await e.pc.setRemoteDescription(offer.sdp);
      await e.pc.setLocalDescription(await e.pc.createAnswer());
      const complete=await waitDirectICE(e.pc);
      if(this.closed||!this.entries.has(e.id))throw new Error('Answer cancelled.');
      this.answerCode=packDirect({v:1,kind:'answer',room:offer.room,offer:offer.offer,host:offer.host,guest:this.info.guest,sdp:directDescription(e.pc)});
      this.update((complete?'Answer ready.':'ICE timed out; partial answer ready.')+' Send it back to the host and keep this tab open.');
      return this.answerCode;
    }catch(err){this.drop(e,directError(err));throw err;}
  }
  async leave(){
    this.closed=true;
    for(const e of [...this.entries.values()])this.drop(e);
    this.pending=null;this.offerCode='';this.answerCode='';
  }
}
let manualBusy=false;
async function startDirectHost(){
  if(MP.role||MP.busyUI)return;
  MP.busyUI=true;
  try{
    checkDirectSupport();
    const info={provider:'direct',id:randomHex(),host:directUserID(),secret:'',public:false,name:cleanText($('mpRoomName').value)||nickname()+'’s direct race',mode:$('mpMode').value,allowCpu:$('mpAllowCpu').checked,recycle:$('mpRecycle').checked,fairDeal:$('mpFairDeal').checked};
    const room=new ManualRoom(info,true,$('directLanOnly').checked);
    await enterRoom(info,true,room);
  }catch(e){text('directLobbyStatus',directError(e));}
  finally{MP.busyUI=false;}
}
async function startDirectGuest(){
  if(MP.role||MP.busyUI)return;
  MP.busyUI=true;
  try{
    checkDirectSupport();
    const offer=unpackDirect($('directOfferIn').value,'offer');
    $('directOfferIn').value='';
    const info={provider:'direct',id:offer.room,host:offer.host,guest:directUserID(),secret:'',public:false,mode:offer.mode,name:'Direct race'};
    const room=new ManualRoom(info,false,$('directLanOnly').checked);
    await enterRoom(info,false,room);
    if(MP.room!==room)return;
    await room.generateAnswer(offer);
  }catch(e){if(MP.room?.info?.provider==='direct')MP.room.update(directError(e));else text('directLobbyStatus',directError(e));}
  finally{MP.busyUI=false;updateDirectControls();}
}
function updateDirectControls(){
  const direct=MP.roomInfo?.provider==='direct',room=direct?MP.room:null;
  setVisible('mpNormalInvite',!direct);
  setVisible('mpDirectPanel',direct);
  if(!direct||!room)return;
  const host=MP.role==='host';
  setVisible('directHostPanel',host);setVisible('directGuestPanel',!host);
  const vacant=MP.seats.filter(s=>s.cpu).length>0;
  $('directGenerate').disabled=manualBusy||!!room.pending||!vacant;
  $('directCancelOffer').disabled=!room.pending;
  $('directApplyAnswer').disabled=manualBusy||!room.pending||!room.offerCode||room.pending.pc.signalingState!=='have-local-offer';
  const offer=$('directOfferOut'),answer=$('directAnswerOut');
  if(offer.value!==room.offerCode)offer.value=room.offerCode;
  if(answer.value!==room.answerCode)answer.value=room.answerCode;
  $('directCopyOffer').disabled=!room.offerCode;$('directCopyAnswer').disabled=!room.answerCode;
  text('directRoomStatus',room.status+' · '+(room.lanOnly?'LAN only / no ICE servers':'Configured ICE servers'));
}
async function copyDirect(id){
  const el=$(id);if(!el.value)return;
  try{await navigator.clipboard.writeText(el.value);text('directRoomStatus','Copied. Share only with the intended player.');}
  catch{el.focus();el.select();text('directRoomStatus','Select and copy the complete code manually.');}
}
function initDirectControls(){
  $('directHost').onclick=startDirectHost;$('directJoin').onclick=startDirectGuest;
  $('directGenerate').onclick=async()=>{
    if(MP.role!=='host'||MP.roomInfo?.provider!=='direct'||manualBusy)return;
    const room=MP.room;manualBusy=true;$('directAnswerIn').value='';updateDirectControls();
    try{await room.generateOffer();}catch(e){room.update(directError(e));}
    finally{manualBusy=false;updateDirectControls();}
  };
  $('directCancelOffer').onclick=()=>{if(MP.roomInfo?.provider==='direct'){MP.room.cancelOffer();$('directAnswerIn').value='';updateDirectControls();}};
  $('directApplyAnswer').onclick=async()=>{
    if(MP.role!=='host'||MP.roomInfo?.provider!=='direct'||manualBusy)return;
    const room=MP.room;manualBusy=true;updateDirectControls();
    try{await room.acceptAnswer($('directAnswerIn').value);$('directAnswerIn').value='';}catch(e){room.update(directError(e));}
    finally{manualBusy=false;updateDirectControls();}
  };
  $('directCopyOffer').onclick=()=>copyDirect('directOfferOut');
  $('directCopyAnswer').onclick=()=>copyDirect('directAnswerOut');
}
