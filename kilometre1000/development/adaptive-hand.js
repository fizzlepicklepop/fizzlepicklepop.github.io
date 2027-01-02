/* Fit hand cards to measured free board space. This is purely local UI state;
   nothing is written to G, player state or the multiplayer protocol. */
const handFitDock=document.querySelector('.hand-dock');
const handFitCards=$('handCards');
const handFitProbe=document.createElement('div');
handFitProbe.id='handFitProbe';
handFitProbe.setAttribute('aria-hidden','true');
document.body.appendChild(handFitProbe);
let handFitFrame=0;
function scheduleHandFit(){
  if(handFitFrame)return;
  handFitFrame=requestAnimationFrame(()=>{handFitFrame=0;fitHandCards();});
}
function resetHandFit(){
  handFitDock.style.removeProperty('--card-h');
  handFitDock.style.removeProperty('--card-w');
  handFitDock.classList.remove('hand-expanded');
  for(const prop of ['--hand-title-size','--hand-sub-size','--hand-effect-size'])handFitDock.style.removeProperty(prop);
}
function handFitNum(style,key){return parseFloat(style[key])||0;}
function displayed(el){return !!el&&getComputedStyle(el).display!=='none'&&el.getClientRects().length>0;}
function untransformedTop(el){
  // offset coordinates ignore temporary card-slam/hover transforms.
  let top=0;
  for(let node=el;node;node=node.offsetParent)top+=node.offsetTop+(node.offsetParent?.clientTop||0);
  return top;
}
function fieldContentBottom(zone){
  // The desktop piles-row flexes to fill its field. Count the actual cards
  // and labels, instead of treating the empty remainder as used space.
  const elements=[...zone.children].filter(e=>!e.classList.contains('piles-row'));
  elements.push(...zone.querySelectorAll('.pile-slot .mini-card,.pile-slot .pile-label'));
  const visible=elements.filter(displayed);
  const zoneTop=zone.getBoundingClientRect().top,offset=untransformedTop(zone);
  return Math.max(zoneTop,...visible.map(e=>zoneTop+untransformedTop(e)-offset+e.offsetHeight));
}
function fieldActiveHeadroom(zone){
  const row=zone.querySelector('.protections-row');
  if(!row)return 0;
  const styles=getComputedStyle(zone),rowStyle=getComputedStyle(row);
  const cap=rowStyle.getPropertyValue('--perk-size').trim();
  if(!cap)return 0;
  handFitProbe.style.height=cap;
  const size=handFitProbe.offsetHeight;
  handFitProbe.style.removeProperty('height');
  const horizontal=zone.clientWidth-handFitNum(styles,'paddingLeft')-handFitNum(styles,'paddingRight');
  const gap=parseFloat(rowStyle.getPropertyValue('--perk-gap'))||0;
  return Math.min(size,Math.max(0,(horizontal-3*gap)/4))+handFitNum(styles,'rowGap');
}
function handFitFreeSpace(zones,mobile){
  const bounds=zones.map(z=>{
    const st=getComputedStyle(z),r=z.getBoundingClientRect();
    const bottom=r.bottom-handFitNum(st,'borderBottomWidth')-handFitNum(st,'paddingBottom');
    // Preserve the same artwork headroom regardless of the number of earned medals.
    return {top:Math.round(r.top),free:bottom-fieldContentBottom(z)-fieldActiveHeadroom(z)-3};
  });
  // Grid rows are equal height; the tightest field limits all rows.
  const rows=new Set(bounds.map(b=>b.top)).size;
  let free=Math.max(0,Math.min(...bounds.map(b=>b.free))*rows);
  if(mobile){
    const deck=document.querySelector('.deck-tray'),pieces=[...deck.children].filter(displayed);
    if(pieces.length){
      const ds=getComputedStyle(deck),r=deck.getBoundingClientRect();
      const extent=Math.max(...pieces.map(e=>e.getBoundingClientRect().bottom))-Math.min(...pieces.map(e=>e.getBoundingClientRect().top));
      free=Math.min(free,Math.max(0,r.height-extent-handFitNum(ds,'paddingTop')-handFitNum(ds,'paddingBottom')-handFitNum(ds,'borderTopWidth')-handFitNum(ds,'borderBottomWidth')-3));
    }
  }else{
    const board=$('boardPane').getBoundingClientRect();
    free=Math.min(free,Math.max(0,board.height-Math.max(270,board.width*.42)));
  }
  return Math.floor(free);
}
function fitHandCards(){
  if(!G||!handFitCards.children.length){resetHandFit();return;}
  if(document.body.classList.contains('landscape-required')&&matchMedia('(orientation:portrait)').matches){resetHandFit();return;}
  const mobile=document.body.classList.contains('mobile-layout');
  const compact=document.body.classList.contains('mobile-compact');
  // Reset only within this synchronous measurement; the intermediate layout
  // is never painted. This prevents accumulated growth and allows shrinking
  // immediately after a change to player count or viewport size.
  const scroll=handFitCards.scrollLeft;
  resetHandFit();
  const oldH=handFitProbe.offsetHeight,oldW=handFitProbe.offsetWidth;
  const zones=[...document.querySelectorAll('.player-zone')];
  if(!oldH||!oldW||!zones.length||document.body.classList.contains('mobile-ultra'))return;
  const space=handFitFreeSpace(zones,mobile);
  const cs=getComputedStyle(handFitCards),padding=handFitNum(cs,'paddingLeft')+handFitNum(cs,'paddingRight'),gap=handFitNum(cs,'columnGap');
  // Seven is the typical maximum hand. Reserving seven prevents the whole
  // dock jumping in size when a player spends one card and draws again.
  const n=Math.max(7,handFitCards.children.length);
  const widthCap=Math.floor((handFitCards.clientWidth-padding-gap*(n-1)-4)/n);
  if(widthCap<=0||space<3)return;
  // Fit the printed card's aspect plus its explanatory footer, not just the
  // bounding box. A width-limited hand must not grow into an excessively tall strip.
  const footer=compact?24:42;
  const preferredH=Math.floor(Math.min(oldH+space,Math.max(oldH,widthCap*1.45+footer),compact?200:450));
  if(preferredH<=oldH+2)return;
  const preferredW=Math.max(oldW,Math.min(widthCap,Math.round((preferredH-footer)/1.40)));
  // Baseline safety cards have a larger minimum width on narrow screens. Don't
  // enlarge if the growing hand would introduce horizontal scrolling.
  const safetyCount=handFitCards.querySelectorAll('.card.safety').length;
  const safetyFloor=safetyCount?Math.max(oldW,...[...handFitCards.querySelectorAll('.card.safety')].map(e=>e.offsetWidth)):oldW;
  const actualWidth=Math.max(preferredW,safetyFloor)*safetyCount+preferredW*(n-safetyCount);
  if(actualWidth+gap*(n-1)+padding>handFitCards.clientWidth+1)return;
  handFitDock.style.setProperty('--card-h',preferredH+'px');
  handFitDock.style.setProperty('--card-w',preferredW+'px');
  if(!compact&&preferredW>=140&&preferredH>=oldH+20){
    handFitDock.classList.add('hand-expanded');
    handFitDock.style.setProperty('--hand-title-size',Math.min(23,Math.max(14,preferredW*.09))+'px');
    handFitDock.style.setProperty('--hand-sub-size',Math.min(14,Math.max(10,preferredW*.055))+'px');
    handFitDock.style.setProperty('--hand-effect-size',Math.min(17,Math.max(11,preferredW*.064))+'px');
  }
  // A final geometry check covers platform rounding/zoom and effects whose
  // labels can be longer than usual. Fall back to the original compact fit.
  const clips=zones.some(z=>{
    const r=z.getBoundingClientRect();
    return fieldContentBottom(z)>r.bottom+1;
  });
  if(clips||handFitDock.getBoundingClientRect().bottom>document.querySelector('.app-shell').getBoundingClientRect().bottom+1)resetHandFit();
  handFitCards.scrollLeft=scroll;
}
const handFitBaseRender=renderAll;
renderAll=function(){handFitBaseRender();scheduleHandFit();};
window.addEventListener('resize',scheduleHandFit);
window.addEventListener('pageshow',scheduleHandFit);
window.addEventListener('orientationchange',scheduleHandFit);
window.visualViewport?.addEventListener('resize',scheduleHandFit);
document.fonts?.ready.then(scheduleHandFit);
// clearTable() empties the hand without calling renderAll; reset local sizing
// before a different room or new race begins.
if('MutationObserver' in window)new MutationObserver(()=>{if(!handFitCards.children.length)scheduleHandFit();}).observe(handFitCards,{childList:true});
