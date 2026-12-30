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
    method, headers: {'x-api-key':key,...(body?{'content-type':'application/json'}:{}),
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
let checked=0
export async function ensureStore(create=false){
  if(Date.now()-checked<15000)return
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
}
export async function topScores(round){
  const {data}=await sw(route+'?group_key=eq.'+encodeURIComponent(round)+'&order=sort_key.asc&limit=50')
  return data.map(r=>{
    const {alias,n,best,ms}=decode(r).value
    return {alias,n,best,ms}
  })
}
