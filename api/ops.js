import {archive,ready} from "../drive.js";
import { put, get } from "@vercel/blob";
import { randomBytes, createHash, timingSafeEqual } from "node:crypto";
import { empty, apply, view } from "../model.js";
const digest = (x) => createHash("sha256").update(x).digest();
const path = "operations/v1.json";
export default async function handler(req, res) {
  res.setHeader("Cache-Control", "private, no-store");
  let fail = (s, error) => res.status(s).json({ error });
  if (req.method !== "POST") return fail(405, "POST only");
  let key = process.env.OPERATIONS_OWNER_KEY;
  if (!key || key.length < 32 || !process.env.BLOB_READ_WRITE_TOKEN)
    return fail(
      503,
      "Private access requires owner setup in Vercel. Use the local demo to preview.",
    );
  if (req.body?.type === "public") {
    try {
      let b = await get(path, { access: "private", useCache: false });
      let state=b?await new Response(b.stream).json():{};let entries=state.notices;
      return res.json({ notices: entries || [], profile:state.profile });
    } catch {
      return fail(503, "Not available");
    }
  }
  let auth = req.headers.authorization || "";
  if (!/^Bearer [!-~]{32,160}$/.test(auth)) return fail(401, "Invalid key");
  let secret = auth.slice(7),
    owner = timingSafeEqual(digest(key), digest(secret));
  try {
    let obj = await get(path, { access: "private", useCache: false });
    let d = obj ? await new Response(obj.stream).json() : empty();
    let u = owner
      ? { id: "Admin", role: "Admin", name: "Owner" }
      : d.staff.find(
          (z) => z.active && z.token === digest(secret).toString("hex"),
        );
    if (!u) return fail(401, "Invalid or expired key");
    let x = req.body,
      code;
    if (x.type === "read") {
      if (!view(d, u).files.some((z) => z.id === x.id))
        return fail(403, "Restricted");
      let b = await get("media/" + x.id + (x.source ? "-source" : ""), {
        access: "private",
        useCache: false,
      });
      if (!b) return fail(404, "Missing document");
      res.setHeader("Content-Type", b.blob.contentType);
      return res.send(Buffer.from(await new Response(b.stream).arrayBuffer()));
    }
    if(x.type==='signin'&&!owner&&x.contact&&u.contact.toLowerCase()!==x.contact.trim().toLowerCase())return fail(401,'Contact mismatch')
    if(x.type==='signin'&&u.role==='Candidate')x.type='sync'
    if(x.op&&d.audit.some(z=>z.op===x.op&&z.by===u.id))x.type='sync'
    if(x.type==='archive'){
      let file=d.files.find(f=>f.id===x.id&&!f.chat)
      if(!owner||!file||file.driveId||!ready())return fail(400,'Check Drive settings or archive status')
      let blob=await get('media/'+x.id,{access:'private',useCache:false})
      file.driveId=await archive(file,Buffer.from(await new Response(blob.stream).arrayBuffer()))
    }
    if (x.type !== "sync") {
      try {
        if(x.type!=="archive")apply(d,u,x);
      } catch (e) {
        return fail(400, e.message);
      }
      if (["staff", "rotate"].includes(x.type)) {
        code = randomBytes(32).toString("hex");
        let p =
          x.type === "staff"
            ? d.staff.at(-1)
            : d.staff.find((z) => z.id === x.id);
        p.token = digest(code).toString("hex");
      }
      if (x.type === "file") {
        if (
          !/^(image\/(jpeg|webp|png)|audio\/(mp4|webm|ogg)|video\/(mp4|webm))$/.test(
            x.mime,
          )
        )
          return fail(400, "Unsupported file");
        let body = Buffer.from(x.data, "base64");
        async function storeOnce(k,bytes,opts){
          try{await put(k,bytes,opts)}catch(e){let old=await get(k,{access:'private',useCache:false});if(!old||!digest(bytes).equals(digest(Buffer.from(await new Response(old.stream).arrayBuffer()))))throw e}
        }
        if (body.length > 3000000) return fail(413, "Maximum 3 MB");
        if (x.original)
          await storeOnce(
            "media/" + x.id + "-source",
            Buffer.from(x.original, "base64"),
            {
              access: "private",
              contentType: "image/jpeg",
              addRandomSuffix: false,
            },
          );
        await storeOnce("media/" + x.id, body, {
          access: "private",
          contentType: x.mime,
          addRandomSuffix: false,
        });
        if(!x.chat&&ready())try{d.files[0].driveId=await archive(d.files[0],body)}catch{d.files[0].driveId=null}
      }
      await put(path, JSON.stringify(d), {
        access: "private",
        contentType: "application/json",
        addRandomSuffix: false,
        ...(obj ? { ifMatch: obj.blob.etag } : {}),
      });
    }
    return res.json({
      d: {...view(d,u),drive:owner&&ready()},
      user: { id: u.id, name: u.name, role: u.role },
      code,
    });
  } catch (e) {
    return fail(
      409,
      "Storage unavailable or changed. Refresh before retrying.",
    );
  }
}
