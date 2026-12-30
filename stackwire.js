import {AsyncLocalStorage} from 'node:async_hooks'
import {createHmac} from 'node:crypto'
const clients=new AsyncLocalStorage()
export function relay(req,fn){
  const ip=process.env.VERCEL?String(req.headers['x-vercel-forwarded-for']||req.headers['x-forwarded-for']||'').split(',')[0].trim():req.socket?.remoteAddress
  if(!ip||!process.env.STACKWIRE_SERVICE_KEY)return fn()
  const sign=value=>createHmac('sha256',process.env.STACKWIRE_SERVICE_KEY).update(value).digest('hex')
  const value=sign('ip:'+ip)+'.'+Date.now()
  return clients.run(value+'.'+sign('sw-client:'+value),fn)
}
import { randomUUID } from 'node:crypto'
import { gzipSync, gunzipSync } from 'node:zlib'

const endpoint = 'https://stackwire-api.vercel.app'
export const configured = () => Boolean(process.env.STACKWIRE_SERVICE_KEY && process.env.STACKWIRE_ANON_KEY)
export function problem(status, message) {
  return Object.assign(new Error(message), {status, safe: true})
}
export async function sw(path, body, {method = body ? 'POST' : 'GET', auth = false, token} = {}) {
  const key = auth ? process.env.STACKWIRE_ANON_KEY : process.env.STACKWIRE_SERVICE_KEY
  if(!key) throw problem(503,'Stackwire setup pending')
  const r = await fetch(endpoint + '/v1/' + path, {
    method, headers: {'x-api-key':key,...(clients.getStore()?{'x-sw-client':clients.getStore()}:{}),...(body?{'content-type':'application/json'}:{}),
      ...(token?{Authorization:'Bearer '+token}:{})},
    body:body?JSON.stringify(body):undefined, redirect:'error',cache:'no-store',signal:AbortSignal.timeout(9000)
  })
  if(!r.ok) {
    if(r.status===429)throw problem(429,'Too many requests. Wait before retrying.')
    if(r.status===409)throw problem(409,'A record changed. Refresh and retry.')
    if(auth && r.status<500)throw problem(401,'Check the code or sign in again.')
    throw problem(503,auth?'Authentication provider unavailable':'Stackwire unavailable. Check project access.')
  }
  return r.json()
}
export async function health(){
  const r=await fetch(endpoint+'/health',{signal:AbortSignal.timeout(5000),cache:'no-store'})
  if(!r.ok)throw Error()
  const h=await r.json()
  return h.status==='ok'?h.version:null
}
const table='cc_records_v1'
const route='rest/'+table
let checked=0,checking
export async function ensureStore(create=false){
  if(create)return checkStore(true)
  if(!checking)checking=checkStore(false).finally(()=>{checking=null})
  return checking
}
async function checkStore(create){
  if(!create&&Date.now()-checked<15000)return
  const policies=async()=> (await sw('policies')).policies.find(p=>p.table===table)
  let p=await policies()
  if(!p && create){
    await sw('tables',{name:table,access:'private',columns:[
      {name:'record_key',type:'text',nullable:false,unique:true},
      {name:'revision',type:'text',nullable:false},
      {name:'group_key',type:'text',nullable:false},
      {name:'sort_key',type:'text',nullable:false},
      {name:'payload',type:'text',nullable:false}
    ]})
    p=await policies()
  }
  if(!p || !['selectRule','insertRule','updateRule','deleteRule'].every(k=>p[k]==='service_only'))
    throw problem(503,'Owner setup required. Check private table permissions.')
  if(create)await sw('tables/'+table+'/indexes',{columns:['group_key','sort_key']})
  checked=Date.now()
}
const decode=r=>({revision:r.revision,value:JSON.parse(gunzipSync(Buffer.from(r.payload,'base64'),{maxOutputLength:12000000}).toString())})
export async function readRecord(key){
  const {data}=await sw(route+'?record_key=eq.'+encodeURIComponent(key)+'&limit=1')
  return data.length?decode(data[0]):null
}
export async function writeRecord(key,previous,value,group='internal',sort='none'){
  const raw=Buffer.from(JSON.stringify(value))
  const payload=gzipSync(raw).toString('base64')
  if(payload.length>950000||raw.length>12000000)throw problem(413,'Record limit reached. Reduce image sizes or archive records.')
  const revision=randomUUID()
  const row={revision,group_key:group,sort_key:sort,payload}
  const {data}=previous
    ?await sw(route+'?record_key=eq.'+encodeURIComponent(key)+'&revision=eq.'+previous.revision,row,{method:'PATCH'})
    :await sw(route,{...row,record_key:key})
  if(data.length!==1||data[0].revision!==revision)throw problem(409,'Record changed. Please refresh.')
  return revision
}
export async function topScores(round){
  const {data}=await sw(route+'?group_key=eq.'+encodeURIComponent(round)+'&order=sort_key.asc&limit=50')
  return data.map(r=>{
    const {alias,n,best,ms,bestAttempt}=decode(r).value
    return {alias,n,best,ms,bestAttempt}
  })
}

