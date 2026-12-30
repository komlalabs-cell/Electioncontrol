import {buildApp} from '../stackwire/apps/api/dist/app.js'
import {loadConfig} from '../stackwire/apps/api/dist/config.js'
import {getDevInbox} from '../stackwire/apps/api/dist/utils/messaging.js'
import {randomUUID} from 'node:crypto'
import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
assert.equal(process.env.NODE_ENV,'test')
assert(!process.env.DATABASE_URL&&!process.env.VERCEL)
const media=new Map()
globalThis.testBlob={
 async get(k){return media.has(k)?{stream:media.get(k),blob:{contentType:'image/jpeg'}}:null},
 async put(k,data,opts){assert.equal(opts.access,'private');media.set(k,data)}
}
registerHooks({resolve(name,ctx,next){
 if(name==='@vercel/blob')return {shortCircuit:true,url:'data:text/javascript,export const {get,put}=globalThis.testBlob'}
 return next(name,ctx)
}})
const {default:ops}=await import('./api/ops.js')

const {default:quiz}=await import('./api/quiz.js')
import status from './api/status.js'
const adminSecret=randomUUID()
const {app}=await buildApp({config:loadConfig({adminSecret,jwtSecret:randomUUID(),trustedExecution:false}),inMemoryDb:true,logger:false})
const base='https://stackwire-api.vercel.app'

