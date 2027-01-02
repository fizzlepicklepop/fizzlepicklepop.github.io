// Pure layout: measure the player field AFTER the hand has received its space.
// No state/protocol changes. Restore baseline dimensions before hand fitting
// so the larger piles never consume space allocated to the expanded hand.
function resetActivePileFit(){
  document.querySelectorAll('.piles-row.piles-fit').forEach(row=>{
    row.classList.remove('piles-fit','piles-horizontal');
    for(const key of ['--active-row-h','--active-card-w','--active-card-h','--active-title-h','--active-font','--active-art-w'])row.style.removeProperty(key);
  });
}
function fitActivePiles(){
  if(!G||!handFitCards.children.length||document.body.classList.contains('mobile-ultra')||
      (document.body.classList.contains('landscape-required')&&matchMedia('(orientation:portrait)').matches))return;
  for(const zone of document.querySelectorAll('.player-zone')){
    const row=zone.querySelector('.piles-row');
    if(!row||!displayed(row))continue;
    const zstyle=getComputedStyle(zone),rstyle=getComputedStyle(row);
    const rowH=Math.floor(zone.clientHeight-handFitNum(zstyle,'paddingBottom')-
      (untransformedTop(row)-untransformedTop(zone)-zone.clientTop)-2);
    const slotW=Math.floor((row.clientWidth-handFitNum(rstyle,'columnGap'))/2);
    const captionH=Math.max(0,...[...row.querySelectorAll('.pile-label')].filter(displayed).map(e=>e.offsetHeight));
    const available=rowH-captionH-4;
    if(available<24||slotW<35)continue;
    const compact=document.body.classList.contains('mobile-compact');
    const portraitFont=Math.max(8,Math.min(19,slotW*.105,available*.105));
    const titleH=Math.ceil(portraitFont*2.12+2);
    const portraitH=Math.floor(Math.min(available,(slotW-8)*464/360+titleH+9));
    const portraitW=Math.floor(Math.min(slotW,(portraitH-titleH-9)*360/464+8));
    const portraitArt=Math.min(portraitH-titleH-9,(portraitW-8)*464/360);
    // A wide but shallow field has more room beside the image than below it.
    // This also benefits desktop 4-player fields, not just short phones.
    const sideArtW=Math.floor(Math.min((available-8)*360/464,slotW*.52));
    const sideArtH=sideArtW*464/360;
    const horizontal=slotW>=62&&available<180&&sideArtH>portraitArt+5;
    const font=horizontal?Math.max(8,Math.min(compact?12:16,slotW*.105,available*.31)):portraitFont;
    const height=horizontal?available:portraitH;
    const width=horizontal?slotW:portraitW;
    if(height<24||width<30)continue;
    // Compare printed-image height rather than the old square SVG viewport.
    const oldArt=[...row.querySelectorAll('.mini-card:not(.empty) .card-face-svg')];
    const oldH=Math.max(0,...oldArt.map(e=>{
      const r=e.getBoundingClientRect();
      return Math.min(r.height,r.width*464/360);
    }));
    const artW=horizontal?sideArtW:width-8;
    const artH=horizontal?sideArtH:portraitArt;
    if(oldArt.length&&artH<oldH-2)continue;
    row.style.setProperty('--active-row-h',rowH+'px');
    row.style.setProperty('--active-card-w',width+'px');
    row.style.setProperty('--active-card-h',height+'px');
    row.style.setProperty('--active-title-h',titleH+'px');
    row.style.setProperty('--active-font',font+'px');
    row.style.setProperty('--active-art-w',artW+'px');
    row.classList.add('piles-fit');
    row.classList.toggle('piles-horizontal',horizontal);
    const bounds=zone.getBoundingClientRect();
    const fits=[...row.querySelectorAll('.mini-card,.pile-label')].filter(displayed).every(e=>{
      // Ignore temporary slam animations using layout coordinates.
      const top=untransformedTop(e)-untransformedTop(zone);
      return top>=0&&top+e.offsetHeight<=bounds.height+1;
    });
    if(!fits)row.classList.remove('piles-fit','piles-horizontal');
  }
}
const fitHandBaseline=fitHandCards;
fitHandCards=function(){
  resetActivePileFit();
  fitHandBaseline();
  fitActivePiles();
};
