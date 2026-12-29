const env=process.env
export const ready=()=>['GOOGLE_CLIENT_ID','GOOGLE_CLIENT_SECRET','GOOGLE_REFRESH_TOKEN','GOOGLE_DRIVE_FOLDER_ID'].every(k=>!!env[k])
export async function archive(file,bytes){
if(!ready())return
const r=await fetch('https://oauth2.googleapis.com/token',{method:'POST',body:new URLSearchParams({client_id:env.GOOGLE_CLIENT_ID,client_secret:env.GOOGLE_CLIENT_SECRET,refresh_token:env.GOOGLE_REFRESH_TOKEN,grant_type:'refresh_token'}),signal:AbortSignal.timeout(7000)})
if(!r.ok)throw Error('Drive authentication failed')
const {access_token}=await r.json(),boundary='cc'+file.id
let meta={name:[file.agent,file.visit,file.kind,file.id].join('_')+'.'+file.mime.split('/')[1],parents:[env.GOOGLE_DRIVE_FOLDER_ID],appProperties:{evidence:file.id}}
let upload=await fetch('https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&supportsAllDrives=true',{method:'POST',headers:{Authorization:'Bearer '+access_token,'Content-Type':'multipart/related; boundary='+boundary},body:Buffer.concat([Buffer.from('--'+boundary+'\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n'+JSON.stringify(meta)+'\r\n--'+boundary+'\r\nContent-Type: '+file.mime+'\r\n\r\n'),bytes,Buffer.from('\r\n--'+boundary+'--\r\n')]),signal:AbortSignal.timeout(12000)})
if(!upload.ok)throw Error('Archive unavailable')
return (await upload.json()).id
}
