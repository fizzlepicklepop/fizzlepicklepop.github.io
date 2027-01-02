/* Landscape mobile UI + PWA support; the desktop track is still the original. */
let mobileLayout=null;
let lastPortrait=null;
function updateRotationGate(){
  const portrait=!!mobileLayout&&document.body.classList.contains("landscape-required")&&matchMedia("(orientation: portrait)").matches;
  if(lastPortrait===portrait)return;
  lastPortrait=portrait;
  document.querySelectorAll(".app-shell,.modal-backdrop").forEach(el=>{el.inert=portrait;});
  if(portrait){const inspector=$("perkInspector");if(inspector?.open)inspector.close();$("rotateBtn").focus({preventScroll:true});}
  if(G)renderAll();
}
function isIPadLike(){return /iPad/.test(navigator.userAgent)||(navigator.platform==="MacIntel"&&navigator.maxTouchPoints>1);}
// Reserve the winding board for genuinely spacious, mouse-oriented desktop windows.
function isMobileHardware(){
  return !!(isIPadLike()||navigator.userAgentData?.mobile||/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent)||
    (matchMedia('(pointer: coarse)').matches&&!matchMedia('(any-pointer: fine)').matches));
}
function visibleViewport(){
  const vv=window.visualViewport,unzoomed=vv&&Math.abs(vv.scale-1)<.01;
  return {width:unzoomed?Math.min(vv.width,innerWidth):innerWidth,height:unzoomed?Math.min(vv.height,innerHeight):innerHeight};
}
function wantsMobileLayout(){
  const {width,height}=visibleViewport();
  return isMobileHardware()||navigator.maxTouchPoints>0||matchMedia('(any-pointer: coarse)').matches||width<1440||height<850;
}
let mobileTrackKey='',mobileTrackFrame=0;
function buildStraightTrack(){
  const svg=$('boardSvg'),pane=document.querySelector('.board-pane'),compact=document.body.classList.contains('mobile-compact');
  // Fit the track to the real pane, rather than letterboxing a fixed 1000:88
  // viewBox. Preserve circle shapes and stretch only the road's geometry.
  const h=compact?70:88, ratio=pane?.clientHeight>0?pane.clientWidth/pane.clientHeight:1000/88;
  const w=Math.max(600,Math.round(h*ratio)),left=35,right=w-35,y=compact?30:42;
  const tickSize=Math.max(14,Math.min(28,Math.round(8.5*h/Math.max(1,pane?.clientHeight||h))));
  mobileTrackKey=w+':'+h;
  svg.setAttribute('viewBox','0 0 '+w+' '+h);
  activeTrackPoints=Array.from({length:41},(_,i)=>[left+(right-left)*i/40,y]);
  const ticks=activeTrackPoints.map(([x],i)=>{
    const major=i%10===0;
    return '<line x1="'+x+'" y1="'+(major?y+7:y+12)+'" x2="'+x+'" y2="'+(major?y+18:y+15)+'" stroke="'+(major?'#f6df9b':'#71808c')+'" stroke-width="'+(major?2.4:1.1)+'"/>'+(major?'<text x="'+x+'" y="'+(h-8)+'" font-size="'+tickSize+'" font-family="Roboto,sans-serif" font-weight="900" text-anchor="middle" fill="#fff" stroke="#183729" stroke-width="2" paint-order="stroke">'+(i===0?'GO':i===40?'1000':i*25)+'</text>':'');
  }).join('');
  svg.innerHTML='<defs><pattern id="mobileChecks" width="24" height="24" patternUnits="userSpaceOnUse"><rect width="24" height="24" fill="#174a33"/><path d="M0 0h12v12H0zM12 12h12v12H12z" fill="#1b5938"/></pattern></defs><rect width="'+w+'" height="'+h+'" rx="9" fill="url(#mobileChecks)"/><rect x="19" y="'+(y-25)+'" width="'+(w-38)+'" height="50" rx="19" fill="#d9d7cc"/><rect x="24" y="'+(y-20)+'" width="'+(w-48)+'" height="40" rx="16" fill="#29323d"/><path d="M40 '+y+'H'+(w-40)+'" stroke="#89929c" stroke-width="2" stroke-dasharray="10 13"/><path d="M'+left+' '+(y-20)+'V'+(y+19)+'M'+right+' '+(y-20)+'V'+(y+19)+'" stroke="#f9db45" stroke-width="5"/>'+ticks+'<g id="pawnsLayer"></g>';
}
function scheduleMobileTrackFit(){
  cancelAnimationFrame(mobileTrackFrame);
  mobileTrackFrame=requestAnimationFrame(()=>{
    if(!mobileLayout)return;
    const pane=document.querySelector('.board-pane'),h=document.body.classList.contains('mobile-compact')?70:88;
    if(!pane?.clientHeight)return;
    const key=Math.max(600,Math.round(h*pane.clientWidth/pane.clientHeight))+':'+h;
    if(key===mobileTrackKey)return;
    pawns.forEach(p=>cancelAnimationFrame(p.raf));pawns=[];buildStraightTrack();
    if(G){snapTrackPawns=true;try{renderAll();}finally{snapTrackPawns=false;}}
  });
}
function syncMobileViewport(){
  if(!mobileLayout)return;
  const {height}=visibleViewport();
  if(height<=0)return;
  document.documentElement.style.setProperty('--mb-viewport-height',height+'px');
  const style=getComputedStyle(document.querySelector('.app-shell'));
  const usable=Math.max(0,height-(parseFloat(style.paddingTop)||0)-(parseFloat(style.paddingBottom)||0));
  document.documentElement.style.setProperty('--mb-usable-height',usable+'px');
  // Real visible height after safe-area insets; Safari browser chrome can change
  // this without changing CSS orientation or device-screen dimensions.
  const landscape=matchMedia('(orientation: landscape)').matches;
  document.body.classList.toggle('mobile-compact',landscape&&usable<=500);
  document.body.classList.toggle('mobile-tight',landscape&&usable<=360);
  document.body.classList.toggle('mobile-micro',landscape&&usable<=300);
  document.body.classList.toggle('mobile-ultra',landscape&&usable<=250);
  scheduleMobileTrackFit();
}
function applyMobileLayout(){
  const next=wantsMobileLayout();
  document.body.classList.toggle("landscape-required",next&&isMobileHardware());
  if(mobileLayout===next){syncMobileViewport();updateRotationGate();return;}
  mobileLayout=next;
  document.body.classList.toggle('mobile-layout',next);
  if(next)syncMobileViewport();else{for(const cls of ['mobile-compact','mobile-tight','mobile-micro','mobile-ultra'])document.body.classList.remove(cls);document.documentElement.style.removeProperty('--mb-viewport-height');document.documentElement.style.removeProperty('--mb-usable-height');}
  pawns.forEach(p=>cancelAnimationFrame(p.raf));pawns=[];
  if(next)buildStraightTrack();
  else{$('boardSvg').setAttribute('viewBox','0 0 1000 560');activeTrackPoints=TRACK_POINTS;buildBoardSVG();}
  updateRotationGate();
  if(G){snapTrackPawns=true;try{renderAll();}finally{snapTrackPawns=false;}}
}
applyMobileLayout();
window.addEventListener('resize',applyMobileLayout);
window.addEventListener('orientationchange',()=>{applyMobileLayout();setTimeout(applyMobileLayout,150);setTimeout(applyMobileLayout,450);});
window.addEventListener('pageshow',applyMobileLayout);
window.visualViewport?.addEventListener('resize',applyMobileLayout);
if('ResizeObserver' in window)new ResizeObserver(scheduleMobileTrackFit).observe(document.querySelector('.board-pane'));
let installPrompt=null;
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();installPrompt=e;setVisible('installGameBtn',true);});
window.addEventListener('appinstalled',()=>{installPrompt=null;$('installGameBtn').classList.add('hidden');text('pwaInstallInfo','Installed.');});
function installedPwa(){return !!(matchMedia('(display-mode: standalone)').matches||navigator.standalone);}
async function tryLandscapeLock(fullscreen=false){
  if(!mobileLayout)return;
  try{
    if(fullscreen&&!document.fullscreenElement&&document.documentElement.requestFullscreen)await document.documentElement.requestFullscreen();
    if(!isMobileHardware())return;
    if(screen.orientation?.lock)await screen.orientation.lock('landscape');
    else if(fullscreen&&!matchMedia('(orientation: landscape)').matches)text('rotateHelp','Your browser cannot lock orientation. Rotate the device manually and turn off the system portrait lock.');
  }catch{
    if(fullscreen&&!matchMedia('(orientation: landscape)').matches)text('rotateHelp','Please rotate your device manually. Browser or device rotation lock may prevent automatic rotation.');
  }
}
$('landscapeBtn').onclick=()=>tryLandscapeLock(true);
$('rotateBtn').onclick=()=>tryLandscapeLock(true);
for(const id of ['startBtn','onlineBtn','mpCreate','mpJoin','mpStart']){
  $(id).addEventListener('click',()=>{if(mobileLayout)tryLandscapeLock(false);},{capture:true});
}
$('installGameBtn').onclick=async()=>{
  if(installedPwa()){text('pwaInstallInfo','The game is already installed.');return;}
  if(installPrompt){
    try{await installPrompt.prompt();const result=await installPrompt.userChoice;installPrompt=null;if(result.outcome==='accepted')text('pwaInstallInfo','Installation requested.');}catch{text('pwaInstallInfo','Use your browser’s Install app option.');}
  }else if(isIPadLike()||/iPhone|iPod/i.test(navigator.userAgent)){
    text('pwaInstallInfo','On iPhone/iPad: open the deployed HTTPS page in Safari, tap Share, then Add to Home Screen.');
  }else{
    text('pwaInstallInfo','Use your browser’s menu → Install app (or Add to Home Screen). Deploy the complete PWA ZIP over HTTPS first.');
  }
};
if(installedPwa())$('installGameBtn').classList.add('hidden');
if('serviceWorker' in navigator&&location.protocol!=='file:'&&window.isSecureContext){
  window.addEventListener('load',()=>{
    navigator.serviceWorker.register('./sw.js',{scope:'./'}).catch(e=>console.debug('PWA worker unavailable:',e?.message||e));
  });
}
