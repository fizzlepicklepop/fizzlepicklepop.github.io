// Test only: BroadcastChannel transport with the same Trystero-facing API.
// Never included in the production HTML.
(()=>{const random=()=>Array.from(crypto.getRandomValues(new Uint8Array(22)),n=>'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'[n%62]).join('');
 const api={createUserIdentity:async()=>({userId:random()}),getRelaySockets:()=>({mock:{readyState:1}}),joinRoom(config,id){
  const peerId=random(),userId=config.identity.userId,bc=new BroadcastChannel(config.appId+':'+id+':'+(config.password||'')),peers={},join=[],leave=[],actions={};let closed=false;
  function post(obj){if(!closed)bc.postMessage({...obj,peerId,userId});}
  function add(m){if(peers[m.peerId])return;peers[m.peerId]={userId:m.userId};join.forEach(f=>f({peerId:m.peerId,userId:m.userId}));}
  function remove(m){if(!peers[m.peerId])return;delete peers[m.peerId];leave.forEach(f=>f({peerId:m.peerId,userId:m.userId}));}
  bc.onmessage=e=>{const m=e.data;if(m.target&&m.target!==peerId)return;if(m.kind==='join'){add(m);post({kind:'reply',target:m.peerId});}else if(m.kind==='reply')add(m);else if(m.kind==='bye')remove(m);else if(m.kind==='message'){add(m);(actions[m.channel]||[]).forEach(f=>f(m.data,{peerId:m.peerId,userId:m.userId}));}};
  const stop=()=>{if(closed)return;post({kind:'bye'});closed=true;bc.close();window.removeEventListener('pagehide',stop);};
  window.addEventListener('pagehide',stop);setTimeout(()=>post({kind:'join'}),10);
  return {ready:Promise.resolve(),getPeers:()=>peers,leave:async()=>stop(),onError:()=>()=>{},onPeerJoin:(f,opts)=>{join.push(f);if(opts?.replay)Object.entries(peers).forEach(([peerId,x])=>f({peerId,...x}));return ()=>{};},onPeerLeave:f=>{leave.push(f);return ()=>{};},makeAction:channel=>({send:async(data,opts)=>post({kind:'message',channel,data,target:opts?.target}),onMessage:f=>{(actions[channel]||(actions[channel]=[])).push(f);return ()=>{};}})};
 }};window.MPProviders={nostr:api,torrent:api};})();
