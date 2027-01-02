// Original vector artwork. Safety keys remain stable for v2 room compatibility.
// Safety rules and stable game keys; vector fallback art is original.
const SAFETY_UI=Object.freeze({
  rightOfWay:{name:'Right of Way',effect:'No Stop / speed limit',detail:'No Go needed',full:'Immune to Stop (Red Light) and Speed Limit; no Green Light required. Other hazards can still stop you.',color:'#208b55',art:
    '<path d="M13 50V14h38v36Z" fill="#263848" stroke="#13212d" stroke-width="2"/><path d="M22 46V24M42 46V24" stroke="#f4f7f5" stroke-width="3" stroke-linecap="round" stroke-dasharray="5 5"/><path d="M32 42V21m-8 8 8-9 8 9" fill="none" stroke="#9affb6" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>'},
  gasTank:{name:'Extra Tank',effect:'Immune to Out of Gas',detail:'',full:'Prevents Out of Gas and clears that hazard if already in play.',color:'#2777af',art:
    '<path d="M16 22h11v-7h18v7l6 6v24H15V28Z" fill="#f4b94e" stroke="#342b22" stroke-width="2.5" stroke-linejoin="round"/><path d="M28 15h14v7H28z" fill="#3478ad" stroke="#342b22" stroke-width="2.5"/><path d="M23 30h20M23 44h20M27 32l12 10m0-10L27 42" fill="none" stroke="#865c24" stroke-width="2" stroke-linecap="round"/><path d="M48 12q-9 10 0 13 9-3 0-13z" fill="#8feaff" stroke="#245a86" stroke-width="1.5"/>'},
  punctureProof:{name:'Puncture-Proof',effect:'Immune to Flat Tire',detail:'',full:'Prevents Flat Tire and clears that hazard if already in play.',color:'#7053b3',art:
    '<circle cx="32" cy="33" r="21" fill="#263848" stroke="#18222e" stroke-width="2.5"/><circle cx="32" cy="33" r="12" fill="#dce2ea" stroke="#8292a1" stroke-width="2"/><path d="M32 15v4m0 28v4M14 33h4m28 0h4M19 20l3 3m20 20 3 3M45 20l-3 3M22 43l-3 3" stroke="#aab9c7" stroke-width="2.5" stroke-linecap="round"/><path d="m25 33 5 6 10-12" fill="none" stroke="#208b55" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>'},
  flyingAce:{name:'Driving Ace',effect:'Immune to Accident',detail:'',full:'Prevents Accident and clears that hazard if already in play.',color:'#c4792b',art:
    '<circle cx="32" cy="33" r="21" fill="#e9c36c" stroke="#332c29" stroke-width="3"/><circle cx="32" cy="33" r="15" fill="#5a4a3b" stroke="#332c29" stroke-width="2"/><path d="M17 29h30M32 33v16" fill="none" stroke="#e9c36c" stroke-width="7" stroke-linecap="round"/><circle cx="32" cy="33" r="6" fill="#d9dfe8" stroke="#332c29" stroke-width="2"/><path d="m48 7 2.5 5.5 6 .5-4.5 4 1.5 6-5.5-3-5.5 3 1.5-6-4.5-4 6-.5z" fill="#ffdc69" stroke="#a86824" stroke-width="1.5"/>'}
});
function safetyIcon(key){
  const info=SAFETY_UI[key];if(!info)return '';
  return `<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false"><path d="M32 2 58 11v22c0 13-12 24-26 29C18 57 6 46 6 33V11Z" fill="${info.color}" stroke="#342b3f" stroke-width="2.5"/><path d="M32 7 53 15v18c0 11-10 20-21 24C21 53 11 44 11 33V15Z" fill="#f9f2df" stroke="#fff" stroke-width="1.5"/>${info.art}</svg>`;
}
const safetyBaseSVG=cardSVG;
cardSVG=key=>SAFETY_UI[key]?safetyIcon(key):safetyBaseSVG(key);
function safetyCardEffect(c){
  const info=SAFETY_UI[c.key];if(!info)return '';
  return `<div class="card-effect"><span>${info.effect}</span>${info.detail?'<span>'+info.detail+'</span>':''}<span class="safety-extra">+ Extra turn</span></div>`;
}
function safetyCardAttributes(c){
  const info=SAFETY_UI[c.key];if(!info)return '';
  const label=info.name+': '+info.full+' Permanent protection. Play to earn an extra turn.';
  return ' title="'+label+'" aria-label="'+label+'"';
}
function safetyBadge(s){
  const info=SAFETY_UI[s.key];if(!info)return '';
  const description=info.name+' — '+info.full+' Protected for the race.'+(s.coupFourre?' Coup fourre!':'');
  return `<button type="button" class="prot-badge safety-protection ${s.coupFourre?'cf':''}" title="${description}" aria-label="${description}" aria-haspopup="dialog" data-safety="${s.key}">${perkToken(s.key)}${s.coupFourre?'<span class="prot-coup" aria-hidden="true">↯</span>':''}</button>`;
}
