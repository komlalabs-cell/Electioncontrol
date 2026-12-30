import {buildApp} from '../stackwire/apps/api/dist/app.js'
import {loadConfig} from '../stackwire/apps/api/dist/config.js'
import {getDevInbox} from '../stackwire/apps/api/dist/utils/messaging.js'
import {randomUUID} from 'node:crypto'
import assert from 'node:assert/strict'
import {registerHooks} from 'node:module'
assert.equal(process.env.NODE_ENV,'test')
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
let archived=0
import quiz from './api/quiz.js'
import status from './api/status.js'
const adminSecret=randomUUID()
const {app}=await buildApp({config:loadConfig({adminSecret,jwtSecret:randomUUID(),trustedExecution:false}),inMemoryDb:true,logger:false})
const base='https://stackwire-api.vercel.app'
const orig=global.fetch
globalThis.fetch=async(u,o={})=>{
 if(u==='https://oauth2.googleapis.com/token')return Response.json({access_token:'test'})
 if(String(u).startsWith('https://www.googleapis.com/upload/drive/')){
  assert(o.body.includes('test-folder')&&o.body.includes('stamped'))
  archived++
  return Response.json({id:'test-drive'})
 }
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
Object.assign(process.env,{GOOGLE_CLIENT_ID:'test',GOOGLE_CLIENT_SECRET:'test',GOOGLE_REFRESH_TOKEN:'test',GOOGLE_DRIVE_FOLDER_ID:'test-folder'})
const evidence={type:'file',visit:visit.visitId,id:randomUUID(),op:randomUUID(),mime:'image/jpeg',kind:'Site',source:'Camera',original:Buffer.from('source').toString('base64'),data:Buffer.from('stamped').toString('base64')}
await call(ops,{...evidence},agents.Agent)
await call(ops,{...evidence},agents.Agent)
assert.equal(archived,1)
assert.equal(media.size,2)
assert.equal((await call(ops,{type:'sync'},owner)).d.files[0].driveId,'test-drive')
assert.equal((await call(quiz,{type:'board'})).rows.length,1)
console.log('roles, replay, storage and archive OK')
}finally{await app.close()}
