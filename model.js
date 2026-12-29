export const roles = [
  "Admin",
  "Supervisor",
  "Accountant",
  "Agent",
  "Candidate",
];
export const cats = [
  "Fuel",
  "Venue hire",
  "Printing",
  "Travel",
  "Staff meals",
  "Office supplies",
  "Equipment",
  "Other",
];
export const uid = () => crypto.randomUUID();
export const today = (n = 0) =>
  new Date(Date.now() + 19800000 + n * 86400000).toISOString().slice(0, 10);
export const empty = () => ({
  staff: [],
  visits: [],
  money: [],
  files: [],
  chat: [],
  audit: [],
});
export function sample() {
  let d = empty();
  let sites = [
    "Khuman Lampak Hall",
    "Singjamei Centre",
    "Uripok Grounds",
    "Sagb​​olband Hall",
    "Heingang Centre",
    "Lamphel Office",
  ].map((s) => s.replace(/[^a-zA-Z ]/g, ""));
  let coords = [
    [24.828, 93.951],
    [24.783, 93.944],
    [24.817, 93.922],
    [24.802, 93.917],
    [24.846, 93.967],
    [24.827, 93.927],
  ];
  d.staff = [
    "N. Devi",
    "T. Singh",
    "R. Sharma",
    "M. Chanu",
    "B. Kumar",
    "S. Devi",
  ].map((name, i) => ({
    id: "A-0" + (17 + i),
    name,
    role: "Agent",
    area: sites[i].split(" ")[0],
    active: true,
  }));
  d.visits = sites.map((site, i) => ({
    id: "VIS-0" + (42 + i),
    site,
    agent: d.staff[i].id,
    day: today(),
    time: ["09:00", "10:30", "12:00", "13:30", "15:00", "16:30"][i],
    status: [
      "On site",
      "Submitted",
      "Scheduled",
      "On site",
      "Proposed",
      "Scheduled",
    ][i],
    coords: coords[i],
    task: "Confirm venue setup and document expenses",
    notes: i === 1 ? "Venue inspection completed." : "",
    start: [0, 1, 3].includes(i) ? Date.now() - 3600000 : 0,
    end: i === 1 ? Date.now() : 0,
  }));
  for (let [i, category, amount, status] of [
    [0, "Advance", 5000],
    [0, "Printing", 500],
    [0, "Venue hire", 1500],
    [0, "Return", 500],
    [0, "Fuel", 1250, "Pending"],
    [1, "Advance", 8000],
    [1, "Travel", 2300],
    [3, "Advance", 10000],
    [3, "Equipment", 4200, "Pending"],
  ])
    d.money.push({
      id: uid(),
      visit: d.visits[i].id,
      agent: d.staff[i].id,
      category,
      amount,
      status: status || "Approved",
      method: "Bank transfer",
      vendor: "Sample entry",
      at: Date.now(),
    });
  d.chat = [
    {
      from: "Admin",
      body: "Please attach the bill and payment reference to each expense.",
      at: Date.now(),
    },
  ];
  return d;
}
export function balance(rows) {
  let b = { Advance: 0, Return: 0, Approved: 0, Pending: 0 };
  for (let r of rows) {
    if (r.status === "Approved")
      b[["Advance", "Return"].includes(r.category) ? r.category : "Approved"] +=
        r.amount;
    else if (r.status === "Pending") b.Pending += r.amount;
  }
  b.Outstanding = b.Advance - b.Return - b.Approved;
  b.Unallocated = b.Outstanding - b.Pending;
  return b;
}
export function view(d, u) {
  let out = structuredClone(d);
  out.staff = out.staff.map(({ token, ...s }) => s);
  if (u.role === "Agent") {
    for (let k of ["visits", "money", "files"])
      out[k] = out[k].filter((v) => v.agent === u.id || v.chat);
    out.staff = out.staff.filter((x) => x.id === u.id);
    out.audit = [];
  }
  if (u.role === "Supervisor") {
    out.money = [];
    out.files = out.files.filter((f) => f.chat || f.kind === "Site" || f.kind==="Voice");
    out.audit = [];
  }
  if (u.role === "Candidate")
    out.staff = out.staff.map(({ contact, ...s }) => s);
  return out;
}
export function apply(d, u, x) {
  let { type, id } = x,
    at = Date.now(),
    a = u.role === "Admin",
    s = a || u.role === "Supervisor",
    f = a || u.role === "Accountant",
    agent = u.role === "Agent";
  function check(v, msg = "Action unavailable for this role or record") {
    if (!v) throw Error(msg);
  }
  function str(v, l = 200) {
    check(
      typeof v === "string" && v.trim().length && v.length <= l,
      "Check required fields and length",
    );
    return v.trim();
  }
  function opt(v, l) {
    return v ? str(v, l) : "";
  }
  let v = d.visits.find((z) => z.id === x.visit),
    own = v && (s || f || (agent && v.agent === u.id)),
    who = d.staff.find(
      (z) => z.id === x.agent && z.active && z.role === "Agent",
    );
  let pos =
    Array.isArray(x.gps) && x.gps.length === 3 && x.gps.every(Number.isFinite)
      ? x.gps
      : null;
  check(u.role !== "Candidate");
  let photo=x.photo||""
  check(!photo||typeof photo==="string"&&/^data:image\/jpeg;base64,[a-zA-Z0-9+/=]+$/.test(photo)&&photo.length<400000,"Use a smaller image")
  switch (type) {
    case "profile":check(a);d.profile={name:str(x.name),title:str(x.title),body:str(x.body,500),about:str(x.about,1500),photo:photo||d.profile?.photo||""};break
    case "note":check(own);v.log??=[];v.log.push({at,by:u.id,text:str(x.notes,1000)});break
    case "signin":break

    case "notice": {
      check(a);
      let video = opt(x.video),social=opt(x.social,500)
      check(!social||/^https:\/\/www\.(instagram\.com\/(p|reel)\/|facebook\.com\/)[a-zA-Z0-9_/?&=.-]+$/.test(social),"Use a public Instagram post or Facebook video URL");
      check(!video || /^[\w-]{11}$/.test(video), "Use a YouTube video ID");
      d.notices ??= [];
      d.notices.unshift({
        id: uid(),
        title: str(x.title, 100),
        body: str(x.body, 1800),
        at,
        video,photo,social,
      });
      break;
    }
    case "unpublish":
      check(a);
      d.notices = (d.notices || []).filter((z) => z.id !== id);
      break;
    case "staff":
      check(a && roles.includes(x.role) && x.role !== "Admin");
      check(
        !d.staff.some(
          (z) =>
            z.contact &&
            z.contact.toLowerCase() === str(x.contact).toLowerCase(),
        ),
        "Contact already registered",
      );
      d.staff.push({
        id: "A-" + String(d.staff.length + 101),
        role: x.role,
        name: str(x.name, 65),
        contact: str(x.contact, 100),
        area: opt(x.area),
        active: true,
      });
      break;
    case "toggle":
    case "rotate": {
      let p = d.staff.find((t) => t.id === id);
      check(p && a);
      if (type === "toggle") p.active = !p.active;
      delete p.token;
      break;
    }
    case "visit":
      check((s || (agent && x.agent === u.id)) && who);
      check(/^\d{4}-\d\d-\d\d$/.test(x.day) && /^\d\d:\d\d$/.test(x.time));
      d.visits.push({
        id: x.visitId && /^VIS-[a-f0-9]{12}$/.test(x.visitId) && !d.visits.some(v=>v.id===x.visitId)?x.visitId:"VIS-" + (101 + d.visits.length),
        site: str(x.site),
        agent: x.agent,
        day: x.day,
        time: x.time,
        task: opt(x.task, 800),
        status: "Scheduled",
      });
      break;
    case "schedule":
      check(s && v?.status === "Proposed");
      v.status = "Scheduled";
      break;
    case "start":
      check(own && !(!s && !agent) && v.status === "Scheduled");
      Object.assign(v, { start: at, gps: pos, status: "On site" });
      break;
    case "finish":
      check(own && (s || agent) && v.status === "On site");
      check(
        d.files.some(
          (z) => z.visit === v.id && z.kind === "Site" && z.source === "Camera",
        ),
        "Capture a site photo first",
      );
      Object.assign(v, {
        end: at,
        exit: pos,
        status: "Submitted",
        notes: str(x.notes, 1500),
      });
      break;
    case "close":
      check(s && v?.status === "Submitted");
      v.status = "Closed";
      break;
    case "money": {
      check(
        own &&
          (f || agent) &&
          [...cats, ...(f ? ["Advance", "Return"] : [])].includes(x.category),
      );
      let amount = Number(x.amount);
      check(
        Number.isFinite(amount) && amount > 0 && amount <= 1e8,
        "Invalid amount",
      );
      check(
        !x.ref ||
          !d.money.some(
            (m) => m.ref && m.ref.toLowerCase() === x.ref.trim().toLowerCase(),
          ),
        "Payment reference already exists",
      );
      let proof = Array.isArray(x.proof) ? x.proof : [];
      check(
        proof.every((i) => d.files.some((z) => z.id === i && z.visit === v.id)),
      );
      d.money.unshift({
        id: uid(),
        at,
        agent: v.agent,
        visit: v.id,
        category: x.category,
        amount: Math.round(amount * 100) / 100,
        method: str(x.method),
        vendor: str(x.vendor),
        ref: opt(x.ref),
        detail: opt(x.detail, 700),
        proof,
        status: "Pending",
        by: u.id,
      });
      break;
    }
    case "review": {
      let r = d.money.find((z) => z.id === id);
      check(
        f &&
          r?.status === "Pending" &&
          ["Approved", "Returned"].includes(x.status),
      );
      check(
        u.demo || r.by !== u.id,
        "Another reviewer must approve this entry",
      );
      r.status = x.status;
      r.reason = x.status === "Returned" ? str(x.reason) : "";
      r.reviewer = u.id;
      r.reviewed = at;
      break;
    }
    case "file":
      check(own || x.chat);
      check(/^[a-f0-9-]{36}$/.test(id) && !d.files.some((z) => z.id === id));
      check(x.chat || ["Site", "Receipt", "Payment","Voice"].includes(x.kind));
      check(!s || a || x.kind === "Voice" || x.kind === "Site" || x.chat);
      d.files.unshift({
        id,
        agent: x.chat ? u.id : v.agent,
        visit: x.chat ? "" : v.id,
        at,
        chat: !!x.chat,
        kind: x.chat ? "Message" : x.kind,
        source: x.source === "Camera" ? "Camera" : "Upload",
        mime: str(x.mime, 70),
        gps: pos,
        captured: Number(x.captured) || at,
      });
      if (x.chat) d.chat.push({ from: u.id, file: id, at });
      break;
    case "chat":
      d.chat.push({ from: u.id, body: str(x.body, 1500), at });
      break;
    default:
      check(false);
  }
  d.audit.unshift({
    op:opt(x.op),
    at,
    by: u.id,
    type,
    record: opt(x.visit || id || x.name || ""),
    status: opt(x.status),
  });
}
