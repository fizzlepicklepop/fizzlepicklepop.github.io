/* v2.2: optional local-only network preferences. Pinned Trystero 0.27
 * uses relayConfig.urls/redundancy for BOTH signaling strategies. */
const DEFAULT_STUN=[
  'stun:stun.l.google.com:19302','stun:stun1.l.google.com:19302',
  'stun:stun2.l.google.com:19302','stun:stun.cloudflare.com:3478',
  'stun:stun.services.mozilla.com'
];
const NET_PREF_KEY='mb_network_v1';
function validSocketUrl(value){
  if(typeof value!=='string'||value.length>512||!/^wss:\/\//i.test(value)||/\s/.test(value))return false;
  try{const u=new URL(value);return u.protocol==='wss:'&&!!u.hostname&&!u.username&&!u.password&&!u.hash;}catch{return false;}
}
function validIceUrl(value,kind){
  if(typeof value!=='string'||value.length>512||/\s/.test(value))return false;
  const scheme=kind==='turn'?'turns?':'stuns?';
  const host='(?:\\[[0-9a-f:.]+\\]|[a-z0-9._-]+)';
  const suffix=kind==='turn'?'(?:\\?transport=(?:udp|tcp))?':'';
  const match=new RegExp('^'+scheme+':'+host+'(?::([0-9]{1,5}))?'+suffix+'$','i').exec(value);
  return !!match&&(!match[1]||Number(match[1])>=1&&Number(match[1])<=65535);
}
function parseNetworkLines(value,validator){
  const lines=String(value??'').split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
  const urls=[...new Set(lines.filter(validator))].slice(0,16);
  return {urls,ignored:lines.filter(x=>!validator(x)).length+Math.max(0,new Set(lines.filter(validator)).size-16)};
}
function networkDefaults(){return {nostr:[],torrent:[],stun:[],turnUrl:'',turnUser:'',turnPass:''};}
function cleanNetworkPrefs(raw){
  const p=networkDefaults();
  for(const key of ['nostr','torrent','stun']){
    const val=Array.isArray(raw?.[key])?raw[key].filter(x=>typeof x==='string').join('\n'):'';
    p[key]=parseNetworkLines(val,key==='stun'?x=>validIceUrl(x,'stun'):validSocketUrl).urls;
  }
  const url=typeof raw?.turnUrl==='string'?raw.turnUrl.trim():'';
  if(validIceUrl(url,'turn'))p.turnUrl=url;
  if(typeof raw?.turnUser==='string')p.turnUser=raw.turnUser.slice(0,256);
  if(typeof raw?.turnPass==='string')p.turnPass=raw.turnPass.slice(0,512);
  return p;
}
function loadNetworkPrefs(){try{return cleanNetworkPrefs(JSON.parse(localStorage.getItem(NET_PREF_KEY)||'null'));}catch{return networkDefaults();}}
let NET_PREFS=loadNetworkPrefs();
function iceConfig(lanOnly=false){
  if(lanOnly)return {iceServers:[]};
  const iceServers=[...new Set([...DEFAULT_STUN,...NET_PREFS.stun])].map(urls=>({urls}));
  if(NET_PREFS.turnUrl&&NET_PREFS.turnUser&&NET_PREFS.turnPass)
    iceServers.push({urls:NET_PREFS.turnUrl,username:NET_PREFS.turnUser,credential:NET_PREFS.turnPass});
  return {iceServers};
}
function signalingConfig(provider){
  const urls=NET_PREFS[provider]||[];
  // Preserve the library's deterministic default order (and original first
  // five Nostr / three trackers), using more of its bundled fallback pool.
  return urls.length?{urls:[...urls]}:{redundancy:provider==='torrent'?5:7};
}
function fillNetworkInputs(){
  $('netNostr').value=NET_PREFS.nostr.join('\n');
  $('netTorrent').value=NET_PREFS.torrent.join('\n');
  $('netStun').value=NET_PREFS.stun.join('\n');
  $('netTurnUrl').value=NET_PREFS.turnUrl;
  $('netTurnUser').value=NET_PREFS.turnUser;
  $('netTurnPass').value=NET_PREFS.turnPass;
}
async function restartLobbyForNetworkSetting(){
  if(MP.role||!MP.lobby)return;
  const provider=$('mpProvider').value;
  await closeLobby();
  if(!MP.role&&!$('onlineModal').classList.contains('hidden'))await openLobby(provider);
}
async function applyNetworkSettings(reset=false){
  if(MP.role)return;
  const old=JSON.stringify(NET_PREFS);
  let message='Network settings saved.';
  if(reset){
    NET_PREFS=networkDefaults();
    message='Default servers restored; TURN disabled.';
  }else{
    const nostr=parseNetworkLines($('netNostr').value,validSocketUrl);
    const torrent=parseNetworkLines($('netTorrent').value,validSocketUrl);
    const stun=parseNetworkLines($('netStun').value,x=>validIceUrl(x,'stun'));
    const turnUrl=$('netTurnUrl').value.trim(),turnUser=$('netTurnUser').value.trim(),turnPass=$('netTurnPass').value;
    if(turnUrl&&!validIceUrl(turnUrl,'turn')){text('netSettingsStatus','TURN address must be a valid turn: or turns: URL. Nothing changed.');return;}
    if((turnUrl||turnUser||turnPass)&&!(turnUrl&&turnUser&&turnPass)){text('netSettingsStatus','Provide all three TURN fields, or leave all blank. Nothing changed.');return;}
    NET_PREFS=cleanNetworkPrefs({nostr:nostr.urls,torrent:torrent.urls,stun:stun.urls,turnUrl,turnUser,turnPass});
    const ignored=nostr.ignored+torrent.ignored+stun.ignored;
    if(ignored)message+=' '+ignored+' invalid/excess URL'+(ignored===1?' was':'s were')+' ignored.';
  }
  let saved=false;
  try{if(reset)localStorage.removeItem(NET_PREF_KEY);else localStorage.setItem(NET_PREF_KEY,JSON.stringify(NET_PREFS));saved=true;}catch{}
  fillNetworkInputs();
  text('netSettingsStatus',message+(saved?'':' Browser storage blocked: changes apply only to this tab.'));
  if(old!==JSON.stringify(NET_PREFS))await restartLobbyForNetworkSetting();
}
function initNetworkSettings(){
  fillNetworkInputs();
  $('netSave').onclick=()=>applyNetworkSettings(false);
  $('netReset').onclick=()=>applyNetworkSettings(true);
  const nostr=window.MPProviders?.nostr?.defaultRelayUrls||[];
  const torrent=window.MPProviders?.torrent?.defaultRelayUrls||[];
  $('netDefaultNostr').textContent=nostr.length?nostr.join('\n'):'Bundled default Nostr relays';
  $('netDefaultTorrent').textContent=torrent.length?torrent.join('\n'):'Bundled default WebTorrent trackers';
  $('netDefaultStun').textContent=DEFAULT_STUN.join('\n');
  // This entry intentionally does not initiate the automatic lobby. It allows
  // completely local direct setup without contacting public relay servers.
  $('advancedEntry').onclick=()=>{
    ensureAudio();setVisible('setupModal',false);setVisible('onlineModal',true);
    $('advancedNetwork').open=true;
    text('mpLobbyStatus','Network settings opened without connecting. Use Refresh for public rooms.');
    drawLobby();
  };
}
