/* The supplied 2048 × 2048 artwork is embedded once. These crop rectangles
   isolate the four coin faces, clipping away their tabletop background. */
const PERK_TOKEN_RECTS=Object.freeze({
  rightOfWay:[130,130],
  gasTank:[1066,130],
  punctureProof:[130,1069],
  flyingAce:[1066,1069]
});
function perkToken(key){
  const position=PERK_TOKEN_RECTS[key];
  if(!position)return '';
  const [x,y]=position;
  return `<svg class="perk-token" viewBox="0 0 850 850" aria-hidden="true" focusable="false"><g clip-path="url(#mb-perk-clip)"><use href="#mb-perk-sheet" transform="translate(${-x} ${-y})"/></g></svg>`;
}

// Inspection is a local, read-only action, not an attack target or a game move.
const perkInspector=document.getElementById('perkInspector');
const perkGrid=document.getElementById('playersGrid');
function inspectPerk(button){
  const key=button.dataset.safety,info=SAFETY_UI[key];
  if(!info||typeof perkInspector.showModal!=='function')return;
  $('perkInspectorArt').innerHTML=perkToken(key);
  $('perkInspectorName').textContent=info.name;
  $('perkInspectorEffect').textContent=info.full;
  $('perkInspectorCoup').hidden=!button.classList.contains('cf');
  if(!perkInspector.open)perkInspector.showModal();
}
perkGrid.addEventListener('click',e=>{
  const badge=e.target.closest('button.safety-protection');
  if(!badge)return;
  e.stopPropagation();
  inspectPerk(badge);
},true);
perkGrid.addEventListener('keydown',e=>{
  if(e.target.closest('button.safety-protection')&&(e.key==='Enter'||e.key===' '))e.stopPropagation();
},true);
$('perkInspectorClose').onclick=()=>perkInspector.close();
perkInspector.addEventListener('click',e=>{
  if(e.target!==perkInspector)return;
  const r=perkInspector.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)perkInspector.close();
});
perkInspector.addEventListener('keydown',e=>e.stopPropagation());
