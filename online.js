// Online competition is separate from this browser's practice runs.
export function onlineQuiz({shell,esc,card,b,home,notify,draft}){
  let token='', round='', email='', current, answers=[],timer,deadline,loading=false
  async function call(type,data={},key=token){
    const r=await fetch('/api/quiz',{method:'POST',headers:{'Content-Type':'application/json',...(key?{Authorization:'Bearer '+key}:{})},body:JSON.stringify({type,round,...data}),signal:AbortSignal.timeout(60000)})
    const v=await r.json()
    if(!r.ok)throw Error(v.error||'Try again')
    return v
  }
  async function board(){
    const data=await call('board')
    round=data.round
    const rules=data.scoring===2?'Most correct answers wins. Each retry adds 15% of that run’s time per previous attempt. Your best adjusted result stays on the board. Fewer attempts break a tie.':'Most correct answers wins, then fewest attempts and lowest total time.'
    shell('<div class=banner><h2>'+esc(data.name)+'</h2><p>'+data.count+' questions · '+data.minutes+' min · Online</p>'+b(token?'compete':'identify',token?'Start or resume':'Verify email to play','hot')+'</div><p>'+rules+' The clock includes network time. Unfinished attempts expire and count. Your random player ID is public.</p>'+card('Top 50 players',data.rows.map((r,i)=>'<div class=entry><b>'+(i+1)+'. '+esc(r.alias)+'</b><span>'+r.best+'/'+data.count+' · '+r.n+' attempts · '+(r.ms/1000).toFixed(3)+' s'+(r.bestAttempt?' adjusted · best on try '+r.bestAttempt:'')+'</span></div>').join('')||'<p>No scores yet.</p>')+'<div class=tabs>'+b('online','Refresh scores')+b('home','Practice')+'</div>')
  }
  function show(){
    clearInterval(timer)
    const q=current.items[answers.length]
    shell(card('Question '+(answers.length+1)+' / '+current.items.length,
      '<div class=split>Attempt '+current.attempt+'<b id=onlineClock></b></div>'+
      (q[5]?'<img alt="Quiz illustration" src="'+esc(q[5])+'">':'')+
      '<h2>'+esc(q[0])+'</h2>'+q.slice(1,5).map((v,i)=>b('pick'+i,v,'entry')).join('')+b('submitOnline','Submit now')))
    timer=setInterval(()=>{
      const left=deadline-Date.now()
      const el=document.querySelector('#onlineClock')
      if(el)el.textContent=(Math.max(0,left)/1000).toFixed(3)+' s'
      if(left<=0&&!loading)handle('submitOnline')
    },100)
  }
  async function handle(action){
    if(!/^(online|identify|sendCode|verifyCode|compete|pick[0-3]|submitOnline|publishOnline)$/.test(action))return false
    if(loading)return true
    loading=true
    try{
      if(action==='online')await board()
      if(action==='identify')shell(card('Email sign-in','<label>Email address<input type=email autocomplete=email id=onlineEmail></label>'+b('sendCode','Send code','primary')+b('online','Back')))
      if(action==='sendCode'){
        email=document.querySelector('#onlineEmail').value.trim()
        await call('request',{email})
        shell(card('Check your email','<label>One-time code<input id=verifyCode autocomplete=one-time-code inputmode=numeric></label>'+b('verifyCode','Verify','primary')+b('identify','Change email')))
      }
      if(action==='verifyCode'){
        const r=await call('verify',{email,code:document.querySelector('#verifyCode').value.trim()})
        token=r.token
        await board()
      }
      if(action==='compete'){
        current=await call('start')
        deadline=Date.now()+current.remaining
        answers=[]
        show()
      }
      if(action.startsWith('pick')){
        answers.push(+action.slice(-1))
        if(answers.length===current.items.length)action='submitOnline'
        else show()
      }
      if(action==='submitOnline'){
        clearInterval(timer)
        shell(card('Saving answers','<p>Keep this page open.</p>'))
        const r=await call('finish',{answers,id:current.id})
        shell(card(r.expired?'Time expired':'Result saved','<h2>'+r.score+' / '+current.items.length+'</h2><p>'+esc(r.alias)+' · Best '+r.best+' · '+r.n+' attempts · '+(r.ms/1000).toFixed(3)+(r.bestAttempt?' s best adjusted · try '+r.bestAttempt:' s total')+'</p>'+b('online','See leaderboard','primary')))
      }
      if(action==='publishOnline'){
        const cfg=structuredClone(draft)
        if(!cfg)throw Error('Save your draft in Quiz studio first.')
        const input=document.querySelector('#quizOwner')
        const key=input.value.trim()
        input.value=''
        if(!key)throw Error('Enter your owner key.')
        if(!confirm('Publish “'+cfg.name+'” as a new round? The current leaderboard will close.'))return true
        for(const q of cfg.questions){
          if(q[5])q[5]=(await call('art',{image:q[5]},key)).src
        }
        await call('publish',{cfg},key)
        await board()
      }
    }catch(e){
      if(action==='submitOnline')shell(card('Submission pending','<p>'+esc(e.message)+'</p>'+b('submitOnline','Retry','primary')+b('online','Leaderboard')))
      else notify(e.message)
    }finally{loading=false}
    return true
  }
  return handle
}