// Append one private operation plus its audit entry in one INSERT. Uniqueness of
// the next sequence serializes competing updates. Old workspace is read-only.
import {empty} from './model.js'
const sequence=n=>'ops-'+String(n).padStart(14,'0')
const prepend=new Set(['files','money','notices'])
const lists=['staff','visits','money','files','notices']
let snapshot
function changes(before,after){
  const patch={event:after.audit[0],items:[]}
  if(after.chat.length>before.chat.length)patch.chat=after.chat.at(-1)
  if(JSON.stringify(before.profile)!==JSON.stringify(after.profile))patch.profile=after.profile
  for(const name of lists){
    const old=new Map((before[name]||[]).map(v=>[v.id,v]))
    for(const v of after[name]||[]){
      if(JSON.stringify(old.get(v.id))!==JSON.stringify(v))patch.items.push([name,v])
      old.delete(v.id)
    }
    for(const id of old.keys())patch.items.push([name,null,id])
  }
  return patch
}
function merge(d,patch){
  d.audit.unshift(patch.event)
  if(patch.chat)d.chat.push(patch.chat)
  if(patch.profile)d.profile=patch.profile
  for(const [name,item,id] of patch.items){
    if(!lists.includes(name))throw problem(503,'Unexpected record type')
    const list=d[name]??=[]
    const i=list.findIndex(x=>x.id===(item?.id||id))
    if(!item){if(i>=0)list.splice(i,1)}
    else if(i>=0)list[i]=item
    else if(prepend.has(name))list.unshift(item)
    else list.push(item)
  }
}
export async function readWorkspace(){
  const head=(await sw(route+'?group_key=eq.operations&order=sort_key.desc&limit=1&select=sort_key,revision')).data[0]
  if(!head){snapshot=null;return readRecord('workspace')}
  const n=Number(head.sort_key.slice(4))
  if(snapshot?.n===n&&snapshot.revision===head.revision)return snapshot
  // Recheck the cached boundary before replaying a suffix (e.g. after restore).
  let base=snapshot
  if(base&&(base.n>=n||(await readRecord(sequence(base.n)))?.revision!==base.revision))base=null
  let cursor=base?.n||0
  const d=structuredClone(base?.value||(await readRecord('workspace'))?.value||empty())
  let last
  while(cursor<n){
    const limit=Math.min(100,n-cursor)
    const {data}=await sw(route+'?group_key=eq.operations&sort_key=gt.'+sequence(cursor)+'&order=sort_key.asc&limit='+limit)
    if(!data.length)throw problem(503,'Workspace needs reconciliation.')
    for(const row of data){
      if(row.sort_key!==sequence(++cursor))throw problem(503,'Incomplete history.')
      merge(d,decode(row).value)
      last=row.revision
    }
  }
  if(last!==head.revision)throw problem(409,'Workspace changed, refresh.')
  return snapshot={n,value:d,revision:last}
}
export async function commitWorkspace(previous,d){
  const key=sequence((previous?.n||0)+1)
  const revision=await writeRecord(key,null,changes(previous?.value||empty(),d),'operations',key)
  snapshot={n:(previous?.n||0)+1,value:d,revision}
}
