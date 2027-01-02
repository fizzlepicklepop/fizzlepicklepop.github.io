/* Deal preference is independent of the draw-deck recycling rule. */
function fairDealLabel(enabled){return enabled===false?'Pure Random':'Fair Deal';}
/* Optional house rule: recycle only cards no longer in play. The host/solo
 * engine owns this pool. Never send spent-card IDs or draw order to a guest. */
function recycleLabel(enabled){return enabled?'Reshuffle spent cards':'Classic · finite deck';}
function spendCard(card){
  if(G.recycle&&card)G.spent.push(card);
}
function refillDrawDeck(){
  if(!G||!G.recycle||MP.role==='guest'||G.deck.length||(!G.discard.length&&!G.spent.length))return false;
  const pool=G.discard.splice(0).concat(G.spent.splice(0));
  // Every card retains its original unique ID; no new cards are minted.
  for(let i=pool.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [pool[i],pool[j]]=[pool[j],pool[i]];
  }
  G.deck=pool;
  G.reshuffles++;
  log('♻ Draw deck reshuffled: '+pool.length+' cards (reshuffle '+G.reshuffles+').');
  return true;
}
function drawRaceCard(player){
  refillDrawDeck();
  if(!G.deck.length)return false;
  player.hand.push(G.deck.pop());
  return true;
}