globalThis.fetch=async(u,o={})=>{
 if(!String(u).startsWith(base+'/'))throw Error('unmocked')
 const r=await app.inject({url:String(u).slice(base.length),method:o.method||'GET',headers:o.headers,payload:o.body})
 if(r.statusCode>=400)console.log('HTTP',String(u).split('?')[0],r.statusCode,r.body.slice(0,110))
 return new Response(r.body,{status:r.statusCode})
}
const {project:p}=(await app.inject({method:'POST',url:'/v1/platform/projects',headers:{'x-admin-secret':adminSecret},payload:{name:'Local Election QA'}})).json()
Object.assign(process.env,{STACKWIRE_SERVICE_KEY:p.serviceKey,STACKWIRE_ANON_KEY:p.anonKey,OPERATIONS_OWNER_KEY:randomUUID(),BLOB_READ_WRITE_TOKEN:'dummy'})
const owner=process.env.OPERATIONS_OWNER_KEY
const call=async(fn,body={},secret='',expected=200)=>{
 let code=200
 const result=await fn({method:'POST',body,headers:{authorization:'Bearer '+secret,'content-type':'application/json'}},{setHeader(){},status(s){code=s;return this},json(m){return m}})
 assert.equal(code,expected,body.type+' '+result?.error)
 return result
}
try{
const cfg={name:'test',minutes:5,audience:'Open to all',questions:Array.from({length:10},(_,i)=>['Q'+i,'right','b','c','d'])}
await call(quiz,{type:'publish',cfg},'',403)
await call(quiz,{type:'publish',cfg},owner)
const {round}=await call(quiz,{type:'board'})
const email='qa@example.com'
await call(quiz,{type:'request',round,email})
const code=getDevInbox().at(-1).text.match(/\b\d{6}\b/)[0]
const {token}=await call(quiz,{type:'verify',round,email,code})
const attempt=await call(quiz,{type:'start',round},token)
assert.equal((await call(quiz,{type:'start',round},token)).id,attempt.id)
const answers=attempt.items.map(i=>i.indexOf('right')-1)
for(let i=0;i<2;i++)assert.equal((await call(quiz,{type:'finish',id:attempt.id,round,answers},token)).score,10)
console.log('quiz',await call(quiz,{type:'board'}))
await call(ops,{type:'signin'},owner)
let agents={}
for(let role of ['Admin','Agent','Accountant','Candidate']){
 const m=await call(ops,{type:'staff',role,name:role,contact:role+'@example.com'},owner)
 agents[role]=m.code
 let login=await call(ops,{type:'signin'},m.code)
 assert.equal(login.user.role,role)
 assert(!login.d.staff.some(z=>z.token))
}
await call(ops,{type:'staff'},agents.Admin,403)
let visit={type:'visit',agent:'A-102',site:'Test',day:'2026-12-30',time:'08:00',op:randomUUID(),visitId:'VIS-abcdef123456'}
console.log('visit',JSON.stringify((await call(ops,visit,agents.Agent)).d.visits))
await call(ops,{...visit},agents.Agent)
assert.equal((await call(ops,{type:'sync'},agents.Candidate)).d.visits.length,1)
await call(ops,{type:'sync'},randomUUID(),401)
const evidence={type:'file',visit:visit.visitId,id:randomUUID(),op:randomUUID(),mime:'image/jpeg',kind:'Site',source:'Camera',original:Buffer.from('source').toString('base64'),data:Buffer.from('stamped').toString('base64')}
await call(ops,{...evidence},agents.Agent)
await call(ops,{...evidence},agents.Agent)
assert.equal(media.size,2)
assert.equal((await call(ops,{type:'sync'},owner)).d.files.length,1)
assert.equal((await call(quiz,{type:'board'})).rows.length,1)
const second=await call(quiz,{type:'start',round},token)
assert.equal(second.attempt,2)
assert.equal((await call(quiz,{type:'board'})).rows[0].best,10)
const worse=await call(quiz,{type:'finish',id:second.id,round,answers:[]},token)
assert.equal(worse.bestAttempt,1)
const image='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/l5kAAAAASUVORK5CYII='
await call(quiz,{type:'art',image},'',403)
const {src}=await call(quiz,{type:'art',image},owner)
assert.match(src,/^\/api\/illustration/)
cfg.questions[0].push(src)
await call(quiz,{type:'publish',cfg},owner)
const latest=await call(quiz,{type:'board'})
assert.equal(latest.rows.length,0)
assert((await call(quiz,{type:'start',round:latest.round},token)).items.some(q=>q[5]===src))
await call(ops,{type:'note',visit:visit.visitId,notes:'First report'},agents.Agent)
await call(ops,{type:'chat',body:'QA'},agents.Agent)
const synced=(await call(ops,{type:'sync'},agents.Candidate)).d
assert.equal(synced.visits[0].log[0].text,'First report')
assert.equal(synced.chat[0].body,'QA')
console.log('role, journal, duplicate, retry, private evidence and illustration tests passed')
const people=[agents.Agent]
for(let i=1;i<100;i++){
 const r=await call(ops,{type:'staff',role:'Agent',name:'Synthetic '+i,contact:'agent'+i+'@example.invalid'},owner)
 people.push(r.code)
}
const visits=await Promise.all(people.map(async(key,i)=>{
 const signed=await call(ops,{type:'signin'},key)
 const id='VIS-'+(i+1).toString(16).padStart(12,'0')
 const plan={...visit,site:'Hall '+i,visitId:id,op:randomUUID(),agent:signed.user.id}
 await call(ops,plan,key)
 return id
}))
const reports=await Promise.all(people.map(async(key,i)=>{
 const proof={...evidence,id:randomUUID(),op:randomUUID(),visit:visits[i]}
 await call(ops,proof,key)
 const row=await call(ops,{type:'money',visit:visits[i],proof:[proof.id],category:'Fuel',amount:12,method:'Cash',vendor:'QA',op:randomUUID()},key)
 assert.equal(row.d.money.length,1)
 return row.d.money[0].id
}))
const approved=await call(ops,{type:'review',id:reports[0],status:'Approved'},agents.Accountant)
assert.equal(approved.d.money.filter(x=>x.status==='Approved').length,1)
const summary=(await call(ops,{type:'sync'},agents.Candidate)).d
assert.equal(summary.visits.length,101)
assert.equal(summary.money.length,100)
assert.equal(summary.files.length,101)
assert.equal(summary.money.reduce((s,r)=>s+r.amount,0),1200)
const cold=await import('./stackwire.js?cold')
const restored=(await cold.readWorkspace()).value
assert.deepEqual(JSON.parse(JSON.stringify(restored.money)),JSON.parse(JSON.stringify(summary.money)))
assert.equal(restored.audit.length,summary.audit.length)
console.log('100 agent sign-ins, visits, media pairs, expenses, review, dashboard and cold replay passed')
}finally{await app.close()}
