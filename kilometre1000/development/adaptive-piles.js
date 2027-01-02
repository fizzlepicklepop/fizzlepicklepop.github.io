// Fit cards after hand sizing. Medals share the same grid row; they never
// reserve vertical space. All of these measurements are local presentation.
const activePileProps=['--active-row-h','--active-card-w','--active-card-h','--active-title-h','--active-font','--active-art-w'];
const perkRailProps=['--rail-size','--rail-cols','--rail-width','--rail-gap'];
function resetActivePileFit(){
  document.querySelectorAll('.piles-row').forEach(row=>{
    row.classList.remove('piles-fit','piles-horizontal');
    for(const key of [...activePileProps,...perkRailProps])row.style.removeProperty(key);
  });
}
// Choose the narrowest right-hand strip that can fit near-normal-sized
// medals. Four on a shallow screen can use 2x2 or a single short row.
function planPerkRail(count,rowWidth,rowHeight,columnGap,preferred,compact,ultra){
  if(!count)return {cols:0,size:0,width:0,gap:0};
  const gap=compact?2:4, minCardW=ultra?25:compact?30:40;
  const widthCap=Math.max(0,Math.floor(Math.min(rowWidth*(compact?.38:.32),rowWidth-2*minCardW-2*columnGap)));
  const heightCap=Math.max(0,Math.floor(rowHeight-2));
  let best=null;
  const comfortable=Math.max(1,Math.floor(preferred*(count===4?.68:.75)));
  for(let cols=1;cols<=count;cols++){
    const rows=Math.ceil(count/cols);
    const size=Math.max(0,Math.floor(Math.min(preferred,
      (widthCap-2-(cols-1)*gap)/cols,(heightCap-(rows-1)*gap)/rows)));
    const candidate={cols,size,width:cols*size+(cols-1)*gap+2,gap};
    if(!best||candidate.size>best.size)best=candidate;
    if(size>=comfortable)return candidate;
  }
  return best;
}
function setPerkRail(row,width,height,gap,compact,ultra){
  const rail=row.querySelector('.protections-row'),count=rail?.children.length||0;
  for(const key of perkRailProps)row.style.removeProperty(key);
  if(!count)return {width:0,size:0,cols:0,gap:0};
  // Resolve the existing responsive preferred medal diameter in actual pixels.
  handFitProbe.style.height=getComputedStyle(rail).getPropertyValue('--perk-size').trim()||'40px';
  const preferred=handFitProbe.offsetHeight||40;
  handFitProbe.style.removeProperty('height');
  const plan=planPerkRail(count,width,height,gap,preferred,compact,ultra);
  row.style.setProperty('--rail-size',plan.size+'px');
  row.style.setProperty('--rail-cols',plan.cols);
  row.style.setProperty('--rail-width',plan.width+'px');
  row.style.setProperty('--rail-gap',plan.gap+'px');
  return plan;
}
function fitActivePiles(){
  if(!G||(document.body.classList.contains('landscape-required')&&matchMedia('(orientation:portrait)').matches))return;
  const compact=document.body.classList.contains('mobile-compact');
  const ultra=document.body.classList.contains('mobile-ultra');
  const measurements=[];
  for(const zone of document.querySelectorAll('.player-zone')){
    const row=zone.querySelector('.piles-row');
    if(!row||!displayed(row))continue;
    const zstyle=getComputedStyle(zone),rstyle=getComputedStyle(row);
    const rowH=Math.floor(zone.clientHeight-handFitNum(zstyle,'paddingBottom')-
      (untransformedTop(row)-untransformedTop(zone)-zone.clientTop)-2);
    const fullW=row.clientWidth,gap=handFitNum(rstyle,'columnGap');
    const captionH=Math.max(0,...[...row.querySelectorAll('.pile-label')].filter(displayed).map(e=>e.offsetHeight));
    const available=rowH-captionH-4;
    measurements.push({zone,row,rowH,fullW,gap,available});
  }
  if(!measurements.length)return;
  // Choose card orientation using the original, unencumbered width: adding
  // a medal should not change every player's layout mode or card height.
  const minW=Math.min(...measurements.map(m=>(m.fullW-m.gap)/2));
  const maxH=Math.max(...measurements.map(m=>m.available));
  const horizontal=minW>=62&&(minW>=maxH*.9||maxH<100);
  const canFit=!ultra&&measurements.every(m=>m.available>=24&&(m.fullW-m.gap)/2>=35);
  for(const {zone,row,rowH,fullW,gap,available} of measurements){
    // The ultra-short/fallback strip uses the actual baseline row height.
    if(!canFit){
      setPerkRail(row,fullW,row.clientHeight,gap,compact,ultra);
      continue;
    }
    const rail=setPerkRail(row,fullW,rowH,gap,compact,ultra);
    const slotW=Math.floor((fullW-gap-(rail.width?rail.width+gap:0))/2);
    if(slotW<30){
      setPerkRail(row,fullW,row.clientHeight,gap,compact,ultra);
      continue;
    }
    const font=Math.max(7,Math.min(compact?12:20,slotW*(horizontal?.073:.105),available*(horizontal?.29:.105)));
    const titleH=Math.ceil(font*2.12+2);
    // Preserve a reasonable share of the narrowed tile for its English label.
    const labelAwareArt=Math.max(slotW*.32,slotW-font*3.8-14);
    const artW=Math.max(1,Math.floor(Math.min((available-8)*360/464,slotW*.60,labelAwareArt)));
    row.style.setProperty('--active-row-h',rowH+'px');
    row.style.setProperty('--active-card-w',slotW+'px');
    row.style.setProperty('--active-card-h',available+'px');
    row.style.setProperty('--active-title-h',titleH+'px');
    row.style.setProperty('--active-font',font+'px');
    row.style.setProperty('--active-art-w',artW+'px');
    row.classList.add('piles-fit');
    row.classList.toggle('piles-horizontal',horizontal);
    const bounds=zone.getBoundingClientRect();
    const fits=[...row.querySelectorAll('.mini-card,.pile-label,.safety-protection')].filter(displayed).every(e=>{
      const top=untransformedTop(e)-untransformedTop(zone);
      return top>=0&&top+e.offsetHeight<=bounds.height+1;
    });
    if(!fits){
      row.classList.remove('piles-fit','piles-horizontal');
      // Refit the rail to the shorter real baseline if a rounding guard trips.
      setPerkRail(row,fullW,row.clientHeight,gap,compact,ultra);
    }
  }
}
const fitHandBaseline=fitHandCards;
fitHandCards=function(){
  resetActivePileFit();
  fitHandBaseline();
  fitActivePiles();
};
