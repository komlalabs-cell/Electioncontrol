// Offline benchmark. No live endpoints, credentials, email or customer records.
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {gzipSync} from 'node:zlib'
import {buildApp} from '../stackwire/apps/api/dist/app.js'
import {loadConfig} from '../stackwire/apps/api/dist/config.js'
import {signToken} from '../stackwire/apps/api/dist/utils/crypto.js'
import {projectSchemaName} from '../stackwire/apps/api/dist/utils/identifiers.js'
import {recordScore,rank} from './scoring.js'
import quiz from './api/quiz.js'
import ops from './api/ops.js'
assert.equal(process.env.NODE_ENV,'test')
assert(!process.env.DATABASE_URL && !process.env.VERCEL)
const adminSecret=randomUUID(),jwtSecret=randomUUID()
const {app,db}=await buildApp({config:loadConfig({adminSecret,jwtSecret,databaseUrl:undefined}),inMemoryDb:true,logger:false})
try{
const base='https://stackwire-api.vercel.app'
globalThis.fetch=async (u,o={})=>{
 assert(String(u).startsWith(base+'/'))
 const r=await app.inject({url:u.slice(base.length),method:o.method||'GET',headers:o.headers,payload:o.body})
 return new Response(r.body,{status:r.statusCode})
}
const p=(await app.inject({method:'POST',url:'/v1/platform/projects',headers:{'x-admin-secret':adminSecret},payload:{name:'Synthetic weekly quiz'}})).json().project
const owner=randomUUID()
Object.assign(process.env,{STACKWIRE_SERVICE_KEY:p.serviceKey,STACKWIRE_ANON_KEY:p.anonKey,OPERATIONS_OWNER_KEY:owner})
const call=async(body,token='',fn=quiz)=>{
 let status=200
 const value=await fn({method:'POST',headers:{'content-type':'application/json',authorization:'Bearer '+token},body},{setHeader(){},status(s){status=s;return this},json(r){return r}})
 if(status!==200)throw Error(status+' '+value.error)
 return value
}
const cfg={name:'Synthetic',minutes:15,audience:'Open to all',questions:Array.from({length:30},(_,i)=>['Q'+i,'A','B','C','D'])}
await call({type:'publish',cfg},owner)
const {round}=await call({type:'board'})
const table=projectSchemaName(p.id)+'.cc_records_v1'
const t0=performance.now()
await db.query(`INSERT INTO _msb_users(id,project_id,email,password_hash,email_verified,active_session_id)
SELECT gen_random_uuid(),$1,'p'||i||'@example.invalid','no-login',true,gen_random_uuid()::text FROM generate_series(1,50000) i`,[p.id])
await db.query(`INSERT INTO _msb_auth_sessions(id,project_id,user_id,expires_at)
SELECT active_session_id::uuid,project_id,id,NOW()+interval '1 hour' FROM _msb_users WHERE project_id=$1`,[p.id])
const users=(await db.query('SELECT id,email,active_session_id FROM _msb_users WHERE project_id=$1 ORDER BY email',[p.id])).rows
assert.equal(users.length,50000)
console.log('accounts and sessions',users.length)
const expected=[]
for(let j=0;j<users.length;j+=500){
 const rows=[]
 for(let i=j;i<j+500;i++){
  const r={alias:'Player '+String(i).padStart(10,'0'),n:0}
  for(let k=1;k<=3;k++){r.n=k;recordScore(r,1+(i*k)%30,30000+(i*971+k*5471)%220000)}
  expected.push(r)
  rows.push({key:'player-'+round+'-'+users[i].id,sort:rank(r),payload:gzipSync(JSON.stringify(r)).toString('base64')})
 }
 await db.query(`INSERT INTO ${table} (record_key,revision,group_key,sort_key,payload)
 SELECT key,gen_random_uuid()::text,$1,sort,payload FROM jsonb_to_recordset($2::jsonb) AS r(key text,sort text,payload text)`,[round,JSON.stringify(rows)])
}
console.log('150000 score computations, 50000 ranked records, seed seconds',((performance.now()-t0)/1000).toFixed(2))
expected.sort((a,b)=>b.best-a.best||a.ms-b.ms||a.bestAttempt-b.bestAttempt||a.alias.localeCompare(b.alias))
const check=async()=>{
 const board=await call({type:'board'})
 assert.deepEqual(board.rows.map(x=>x.alias),expected.slice(0,50).map(x=>x.alias))
}
await check()
console.log('top 50 ordering verified')
const tokens=users.slice(0,1000).map(u=>signToken({sub:u.id,projectId:p.id,email:u.email,role:'authenticated',sid:u.active_session_id,type:'access'},jwtSecret,'1h'))
const wave=async (name,fn)=>{
 const start=performance.now(),times=[]
 const results=await Promise.allSettled(tokens.map(async(t,i)=>{const result=await fn(t,i);times.push(performance.now()-start);return result}))
 times.sort((a,b)=>a-b)
 const errors=results.filter(x=>x.status==='rejected')
 console.log(name,'completed',times.length,'errors',errors.length,'p50/p95 ms',Math.round(times[499]),Math.round(times[949]),'wall ms',Math.round(performance.now()-start))
 if(errors.length)throw errors[0].reason
 return results.map(x=>x.value)
}
const runs=await wave('start',(t)=>call({type:'start',round},t))
await wave('finish',async(t,i)=>{
 const body={type:'finish',round,id:runs[i].id,answers:runs[i].items.map(q=>q.indexOf('A')-1)}
 const result=await call(body,t)
 assert.equal(result.score,30);assert.equal(result.n,4)
 recordScore(Object.assign(expected.find(x=>x.alias===result.alias),{n:4}),30,result.raw)
})
expected.sort((a,b)=>b.best-a.best||a.ms-b.ms||a.bestAttempt-b.bestAttempt||a.alias.localeCompare(b.alias))
await check()
assert.equal(Number((await db.query('SELECT count(*) FROM '+table+' WHERE group_key=$1',[round])).rows[0].count),50000)
console.log('post-burst rankings and player count verified')
}finally{await app.close()}
