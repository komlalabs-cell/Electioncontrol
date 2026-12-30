import {health,configured,ensureStore} from '../stackwire.js'
export default async function handler(req,res){
  res.setHeader('Cache-Control','no-store')
  const version=await health().catch(()=>null)
  const project=configured()?await ensureStore().then(()=>true,()=>false):false
  res.json({version,project,workspace:project&&!!process.env.BLOB_READ_WRITE_TOKEN&&(process.env.OPERATIONS_OWNER_KEY||'').length>=32,release:'3.4.0'})
}
