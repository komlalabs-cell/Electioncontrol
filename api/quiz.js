import {recordScore,rank} from '../scoring.js'
import {put,get} from '@vercel/blob'
import {relay} from '../stackwire.js'
import { randomInt,randomUUID,createHash,timingSafeEqual } from 'node:crypto'
import { configured,ensureStore,problem,readRecord,writeRecord,sw,topScores } from '../stackwire.js'

const hash=s=>createHash('sha256').update(s).digest()
function shuffle(items){
  for(let i=items.length-1;i>0;i--){
    let j=randomInt(i+1)
    ;[items[i],items[j]]=[items[j],items[i]]
  }
  return items
}
function validate(c){
  if(!c||typeof c.name!=='string'||!c.name.trim()||c.name.length>80||
     !Number.isInteger(c.minutes)||c.minutes<1||c.minutes>60||
     !Array.isArray(c.questions)||c.questions.length<10||c.questions.length>50||
     !c.questions.every(q=>Array.isArray(q)&&[5,6].includes(q.length)&&
       q.slice(0,5).every(v=>typeof v==='string'&&v.trim()&&v.length<=500)&&
       new Set(q.slice(1,5)).size===4&&(!q[5]||typeof q[5]==='string'&&/^\/api\/illustration\?id=[a-f0-9]{64}\.(jpeg|webp|png)$/.test(q[5]))))
    throw problem(400,'Check quiz title, duration and choices.')
  if(c.audience!=='Open to all')throw problem(400,'Restricted groups require a verified roster. Use open access for online play.')
}
async function art(input){
  const match=typeof input==='string'&&input.length<140000&&/^data:image\/(png|webp|jpeg);base64,([A-Za-z0-9+/=]+)$/.exec(input)
  if(!match)throw problem(400,'Use a PNG, WebP or JPEG under 100 KB')
  const [,format,data]=match,bytes=Buffer.from(data,'base64')
  const ok=format==='png'?bytes.subarray(0,8).toString('hex')==='89504e470d0a1a0a':
    format==='jpeg'?bytes.subarray(0,3).toString('hex')==='ffd8ff':
    bytes.toString('ascii',0,4)==='RIFF'&&bytes.toString('ascii',8,12)==='WEBP'
  if(!ok||bytes.length>100000)throw problem(400,'Check the image format and size')
  const id=hash(bytes).toString('hex')+'.'+format
  const path='quiz-art/'+id
  try{await put(path,bytes,{access:'private',contentType:'image/'+format,addRandomSuffix:false})}
  catch(e){if(!(await get(path,{access:'private'})))throw e}
  return {src:'/api/illustration?id='+id}
}
// Share only overlapping reads of the public round, never player data.
let pendingRound
function currentRound(){
  if(!pendingRound){
    const fetchRound=readRecord('quiz').finally(()=>{if(pendingRound===fetchRound)pendingRound=null})
    pendingRound=fetchRound
  }
  return pendingRound
}
async function quiz(body,bearer){
  if(!configured())throw problem(503,'Online play is awaiting Stackwire setup. Local practice is available.')
  if(['publish','art'].includes(body.type)){
    const key=process.env.OPERATIONS_OWNER_KEY
    if(!key||key.length<32||!timingSafeEqual(hash(key),hash(bearer)))throw problem(403,'Owner key required')
    if(body.type==='art')return art(body.image)
    validate(body.cfg)
    await ensureStore(true)
    const prior=await readRecord('quiz')
    const {name,minutes,questions}=body.cfg
    await writeRecord('quiz',prior,{name,minutes,questions,scoring:2,round:randomUUID()})
    pendingRound=null
    return {published:true}
  }
  await ensureStore()
  const cfg=(await currentRound())?.value
  if(!cfg)throw problem(404,'No online quiz has been published yet.')
  const {questions,round,minutes,name}=cfg
  if(body.type==='board')return {name,round,minutes,scoring:cfg.scoring||1,count:questions.length,rows:await topScores(round)}
  if(body.round!==round)throw problem(409,'Quiz changed. Open the latest leaderboard.')
  if(['request','verify'].includes(body.type)){
    const email=String(body.email||'').trim().toLowerCase()
    if(email.length>254||!/^\S+@\S+\.\S+$/.test(email))throw problem(400,'Enter your email')
    const verify=body.type==='verify'
    const result=await sw('auth/otp/'+body.type,{email,purpose:'login',...(verify?{code:String(body.code)}:{})},{auth:true})
    if(!verify){
      if(result.deliveryStatus!=='sent'&&!(process.env.NODE_ENV==='test'&&result.deliveryStatus==='dev_inbox'))throw problem(503,'Email delivery is unavailable.')
      return {sent:true}
    }
    if(!result.verified||!result.accessToken||!result.user?.emailVerified||result.user.mfaEnabled)throw problem(401,'Verified email sign-in required.')
    return {token:result.accessToken}
  }
  if(!bearer||!['start','finish'].includes(body.type))throw problem(401,'Sign in first')
  const {user}=await sw('auth/me',null,{auth:true,token:bearer})
  if(!user?.id||!user.emailVerified||user.isDisabled||user.mfaEnabled)throw problem(403,'Verified player required')
  const key='player-'+round+'-'+user.id
  const old=await readRecord(key)
  const r=old?.value||{alias:'Player '+hash(key).toString('hex').slice(0,10),best:0,n:0,ms:0}
  const now=Date.now(),limit=minutes*60000
  if(body.type==='start'){
    if(!r.active||now>=r.active.at+limit){
      if(r.active&&!cfg.scoring)r.ms+=limit
      r.n++
      r.active={id:randomUUID(),at:now,items:shuffle(questions.map((_,i)=>({i,choices:shuffle([1,2,3,4])})))}
      if(r.bestAttempt)await writeRecord(key,old,r,round,rank(r))
      else await writeRecord(key,old,r,'in_progress','none')
    }
    const {items,id,at}=r.active
    return {id,attempt:r.n,remaining:at+limit-now,alias:r.alias,items:items.map(({i,choices})=>{
      const q=questions[i]
      return [q[0],...choices.map(k=>q[k]),q[5]||'']
    })}
  }
  if(r.last&&body.id===r.last.id)return r.last
  if(!r.active||r.active.id!==body.id||!Array.isArray(body.answers)||body.answers.length>questions.length)throw problem(409,'No matching attempt')
  const elapsed=Math.max(0,now-r.active.at)
  const score=elapsed>limit?0:r.active.items.reduce((s,item,i)=>s+Number(item.choices.indexOf(1)===body.answers[i]),0)
  // Preserve ranking for any already-published legacy competition.
  let adjusted
  if(cfg.scoring===2){
    if(elapsed<=limit)adjusted=recordScore(r,score,elapsed)
  }else{
    r.ms+=Math.min(limit,elapsed)
    r.best=Math.max(r.best,score)
  }
  r.last={id:r.active.id,alias:r.alias,score,best:r.best,n:r.n,ms:r.ms,adjusted,raw:elapsed,bestAttempt:r.bestAttempt,expired:elapsed>limit}
  delete r.active
  if(cfg.scoring===2&&!r.bestAttempt)await writeRecord(key,old,r,'expired','none')
  else await writeRecord(key,old,r,round,cfg.scoring===2?rank(r):[50-r.best,r.n,r.ms].map(v=>String(v).padStart(15,'0')).join('-'))
  return r.last
}
export default async function handler(req,res){
  res.setHeader('Cache-Control','no-store')
  if(req.method!=='POST'||!req.headers['content-type']?.startsWith('application/json'))return res.status(405).json({error:'JSON POST only'})
  try{
    const bearer=/^Bearer ([!-~]{1,4096})$/.exec(req.headers.authorization||'')?.[1]||''
    return res.json(await relay(req,()=>quiz(req.body||{},bearer)))
  }catch(e){return res.status(e.safe?e.status:503).json({error:e.safe?e.message:'Quiz service unavailable'})}
}
