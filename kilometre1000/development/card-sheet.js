// User-supplied 2048x2048 replacement card sheet. Original source bytes are
// embedded once; stable game keys still map to the same game effects.
const CARD_SHEET=Object.freeze({
  d25:[71,66,359,464], d50:[458,66,359,464], d75:[844,66,359,464],
  d100:[1231,66,359,464], d200:[1618,66,359,464],
  redLight:[71,556,359,463], speedLimit:[458,556,359,463],
  outOfGas:[844,556,359,463], flatTire:[1231,556,359,463], accident:[1618,556,359,463],
  greenLight:[71,1045,359,464], endLimit:[458,1045,359,464],
  gas:[844,1045,359,464], spareTire:[1231,1045,359,464], repair:[1618,1045,359,464],
  back:[71,1534,360,464], rightOfWay:[458,1534,359,464], gasTank:[844,1534,359,464],
  punctureProof:[1231,1534,359,464], flyingAce:[1618,1534,359,464]
});
const vectorCardSVG=cardSVG;
cardSVG=key=>{
  const rect=CARD_SHEET[key];
  if(!rect)return vectorCardSVG(key);
  const [x,y,w,h]=rect;
  // On the title card only, remove the two accent marks above the E.
  // This changes the displayed brand spelling without changing the source image.
  const titleCorrection=key==='back'?'<rect x="194" y="45" width="15" height="12" fill="#26a570"/><rect x="152" y="409" width="12" height="11" fill="#25a974"/>':'';
  return `<svg class="card-face-svg" viewBox="0 0 360 464" aria-hidden="true" focusable="false"><g clip-path="url(#mb-card-face-clip)"><use href="#mb-card-sheet" transform="scale(${360/w} ${464/h}) translate(${-x} ${-y})"/>${titleCorrection}</g></svg>`;
};
$('deckBackArt').innerHTML=cardSVG('back');
