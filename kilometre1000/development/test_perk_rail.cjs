// Tests the exact production rail planner and layout orchestration, no browser.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const css=fs.readFileSync(path.join(__dirname,'adaptive-piles.css'),'utf8');
const js=fs.readFileSync(path.join(__dirname,'adaptive-piles.js'),'utf8');
const makeStyle=()=>({props:{},setProperty(k,v){this.props[k]=String(v)},removeProperty(k){delete this.props[k]}});
const classList=()=>({values:new Set(),add(k){this.values.add(k)},remove(...ks){ks.forEach(k=>this.values.delete(k))},contains(k){return this.values.has(k)},toggle(k,b){b?this.add(k):this.remove(k)}});
let zones=[],body={classList:classList()},handCalls=0;
const probe={style:makeStyle(),get offsetHeight(){return parseFloat(this.style.props.height)||0}};
const makeZone=(w,h,n,pref,caption=12)=>{
 const rail={children:Array(n).fill({}),pref};
 const row={style:makeStyle(),classList:classList(),clientWidth:w,offsetTop:32,clientHeight:h-33,
  querySelector:s=>s==='.protections-row'?rail:null,
  querySelectorAll:s=>s==='.pile-label'&&caption?[{offsetHeight:caption}]:[]};
 return {clientHeight:h+3,clientTop:1,offsetTop:0,row,querySelector:()=>row,
  getBoundingClientRect:()=>({height:h+5})};
};
const context=vm.createContext({G:{},handFitCards:{children:[{}]},handFitProbe:probe,
 fitHandCards:()=>handCalls++,document:{body,querySelectorAll:s=>s==='.player-zone'?zones:zones.map(z=>z.row)},
 getComputedStyle:e=>({paddingBottom:'2px',columnGap:'4px',getPropertyValue:()=>e.pref+'px'}),
 handFitNum:(s,k)=>parseFloat(s[k])||0,untransformedTop:e=>e.offsetTop||0,displayed:e=>!!e,matchMedia:()=>({matches:false})});
vm.runInContext(js,context);
let checks=0;
for(const [w,h,pref,compact,ultra] of [[600,200,56,false,false],[600,150,56,false,false],[350,110,40,false,false],[300,57,26,true,false],[185,43,26,true,false],[300,19,14,true,true],[170,19,14,true,true]]) {
 for(let n=0;n<=4;n++){
  const p=context.planPerkRail(n,w,h,4,pref,compact,ultra);
  if(!n){assert.equal(p.width,0);continue}
  assert(p.size>0&&p.size<=pref,JSON.stringify(p));
  assert(Math.ceil(n/p.cols)*p.size+(Math.ceil(n/p.cols)-1)*p.gap+2<=h);
  assert(p.width+8+2*(ultra?25:compact?30:40)<=w);
  assert(p.width===p.cols*p.size+(p.cols-1)*p.gap+2);
  if(h>=19)assert(p.size>=14,JSON.stringify({w,h,n,p}));
  checks++;
 }
}
const one=context.planPerkRail(1,600,200,4,56,false,false),four=context.planPerkRail(4,600,200,4,56,false,false);
assert.equal(one.size,56);assert.equal(four.cols,1);assert(four.size<one.size&&four.size>=40);
for(const [w,h,pref,compact] of [[600,200,56,false],[350,150,40,false],[260,90,26,true]]){
 body.classList=classList();if(compact)body.classList.add('mobile-compact');
 const cardHeights=[],handWidths=[];
 for(let n=0;n<=4;n++){
  zones=[makeZone(w,h,n,pref),makeZone(w,h,0,pref)];
  context.fitHandCards();
  const [a,b]=zones.map(z=>z.row);
  assert(a.classList.contains('piles-fit'));assert(b.classList.contains('piles-fit'));
  assert.equal(a.classList.contains('piles-horizontal'),b.classList.contains('piles-horizontal'));
  assert.equal(a.style.props['--active-card-h'],b.style.props['--active-card-h']);
  cardHeights.push(a.style.props['--active-card-h']);
  handWidths.push(parseFloat(a.style.props['--active-card-w']));
  if(n===0)assert.equal(a.style.props['--rail-width'],undefined);
  else assert(parseFloat(a.style.props['--rail-width'])>0);
 }
 assert.equal(new Set(cardHeights).size,1);
 assert(handWidths.slice(1).every(w=>w<handWidths[0]));
}
assert.equal(handCalls,15);
assert(css.includes('contain:size'));assert(css.includes('var(--rail-width)'));
const build=fs.readFileSync(path.join(__dirname,'index.html'),'utf8');
assert(/<div class="piles-row\$\{b\.safeties\.length[\s\S]*?<div class="pile-slot">\$\{battleHTML\}[\s\S]*?<div class="pile-slot">\$\{speedHTML\}[\s\S]*?<div class="protections-row\$\{b\.safeties\.length[\s\S]*?\$\{protHTML\}<\/div>\s*<\/div>/.test(build));
console.log('PASS:',checks,'rail geometry cases, 15 simulated render cases, stable card height and zero-width empty rail.');
