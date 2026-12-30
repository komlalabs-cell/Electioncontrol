// Integer milliseconds, rounded once after applying the linear retry penalty.
export function recordScore(player,score,elapsed){
  const adjusted=Math.round(elapsed*(100+15*(player.n-1))/100)
  if(!player.bestAttempt||score>player.best||(score===player.best&&adjusted<player.ms)){
    player.ms=adjusted
    player.best=score
    player.bestAttempt=player.n
    player.raw=elapsed
  }
  return adjusted
}
export function rank(r){
  return [50-r.best,r.ms,r.bestAttempt].map(v=>String(v).padStart(15,'0')).join('-')+'-'+r.alias
}
