import {get} from '@vercel/blob'
export default async function illustration(req,res){
  // Only public quiz art can be read here. Evidence is in a different prefix.
  const id=req.query?.id
  if(req.method!=='GET'||typeof id!=='string'||!/^([a-f0-9]{64})\.(jpeg|png|webp)$/.test(id))return res.status(404).end()
  try{
    const file=await get('quiz-art/'+id,{access:'private'})
    if(!file)return res.status(404).end()
    const bytes=Buffer.from(await new Response(file.stream).arrayBuffer())
    res.setHeader('Content-Type','image/'+id.split('.')[1])
    res.setHeader('Cache-Control','public, max-age=604800, immutable')
    res.setHeader('Vercel-CDN-Cache-Control','public, max-age=2592000')
    res.setHeader('X-Content-Type-Options','nosniff')
    return res.send(bytes)
  }catch{return res.status(503).end()}
}
