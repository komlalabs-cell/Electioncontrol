import {landing} from "./home.js";
import "@fontsource-variable/dm-sans/index.css";
import "leaflet/dist/leaflet.css";
import "./style.css";
import L from "leaflet";
import QRCode from "qrcode";
import {
  createElement,
  LayoutDashboard,
  MapPin,
  CalendarDays,
  Wallet,
  FolderOpen,
  MessageCircle,
  ChartNoAxesCombined,
  Users,
  Camera,
  Plus,
  Download,
  ChevronRight,
  Menu,
  RefreshCw,
  UserRound,
  LockKeyhole,
  Check,
  Clock,
  MapPinned,
  NotebookText,
  X,
  IndianRupee,
  Send,
  Mic,
  Paperclip,
  GraduationCap,
  House,
  Settings,
  FileText,
  ArrowLeft,
  ArrowRight,
  Printer,
  SwitchCamera,
  Image,
  BookOpen,
} from "lucide";
import {
  apply,
  view,
  sample,
  roles,
  uid,
  today,
  balance,
  cats,
} from "./model.js";
import { quiz } from "./quiz.js";
const icons = {
  Updates: NotebookText,
  Overview: LayoutDashboard,
  Visits: MapPin,
  Calendar: CalendarDays,
  Finance: Wallet,
  Evidence: FolderOpen,
  Messages: MessageCircle,
  Reports: ChartNoAxesCombined,
  Team: Users,
  Capture: Camera,
  Plus,
  Download,
  ChevronRight,
  Menu,
  RefreshCw,
  UserRound,
  LockKeyhole,
  Check,
  Clock,
  MapPinned,
  NotebookText,
  X,
  IndianRupee,
  Send,
  Mic,
  Paperclip,
  Quiz: GraduationCap,
  Home: House,
  Settings,
  FileText,
  ArrowLeft,
  ArrowRight,
  Printer,
  SwitchCamera,
  Image,
  BookOpen,
};
const $ = (s) => document.querySelector(s),
  root = $("#root"),
  modal = $("#modal"),
  esc = (s) =>
    String(s ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#39;");
const ic = (name, n = 19) =>
  name
    ? createElement(icons[name] || FileText, {
        width: n,
        height: n,
        "stroke-width": 1.9,
      }).outerHTML
    : "";
const btn = (a, t, i = "", c = "", id = "") =>
  '<button type=button data-act="' +
  a +
  '" data-id="' +
  esc(id) +
  '" class="' +
  c +
  '" aria-label="' +
  esc(t || i) +
  '">' +
  ic(i) +
  esc(t) +
  "</button>";
const fmt = (n) =>
    "₹" + Number(n).toLocaleString("en-IN", { maximumFractionDigits: 2 }),
  dt = (n, opt = { dateStyle: "medium", timeStyle: "short" }) =>
    new Date(n).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", ...opt }),
  day = (n) =>
    dt(n + "T12:00:00Z", { weekday: "short", day: "numeric", month: "short" }),
  tm = (n) => dt(n, { timeStyle: "short" });
const tag = (t) =>
  '<span class="chip ' +
  (["Approved", "On site", "Closed", "Active"].includes(t)
    ? "green"
    : ["Pending", "Returned", "Proposed", "Local demo"].includes(t)
      ? "orange"
      : "") +
  '">' +
  esc(t) +
  "</span>";
const field = (t, k, y = "text", v = "", attrs = "required") =>
  "<label>" +
  esc(t) +
  '<input name="' +
  k +
  '" type="' +
  y +
  '" value="' +
  esc(v) +
  '" ' +
  attrs +
  "></label>";
const sel = (k, items, v = "") =>
  '<select aria-label="' +
  esc(k) +
  '" name="' +
  k +
  '">' +
  items
    .map((z) => {
      let [id, n] = Array.isArray(z) ? z : [z, z];
      return (
        '<option value="' +
        esc(id) +
        '" ' +
        (v === id ? "selected" : "") +
        ">" +
        esc(n) +
        "</option>"
      );
    })
    .join("") +
  "</select>";
const pick = (t, ...args) => "<label>" + t + sel(...args) + "</label>",
  area = (t, k = "notes") =>
    "<label>" +
    t +
    '<textarea name="' +
    k +
    '" required maxlength=800></textarea></label>';
const blank = (t = "No records yet") => "<div class=empty>" + t + "</div>",
  card = (title, body, right = "") =>
    "<section class=card><div class=split><h2>" +
    title +
    "</h2>" +
    right +
    "</div>" +
    body +
    "</section>";
const line = (name, value) =>
  "<div class=entry><span>" +
  esc(name) +
  "</span><b>" +
  esc(value) +
  "</b></div>";
const entry = (a, id, title, small, pre = "", post = ic("ChevronRight")) =>
  '<button class=entry data-act="' +
  a +
  '" data-id="' +
  esc(id) +
  '">' +
  pre +
  "<span class=grow>" +
  esc(title) +
  "<small>" +
  esc(small) +
  "</small></span>" +
  post +
  "</button>";
const table = (cols, rows) =>
  "<div class=scroll><table><thead><tr>" +
  cols.map((k) => "<th>" + k + "</th>").join("") +
  "</tr></thead><tbody>" +
  rows.join("") +
  "</tbody></table></div>" +
  (!rows.length ? blank() : "");
const tr = (a, id, values) =>
  "<tr " +
  (a ? 'data-act="' + a + '" data-id="' + esc(id) + '"' : "") +
  ">" +
  values.map((v) => "<td>" + v + "</td>").join("") +
  "</tr>";
const stats = (items) =>
  "<div class=stats>" +
  items
    .map(
      ([text, v, i, a]) =>
        '<button data-act="go" data-id="' +
        a +
        '" class=stat><div><span class=ico>' +
        ic(i) +
        "</span>" +
        text +
        "</div><b>" +
        v +
        "</b></button>",
    )
    .join("") +
  "</div>";
let timeout,
  stream,
  rec,
  map,
  secret = "",
  demo = JSON.parse(localStorage.ccDemo || "null") || sample(),
  u = { id: "Admin", name: "Admin", role: "Admin", demo: true },
  d = demo,
  page = "Overview",
  date = today(),
  filter = "",
  agentFilter = "",
  dateFilter = "",
  selected = "",
  fileUrl = "",
  pending = false;
const notify = (t) => {
  clearTimeout(timeout);
  $("#toast").textContent = t;
  timeout = setTimeout(() => ($("#toast").textContent = ""), 4000);
};
function cleanup() {
  stream?.getTracks().forEach((t) => t.stop());
  stream = null;
  if (fileUrl) URL.revokeObjectURL(fileUrl);
  fileUrl = "";
}
modal.onclose = cleanup;
function popup(title, body) {
  cleanup();
  modal.innerHTML =
    "<div class=split><h2>" +
    esc(title) +
    "</h2>" +
    btn("cancel", "", "X", "plain") +
    "</div>" +
    body;
  if (!modal.open) modal.showModal();
  modal.scrollTop = 0;
}
function form(title, type, body, submit = "Save", id = "") {
  popup(
    title,
    '<form data-type="' +
      type +
      '" data-id="' +
      esc(id) +
      '">' +
      body +
      "<button class=hot>" +
      submit +
      "</button></form>",
  );
}
function error(e) {
  if (modal.open) {
    modal.querySelector(".problem")?.remove();
    modal.insertAdjacentHTML(
      "beforeend",
      '<div class="notice problem">' + esc(e.message) + "</div>",
    );
    modal.scrollTop = modal.scrollHeight;
  } else notify(e.message);
}
const owner = () => secret ? u.owner===true : u.role==="Admin",
  admin = () => u.role === "Admin",
  sup = () => admin() || u.role === "Supervisor",
  fin = () => admin() || u.role === "Accountant",
  agent = () => u.role === "Agent",
  read = () => u.role === "Candidate";
const db = new Promise((ok, no) => {
  let r = indexedDB.open("cc-media", 1);
  r.onupgradeneeded = () => r.result.createObjectStore("files");
  r.onsuccess = () => ok(r.result);
  r.onerror = () => no(r.error);
});
async function media(id, b) {
  let s = (await db)
    .transaction("files", b ? "readwrite" : "readonly")
    .objectStore("files");
  return new Promise((ok, no) => {
    let r = b ? s.put(b, id) : s.get(id);
    s.transaction.oncomplete=()=>ok(r.result)
    s.transaction.onabort=()=>no(s.transaction.error||Error('Local storage unavailable'))
    r.onerror=()=>no(r.error)
  });
}
const dataURL = (b) =>
  new Promise((ok, no) => {
    let f = new FileReader();
    f.onload = () => ok(f.result);
    f.onerror = no;
    f.readAsDataURL(b);
  });
async function request(x, key = secret) {
  let r = await fetch("/api/ops", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + key,
    },
    body: JSON.stringify(x),
  });
  if (!r.ok){
    const msg=(await r.json().catch(()=>({}))).error || "Server unavailable"
    if([409,429,502,503,504].includes(r.status))throw new TypeError(msg)
    throw Error(msg)
  }
  return x.type === "read" ? r.blob() : r.json();
}
let queue=[],queueId="",sending=false
async function drain(){
 if(!secret||pending||sending||!navigator.onLine)return
 sending=true
 try{
 while(queue.length){
 let op=queue[0],r=await request(op)
 await media(queueId,queue.slice(1));queue.shift()
 d=r.d
 }
 if(!modal.open&&!document.querySelector('form input:focus,form textarea:focus'))render()
 }catch(e){notify("Sync paused · "+e.message)}
 finally{sending=false}
}
window.addEventListener("online",drain)
setInterval(async()=>{if(!secret||document.hidden||queue.length||sending||pending||modal.open||!["Overview","Calendar","Visits","Messages","Finance","Evidence","Reports","Team"].includes(page))return
try{let r=await request({type:"sync"});if(secret&&!document.querySelector("input:focus,textarea:focus")&&!pending&&!modal.open&&!queue.length&&["Overview","Calendar","Visits","Messages","Finance","Evidence","Reports","Team"].includes(page)&&JSON.stringify(r.d)!==JSON.stringify(d)){d=r.d;render()}}catch{}},20000)
setInterval(()=>{if(queue.length)drain()},30000)
async function save(x, b) {
  if (pending||sending) throw Error("Please wait for the previous change");
  pending = true;
  let code;
  try {
    if (!secret) {
      let next = structuredClone(demo);
      apply(next, u, x);
      if (b) await media(x.id, b);
      localStorage.ccDemo = JSON.stringify(next);
      demo = next;
      d = view(demo, u);
    } else {
      if (b) x.data = (await dataURL(b)).split(",")[1];
      let eligible=['file','note','visit','money','start','finish','chat'].includes(x.type)
      x.op=uid()
      if(x.type==='visit')x.visitId='VIS-'+uid().replaceAll('-','').slice(0,12)
      try{
       if(eligible&&(queue.length||!navigator.onLine))throw new TypeError('Offline')
       let r=await request(x);d=r.d;code=r.code
      }catch(e){
       if(!eligible||!(e instanceof TypeError))throw e
       let next=structuredClone(d);apply(next,u,x)
       if(b)await media(x.id,b)
       await media(queueId,[...queue,x]);queue.push(x);d=next
       modal.close();render();notify('Queued on device · reconnect to sync');return
      }
    }
    modal.close();
    render();
    if (code)
      popup(
        "Private staff access",
        '<p>Send this key securely to the staff member. It is shown once. Rotating it revokes the old key.</p><textarea readonly style="width:100%">' +
          esc(code) +
          "</textarea>",
      );
    else notify(secret ? "Saved to workspace" : "Saved on this device");
  } finally {
    pending = false;
  }
}
const person = (id) => d.staff.find((z) => z.id === id)?.name || id,
  visit = (id) => d.visits.find((z) => z.id === id);
function nav() {
  return [
    "Overview",
    "Visits",
    "Calendar",
    ...(u.role === "Supervisor" ? [] : ["Finance"]),
    "Evidence",
    "Messages",
    "Reports",
    ...(sup() || read() ? ["Team"] : []),
    ...(admin() ? ["Updates"] : []),
  ];
}
function go(p) {
  page = p;
  filter = "";
  agentFilter = "";
  dateFilter = "";
  modal.close();
  render();
  window.scrollTo(0, 0);
}
function head(t, sub = "", actions = "") {
  return (
    '<div class="split heading"><div><h1>' +
    esc(t) +
    "</h1><p>" +
    esc(sub) +
    "</p></div><div class=actions>" +
    actions +
    "</div></div>"
  );
}
const newVisit = () =>
  sup() || agent()
    ? btn("newVisit", agent() ? "Schedule visit" : "New visit", "Plus", "hot")
    : "";
const capture = () =>
  !read() ? btn("capture", "Capture", "Capture", "primary") : "";
const visitRows = (rows) =>
  rows
    .map((v) =>
      entry(
        "visit",
        v.id,
        v.site,
        person(v.agent) + " · " + v.id,
        "<span class=time>" + esc(v.time) + "</span>",
        tag(v.status),
      ),
    )
    .join("") || blank("No visits scheduled");
function reports(rows) {
  return table(
    [
      "Visit",
      "Site / Venue",
      "Agent",
      "Check-in · IST",
      "Photos",
      "Expense claims",
      "Status",
    ],
    rows.map((v) =>
      tr("visit", v.id, [
        esc(v.id),
        "<b>" + esc(v.site) + "</b>",
        esc(person(v.agent)),
        v.start ? dt(v.start) : "—",
        d.files.filter((z) => z.visit === v.id).length,
        fmt(
          d.money
            .filter(
              (z) =>
                z.visit === v.id &&
                cats.includes(z.category) &&
                z.status !== "Returned",
            )
            .reduce((a, r) => a + r.amount, 0),
        ),
        tag(v.status),
      ]),
    ),
  );
}
const dayOf = (n) => new Date(n + 19800000).toISOString().slice(0, 10);
function activity(){
 if(!admin()&&!read())return ''
 return '<br>'+card("Staff activity",table(['Staff','Last sign-in','Last recorded action','On-site minutes today'],d.staff.map(z=>{
 let events=d.audit.filter(r=>r.by===z.id),login=events.find(e=>e.type==='signin'),last=events[0]
 return tr('',z.id,[esc(z.name),login?dt(login.at):'—',last?esc(last.type+' · '+dt(last.at)):'—',Math.floor(d.visits.filter(v=>v.agent===z.id&&v.start&&v.day===today()).reduce((a,v)=>a+Math.max(0,(v.end||Date.now())-v.start),0)/60000)])
 }))+ '<p>Recorded events only. Gaps do not establish inactivity. Duration includes open visits.</p>')}
function overview() {
  let rows = d.visits
      .filter((z) => z.day === today())
      .sort((a, b) => a.time.localeCompare(b.time)),
    b = balance(d.money.filter((z) => dayOf(z.at) === today()));
  return (
    head(
      agent() ? "My day" : "Today’s operations",
      day(today()) + " · " + (agent() ? u.name : "Manipur, India") + " · IST",
      capture() + newVisit(),
    ) +
    stats([
      [
        agent() ? "Visits today" : "Active agents",
        agent()
          ? rows.length
          : d.staff.filter((z) => z.role === "Agent" && z.active).length,
        agent() ? "Visits" : "Team",
        agent() ? "Visits" : "Team",
      ],
      [
        "On site",
        new Set(rows.filter((z) => z.status === "On site").map((z) => z.agent))
          .size,
        "MapPinned",
        "Visits",
      ],
      ...(u.role === "Supervisor"
        ? [
            [
              "Proposed",
              rows.filter((z) => z.status === "Proposed").length,
              "Calendar",
              "Calendar",
            ],
            [
              "Submitted",
              rows.filter((z) => z.status === "Submitted").length,
              "Reports",
              "Reports",
            ],
          ]
        : [
            ["Advanced today", fmt(b.Advance), "Wallet", "Finance"],
            ["Approved expenses", fmt(b.Approved), "IndianRupee", "Finance"],
          ]),
    ]) +
    '<div class=grid style="' +
    (agent() ? "display:flex;flex-direction:column" : "") +
    '">' +
    (agent()
      ? ""
      : card(
          "Site check-ins",
          '<div id=map></div><div class=legend><span><i class=dot></i>Scheduled</span><span><i class=dot style="background:#e76417"></i>Checked in</span></div>',
          tag(secret ? "Visit events" : "Sample locations"),
        )) +
    card(
      "Today’s planner",
      visitRows(rows),
      btn("go", "", "Calendar", "plain", "Calendar"),
    ) +
    "</div>" +
    card(
      "Recent field reports",
      reports(
        d.visits
          .filter((v) => v.start)
          .sort((a, b) => b.start - a.start)
          .slice(0, 5),
      ),
      btn("go", "All reports", "Reports", "plain", "Reports"),
    )
  );
}
function drawMap() {
  if (!$("#map")) return;
  let points = d.visits.filter(
    (v) =>
      v.day === today() &&
      (v.gps || v.coords) &&
      ["Scheduled", "On site"].includes(v.status),
  );
  if (!points.length) {
    $("#map").innerHTML = blank("No location events today");
    return;
  }
  map = L.map("map", { scrollWheelZoom: false, attributionControl: true });
  map.attributionControl.setPrefix(false);
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    referrerPolicy:"strict-origin-when-cross-origin",crossOrigin:true,attribution:
      '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
  }).addTo(map);
  let tilesOK = false;
  map.eachLayer(layer=>layer.on("tileload",({tile})=>{
 let c=document.createElement("canvas");c.width=c.height=32;let ctx=c.getContext("2d")
 try{ctx.drawImage(tile,0,0,32,32);let a=ctx.getImageData(0,0,32,32).data;let yellow=0;for(let i=0;i<a.length;i+=4)if(a[i]>215&&a[i+1]>210&&a[i+2]<85)yellow++;if(yellow>5){tile.style.visibility="hidden";return}}catch{}
 tilesOK=true
 }))
 $("#map").insertAdjacentHTML("afterend",'<details><summary style="cursor:pointer;margin-top:12px">Open site coordinates in Maps</summary>'+points.map(v=>'<a class=entry target=_blank rel=noreferrer href="https://www.google.com/maps/search/?api=1&query='+encodeURIComponent((v.gps||v.coords).slice(0,2).join(','))+'">'+esc(v.site)+'</a>').join('')+'</details>')
  const target=map
  L.control.scale({imperial:false,maxWidth:85}).addTo(map)
  let legend=L.control({position:'topright'})
  legend.onAdd=()=>{let el=L.DomUtil.create('div','north');el.textContent='↑ N · Site positions';return el}
  legend.addTo(map)
  setTimeout(()=>{if(target===map&&!tilesOK){
    legend.getContainer().textContent='↑ N · Pins only · Streets offline'
  }},6000)
  map.fitBounds(
    points.map((v) => (v.gps || v.coords).slice(0, 2)),
    { padding: [45, 60], maxZoom: 14 },
  );
  points.forEach((v, i) =>
    L.marker((v.gps || v.coords).slice(0, 2), {
      icon: L.divIcon({
        className: "pin " + (v.status === "On site" ? "in" : ""),
        iconSize: [32, 32],
        html: String(i + 1),
      }),
    })
      .bindTooltip(esc(v.site.split(" ")[0]),{permanent:points.length<=6,direction:"bottom",offset:[0,14],className:"spot"})
      .on("click", () => detail(v.id))
      .addTo(map),
  );
}
function visits(cal = false) {
  let rows = d.visits
    .filter((z) => (cal ? z.day === date : !filter || z.status === filter))
    .sort((a, b) => (a.day + a.time).localeCompare(b.day + b.time));
  return (
    head(
      cal ? "Calendar" : "Field visits",
      "Open a visit to record attendance, evidence and notes.",
      newVisit(),
    ) +
    (cal
      ? "<div class=split>" +
        btn("week", "", "ArrowLeft", "", "-7") +
        '<input type=date name=day value="' +
        date +
        '">' +
        btn("week", "", "ArrowRight", "", "7") +
        "</div><div class=rail>" +
        Array.from({ length: 7 }, (_, i) => {
          let z = shift(date, i - 3);
          return (
            '<button class="day ' +
            (z === date ? "primary" : "") +
            '" data-act=date data-id="' +
            z +
            '">' +
            day(z).slice(0, 3) +
            "<b>" +
            z.slice(-2) +
            "</b><small>" +
            d.visits.filter((v) => v.day === z).length +
            "</small></button>"
          );
        }).join("") +
        "</div>"
      : tabs(["Proposed", "Scheduled", "On site", "Submitted", "Closed"])) +
    card(
      cal ? day(date) : "Visit register",
      rows
        .map((v) =>
          entry(
            "visit",
            v.id,
            v.site,
            day(v.day) + " · " + v.time + " · " + person(v.agent),
            "<span class=ico>" + ic("Visits") + "</span>",
            tag(v.status),
          ),
        )
        .join("") || blank(),
    )
  );
}
function shift(z, n) {
  let m = new Date(z);
  m.setUTCDate(m.getUTCDate() + n);
  return m.toISOString().slice(0, 10);
}
const tabs = (arr) =>
  "<div class=tabs>" +
  ["", ...arr]
    .map((z) => btn("filter", z || "All", "", z === filter ? "active" : "", z))
    .join("") +
  "</div>";
const fileRow = (r) =>
  entry(
    "open",
    r.id,
    r.kind + " · " + r.source,
    r.agent + " · " + dt(r.at),
    ic("Image"),
  );
function detail(id) {
  let v = visit(id);
  selected = id;
  popup(
    v.site,
    "<p>" +
      esc(id) +
      " · " +
      esc(person(v.agent)) +
      " · " +
      day(v.day) +
      " " +
      v.time +
      "</p>" +
      tag(v.status) +
      "<p>" +
      esc(v.task) +
      "</p>" +
      [
        v.start && line("Checked in", dt(v.start)),
        v.end && line("Checked out", dt(v.end)),
        v.gps &&
          line(
            "Check-in GPS",
            v.gps.slice(0, 2).join(", ") + " ±" + v.gps[2] + "m",
          ),
        v.exit && line("Check-out GPS", v.exit.slice(0, 2).join(", ")),
      ]
        .filter(Boolean)
        .join("") +
      "<p>" +
      esc(v.notes) +
      "</p><div class=tabs>" +
      (v.status === "Proposed" && sup()
        ? btn("schedule", "Approve visit", "Check", "primary", id)
        : "") +
      (sup() || agent()
        ? v.status === "Scheduled"
          ? btn("start", "Check in", "Visits", "hot", id)
          : v.status === "On site"
            ? btn("finish", "Check out & submit", "Check", "primary", id)
            : ""
        : "") +
      (sup() && v.status === "Submitted"
        ? btn("close", "Close report", "Check", "primary", id)
        : "") +
      (!read() ? btn("capture", "Capture", "Capture", "", id) : "") +
      (fin() || agent() ? btn("expense", "Expense", "Plus", "", id) : "") +
      (!read()?btn('note','Note','FileText','',id)+btn('voice','Voice','Mic','',id):'')+'</div>'+ (v.log||[]).map(z=>line(z.by+' · '+dt(z.at),z.text)).join('')+"<h3>Evidence</h3>" +
      (d.files
        .filter((z) => z.visit === id)
        .map(fileRow)
        .join("") || blank("No evidence attached")) +
      d.money
        .filter((z) => z.visit === id)
        .map(moneyRow)
        .join(""),
  );
}
function moneyRow(r) {
  return entry(
    "review",
    r.id,
    r.category + " · " + fmt(r.amount),
    r.agent + " · " + r.vendor + " · " + dt(r.at),
    "",
    tag(r.status),
  );
}
function filters() {
  return (
    "<div class=tabs>" +
    sel("agentFilter", [["", "All agents"], ...agents()], agentFilter) +
    '<input aria-label="Filter by date" type=date name=dateFilter value="' +
    dateFilter +
    '">' +
    btn("go", "Clear", "", "", page) +
    "</div>"
  );
}
const filtered = (arr) =>
  arr.filter(
    (z) =>
      (!agentFilter || z.agent === agentFilter) &&
      (!dateFilter || (z.day || dayOf(z.at)) === dateFilter),
  );
const agents = () =>
  d.staff
    .filter((z) => z.role === "Agent")
    .map((z) => [z.id, z.id + " · " + z.name]);
function moneyStats(rows) {
  let b = balance(rows);
  return (
    stats(
      ["Advance", "Approved", "Pending", "Outstanding"].map((k, i) => [
        k,
        fmt(b[k]),
        ["Wallet", "Check", "Clock", "IndianRupee"][i],
        "Finance",
      ]),
    ) +
    card(
      "Reconciliation",
      line("Returned funds", fmt(b.Return)) +
        line("Unallocated after pending claims", fmt(b.Unallocated)) +
        "<p>Outstanding = advances − approved expenses − funds returned. Negative amounts may require reimbursement.</p>",
    )
  );
}
function finance() {
  let rows = filtered(d.money);
  return (
    head(
      "Finance desk",
      "Record payments made outside the app. Review claims against receipts.",
      (fin() ? btn("advance", "Advance / return", "Wallet") : "") +
        (!read() ? btn("expense", "New expense", "Plus", "hot") : "") +
        btn("export", "CSV", "Download"),
    ) +
    filters() +
    moneyStats(rows) +
    tabs(["Pending", "Approved", "Returned"]) +
    card(
      "Expense ledger",
      rows
        .filter((z) => !filter || z.status === filter)
        .map(moneyRow)
        .join("") || blank(),
    )
  );
}
function team() {
  return (
    head(
      "Team & access",
      "Manage the staff roster and view individual assignments.",
      owner() ? btn("staff", "Create staff", "Plus", "hot") : "",
    ) +
    tabs(roles) +
    "<div class=tiles>" +
    d.staff
      .filter((z) => !filter || z.role === filter)
      .map((z) =>
        card(
          esc(z.name),
          "<p>" +
            esc(z.id + " · " + z.role + " · " + z.area) +
            "</p><small>" +
            esc(z.contact) +
            "</small>" +
            line(
              "Assigned visits",
              d.visits.filter((v) => v.agent === z.id).length,
            ) +
            "<div class=actions>" +
            (owner()
              ? btn(
                  "toggle",
                  z.active ? "Suspend" : "Reactivate",
                  "",
                  "",
                  z.id,
                ) +
                (secret && z.active
                  ? btn("rotate", "Rotate key", "", "", z.id)
                  : "")
              : "") +
            (z.role === "Agent" && sup() && z.active
              ? btn("newVisit", "Assign", "Plus", "primary", z.id)
              : "") +
            "</div>",
          tag(z.active ? "Active" : "Suspended"),
        ),
      )
      .join("") +
    "</div>"
  );
}
function report() {
  let rows = filtered(d.visits),
    m = filtered(d.money);
  return (
    head(
      "Reports",
      "Filter by visit date or transaction date in IST.",
      btn("export", "Visits CSV", "Download") +
        btn("ledger", "Ledger CSV", "Download") +
        btn("print", "Print / PDF", "Printer", "primary"),
    ) +
    filters() +
    card("Visit register", reports(rows)) +
    "<br>" +
    (u.role === "Supervisor"
      ? ""
      : moneyStats(m) +
        "<br>" +
        card(
          "Expense breakdown",
          cats
            .map((c) =>
              line(
                c,
                fmt(
                  m
                    .filter((z) => z.category === c && z.status === "Approved")
                    .reduce((a, z) => a + z.amount, 0),
                ),
              ),
            )
            .join(""),
        )) +
    "<br>" +
    card(
      "Activity log · latest 50",
      d.audit
        .slice(0, 50)
        .map((r) =>
          line(
            r.by + " · " + r.type + " " + r.record + " " + r.status,
            dt(r.at),
          ),
        )
        .join("") || blank(),
    )
  );
}
function chat() {
  return (
    head(
      "Team messages",
      "Shared staff channel · Keep financial documents in Finance.",
    ) +
    card(
      "Operations",
      '<div id=thread style="overflow:auto;height:50dvh">' +
        d.chat
          .map(
            (z) =>
              '<div class="message ' +
              (z.from === u.id ? "mine" : "") +
              '"><small>' +
              esc(person(z.from)) +
              " · " +
              dt(z.at) +
              "</small>" +
              (z.file
                ? btn("open", "Open attachment", "Paperclip", "", z.file)
                : esc(z.body)) +
              "</div>",
          )
          .join("") +
        "</div>" +
        (!read()
          ? '<form class=row data-type=chat><input class=grow required maxlength=1500 name=body placeholder="Message">' +
            btn("attach", "", "Paperclip", "plain") +
            btn("record", "", "Mic", "plain") +
            "<button class=primary aria-label=Send>" +
            ic("Send") +
            "</button></form>"
          : ""),
    )
  );
}
function evidence() {
  return (
    head(
      "Evidence library",
      "Photos, receipts and payment proof organised by visit.",
      capture(),
    ) +
    filters() +
    tabs(["Site", "Receipt", "Payment"]) +
    filtered(d.visits)
      .map((v) => {
        let files = d.files.filter(
          (z) => z.visit === v.id && (!filter || filter === z.kind),
        );
        return files.length
          ? card(
              esc(v.site + " · " + v.id),
              files.map(fileRow).join(""),
              btn("visit", "Visit", "Visits", "plain", v.id),
            ) + "<br>"
          : "";
      })
      .join("") +
    (d.files.some((z) => !z.chat)
      ? ""
      : blank("Open a visit or tap Capture to add evidence."))
  );
}

function render() {
  if (map) {
    map.remove();
    map = null;
  }
  if (!secret) d = view(demo, u);
  let items = nav();
  if (!items.includes(page)) page = "Overview";
  root.innerHTML =
    '<aside><div class=brand><img src=/logo.svg alt=""><div>Constituency<br>Connect<small>OPERATIONS</small></div></div><nav>' +
    items.map((i) => btn("go", i, i, page === i ? "current" : "", i)).join("") +
    "</nav><footer>" +
    btn("go", "Public portal", "Home", "plain", "Home") +
    "<br>" +
    btn("go", "Education quiz", "Quiz", "plain", "Quiz") +
    "<br>V3.3.0 · Komla Labs</footer></aside><main><header><div class=row>" +
    btn("menu", "", "Menu", "mobile") +
    "<strong class=desktop>Constituency Connect &nbsp; / &nbsp; " +
    page +
    "</strong><strong class=mobile>Connect</strong>" +
    tag(secret ? "Private" : "Local demo") +
    "</div><div class=row>" +
    (admin()?btn("storage","","Settings","plain"):"")+btn("sync",queue.length?String(queue.length):"", "RefreshCw", queue.length?"plain":"plain desktop") +
    btn("account", u.role, "UserRound") +
    "</div></header><div class=body>" +(queue.length?'<div class=notice>'+queue.length+' changes awaiting sync. Keep this session open or sign back in to retry.</div>':'')+
    {
      Overview: ()=>overview()+activity(),
      Visits: () => visits(),
      Calendar: () => visits(true),
      Finance: finance,
      Reports: report,
      Team: team,
      Updates: updates,
      Messages: chat,
      Evidence: evidence,
    }[page]() +
    "<div class=foot>" +
    (secret
      ? "Stackwire · " + (queue.length ? queue.length+' pending' : 'No pending uploads')
      : "Demo · Data stays in this browser · Use sample details only") +
    " · v3.3.0</div></div></main><div class=bottom>" +
    [
      "Overview",
      "Visits",
      read() ? "Reports" : "Capture",
      u.role === "Supervisor" ? "Messages" : "Finance",
      "Menu",
    ]
      .map((i) =>
        btn(
          i === "Menu" ? "menu" : i === "Capture" ? "capture" : "go",
          i === "Overview" ? "Today" : i,
          i,
          i === "Capture" ? "snap" : i === page ? "current" : "",
          i,
        ),
      )
      .join("") +
    "</div>";
  drawMap();
  if ($("#thread")) $("#thread").scrollTop = 1e7;
}
function menu() {
  popup(
    "Operations",
    "<div class=tabs>" +
      [...nav(), "Home", "Quiz"]
        .map((i) => btn("go", i, i, page === i ? "primary" : "", i))
        .join("") +
      "</div>" +
      btn("sync", "Refresh", "RefreshCw") +
      btn("account", "Account", "UserRound"),
  );
}
function account() {
  popup(
    "Workspace",
    secret
      ? "<p>Signed in as " +
          esc(u.name) +
          "</p>" +
          btn("logout", "Sign out", "LockKeyhole")
      : "<div class=notice>Local demo · No cloud sync. Use sample data. Photos, messages and changes stay in this browser.</div><h3>Preview a role</h3><div class=tabs>" +
          roles
            .map((i) => btn("role", i, "", i === u.role ? "primary" : "", i))
            .join("") +
          "</div>" +
          btn("login", "Private sign-in", "LockKeyhole", "primary wide") +
          btn("reset", "Reset demo data", "", "wide"),
  );
}
const options = () =>
  d.visits.map((v) => [v.id, v.id + " · " + v.site + " · " + v.agent]);
function requireVisits() {
  if (!d.visits.length) throw Error("Create a visit first");
}
function moneyForm(id, advance) {
  requireVisits();
  form(
    advance ? "Record advance or return" : "New expense",
    "money",
    pick("Visit", "visit", options(), id || selected) +
      pick("Category", "category", advance ? ["Advance", "Return"] : cats) +
      field("Amount (₹)", "amount", "number", "", "required min=.01 step=.01") +
      field(advance ? "Recipient / payer" : "Vendor", "vendor") +
      pick("Payment method", "method", [
        "UPI",
        "Bank transfer",
        "Cash",
        "Card",
      ]) +
      field("Payment reference", "ref", "text", "", "") +
      field(
        "Details · litres, unit price or purpose",
        "detail",
        "text",
        "",
        "",
      ) +
      "<div id=proof></div><p>Save evidence via Capture before filing, or attach it to the visit later.</p>",
    "Submit for review",
  );
  proof();
}
function proof() {
  let list = d.files.filter(
    (z) =>
      z.visit === $("#modal select[name=visit]").value && z.kind !== "Site",
  );
  $("#proof").innerHTML = list
    .map(
      (z) =>
        '<label><input type=checkbox name=proof value="' +
        z.id +
        '"> ' +
        esc(z.kind) +
        " · " +
        dt(z.at) +
        "</label>",
    )
    .join("");
}
function review(id) {
  let r = d.money.find((m) => m.id === id);
  popup(
    "Transaction review",
    line(r.category, fmt(r.amount)) +
      line("Agent", r.agent) +
      line("Visit", r.visit) +
      line("Submitted", dt(r.at)) +
      line("Vendor / recipient", r.vendor) +
      line(r.method, r.ref || "—") +
      line("Details", r.detail || "—") +
      line("Status", r.status) +
      (r.reviewer ? line("Reviewed by", r.reviewer + " · " + r.reason) : "") +
      "<h3>Linked proof</h3>" +
      (d.files
        .filter((z) => r.proof?.includes(z.id))
        .map(fileRow)
        .join("") || "<p>No proof linked</p>") +
      btn("visit", "View visit files", "Evidence", "plain", r.visit) +
      (fin() && r.status === "Pending"
        ? "<div class=tabs>" +
          btn("return", "Return for correction", "", "", id) +
          btn("approve", "Approve", "Check", "primary", id) +
          "</div>"
        : ""),
  );
}
async function gps() {
  if (!navigator.geolocation) return null;
  return new Promise((ok) =>
    navigator.geolocation.getCurrentPosition(
      (p) =>
        ok([
          +p.coords.latitude.toFixed(5),
          +p.coords.longitude.toFixed(5),
          Math.round(p.coords.accuracy),
        ]),
      () => ok(null),
      { timeout: 6500, enableHighAccuracy: true },
    ),
  );
}
const consent =
  "<label><input name=loc type=checkbox> Include current GPS with this event only</label><small>Permission is optional. No background tracking.</small>";
let facing = "environment",
  captureData,
  photo,
  original;
async function camera(id) {
  requireVisits();
  popup(
    "Capture evidence",
    pick("Visit", "visit", options(), id || selected) +
      pick("Evidence type", "kind", ["Site", "Receipt", "Payment"]) +
      consent +
      "<video autoplay muted playsinline id=live></video><div id=camMsg></div><div class=tabs>" +
      btn("snap", "Take photo", "Capture", "hot") +
      btn("flip", "Flip", "SwitchCamera") +
      '</div><label>Receipt or payment upload<input type=file accept="image/jpeg,image/png,image/webp" id=upload></label><small>Site check-ins require the live camera. Screenshots are marked as uploads.</small>',
  );
  let el = $("#live");
  try {
    let st = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: facing }, width: { ideal: 1920 } },
      audio: false,
    });
    if (!el.isConnected || !modal.open) {
      st.getTracks().forEach((t) => t.stop());
      return;
    }
    stream = st;
    el.srcObject = st;
    await el.play();
  } catch {
    if (el.isConnected)
      $("#camMsg").innerHTML =
        "<p>Camera unavailable. Open in Chrome or Safari and allow camera access. You can still upload receipts.</p>";
  }
}
const jpeg = (c) => new Promise((ok) => c.toBlob(ok, "image/jpeg", 0.8));
async function shoot(file) {
  let kind = $("#modal [name=kind]").value,
    id = $("#modal [name=visit]").value,
    loc = $("#modal [name=loc]").checked,
    at = Date.now();
  if (file && kind === "Site")
    throw Error("Choose Receipt or Payment for an uploaded image.");
  let el = file ? await createImageBitmap(file) : $("#live"),
    w = el.videoWidth || el.width,
    h = el.videoHeight || el.height;
  if (!w) throw Error("Allow camera access and wait for the preview.");
  let c = document.createElement("canvas"),
    k = Math.min(1, 1500 / Math.max(w, h));
  c.width = w * k;
  c.height = h * k;
  let ctx = c.getContext("2d");
  ctx.drawImage(el, 0, 0, c.width, c.height);
  cleanup();
  original = await jpeg(c);
  popup("Preparing photo", "<p>Recording evidence…</p>");
  let pos = loc ? await gps() : null;
  if (!modal.open) return;
  let z = visit(id),
    source = file ? "Upload" : "Camera";
  captureData = {
    type: "file",
    id: uid(),
    kind,
    visit: id,
    source,
    captured: at,
    gps: pos,
    mime: "image/jpeg",
  };
  let fs = Math.max(10, Math.floor(c.width / 43)),
    lines = [
      "CONNECT  •  " + z.agent + "  /  " + id + "  /  " + kind,
      dt(at, { dateStyle: "medium", timeStyle: "medium" }) +
        " IST  ·  " +
        source,
      (pos ? pos[0] + ", " + pos[1] + " ±" + pos[2] + "m" : "GPS unavailable") +
        "  ·  " +
        captureData.id.slice(0, 8),
    ];
  ctx.fillStyle = "#032c26dd";
  ctx.fillRect(0, c.height - 5 * fs, c.width, 5 * fs);
  ctx.fillStyle = "white";
  ctx.font = "600 " + fs + "px sans-serif";
  lines.forEach((s, i) =>
    ctx.fillText(s, fs, c.height - (3.65 - i * 1.4) * fs, c.width - 2 * fs),
  );
  photo = await jpeg(c);
  popup(
    "Review evidence",
    '<img alt="Stamped preview" src="' +
      (await dataURL(photo)) +
      '"><p>' +
      esc(z.site) +
      " · " +
      esc(kind) +
      " · " +
      source +
      "</p>" +
      btn("savePhoto", "Save evidence", "Check", "primary wide") +
      btn("capture", "Retake", "Capture", "wide", id),
  );
}
async function attachment(b) {
  if (!b || b.size > 3000000 || !b.size)
    throw Error("Select a non-empty file up to 3 MB");
  let mime = b.type.split(";")[0];
  if (
    !/^(image\/(jpeg|webp|png)|audio\/(mp4|webm|ogg)|video\/(mp4|webm))$/.test(
      mime,
    )
  )
    throw Error("Use JPG, PNG, WebP, MP4 or WebM");
  await save({ type: "file", chat: true, mime, id: uid() }, b);
}
async function openFile(id, source = false) {
  let f = d.files.find((z) => z.id === id),
    b = secret&&!queue.some(x=>x.id===id)
      ? await request({ type: "read", id, source })
      : await media(source ? id + "-source" : id);
  if (!b) throw Error("File unavailable");
  let t = f.mime.split("/")[0];
  popup(f.kind + (source ? " · Unstamped" : ""), "");
  if (!source && !f.chat)
    modal.insertAdjacentHTML(
      "beforeend",
      btn("source", "Unstamped image", "Image", "plain", id),
    );
  fileUrl = URL.createObjectURL(b);
  modal.insertAdjacentHTML(
    "beforeend",
    (t === "image"
      ? '<img src="' + fileUrl + '">'
      : "<" + t + ' controls src="' + fileUrl + '"></' + t + ">") +
      "<p>" +
      esc(f.source) +
      " · Recorded " +
      dt(f.at) +
      ' IST</p><a class=btn download="' +
      id +
      '" href="' +
      fileUrl +
      '">Download</a>',
  );
}
async function record(visitId) {
  stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  let mic = stream;
  rec = new MediaRecorder(mic);
  let chunks = [],
    send = false,
    local = rec;
  local.ondataavailable = (e) => chunks.push(e.data);
  local.onstop = () => {
    mic.getTracks().forEach((t) => t.stop());
    if (send)
      (visitId?save({type:'file',visit:visitId,id:uid(),mime:local.mimeType.split(';')[0],kind:'Voice'},new Blob(chunks,{type:local.mimeType})):attachment(new Blob(chunks, { type: local.mimeType }))).catch(error);
  };
  local.start();
  modal.innerHTML =
    "<h2>Recording voice note</h2><p>Up to 60 seconds</p>" +
    btn("cancel", "Discard", "X") +
    "<button id=sendVoice class=primary>Send voice note</button>";
  modal.showModal();
  $("#sendVoice").onclick = () => {
    send = true;
    local.stop();
  };
  setTimeout(() => {
    if (local.state === "recording") {
      local.stop();
      modal.close();
      notify("Recording timed out");
    }
  }, 60000);
}
function csv(ledger) {
  let rows = ledger ? filtered(d.money) : filtered(d.visits);
  if (!rows.length) throw Error("No matching records");
  let keys = ledger
    ? [
        "id",
        "visit",
        "agent",
        "category",
        "vendor",
        "detail",
        "amount",
        "method",
        "ref",
        "status",
        "at",
        "reviewer",
        "reason",
        "proof",
      ]
    : [
        "id",
        "day",
        "time",
        "site",
        "agent",
        "status",
        "start",
        "end",
        "task",
        "notes",
        "gps",
        "exit",
      ];
  let lines = [
    keys,
    ...rows.map((r) =>
      keys.map((k) =>
        r[k] && ["at", "start", "end"].includes(k) ? dt(r[k]) : r[k],
      ),
    ),
  ];
  let content = lines
    .map((row) =>
      row
        .map(
          (v) =>
            '"' +
            String(v ?? "")
              .replace(/^(\s*[=+@-])/, "'$1")
              .replaceAll('"', '""') +
            '"',
        )
        .join(","),
    )
    .join("\r\n");
  let a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob(["\uFEFF" + content], { type: "text/csv" }),
  );
  a.download = (ledger ? "ledger" : "visits") + "-" + today() + ".csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
const photoField='<label>Cover photo<input type=file accept="image/*" id=cover></label>'
async function act(a, id) {
  switch (a) {
    case "go":
      if (["Home", "Quiz"].includes(id)) {
        location.hash = id;
        location.reload();
        return;
      }
      go(id);
      break;
    case "notice":
      form(
        secret ? "Publish public notice" : "Create demo notice",
        "notice",
        photoField+field("Instagram post or Facebook video URL","social","url","","")+field("Headline", "title", "text", "", "required maxlength=100") +
          area("Update", "body") +
          field(
            "YouTube video ID · optional",
            "video",
            "text",
            "",
            "maxlength=11",
          ) +
          "<div class=notice>" +
          (secret
            ? "This will be visible publicly. Do not include private information."
            : "Demo visible on this browser only.") +
          "</div>",
        secret ? "Publish to web" : "Save preview",
      );
      break;
    case "unpublish":
      if (confirm("Remove this notice from public view?"))
        await save({ type: "unpublish", id });
      break;
    case "qr":
      popup(
        "Public portal",
        '<img style="background:white;max-height:300px" src="' +
          (await QRCode.toDataURL(location.origin + "/#Home")) +
          '"><p>Demo posts remain on this device.</p>',
      );
      break;
    case "storage":popup("Evidence storage",'<p>'+(!secret?'Local demo · This browser only':d.drive?'Drive configured · check archive status below':'Private storage · Drive not configured')+'</p><p>Owner setup in Vercel → Settings → Environment Variables. Use GOOGLE_DRIVE_FOLDER_ID, GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET and GOOGLE_REFRESH_TOKEN. Redeploy after changes. Never paste credentials into a post.</p><p>Signed-in uploads go to private storage first. Drive receives stamped copies. Retry missing archives below.</p>'+d.files.filter(f=>!f.chat).map(f=>line(f.visit+" · "+f.kind,f.driveId?"Archived":"Not archived")+(d.drive&&!f.driveId?btn("archive","Archive now","RefreshCw","",f.id):"")).join(''));break
    case "menu":
      menu();
      break;
    case "cancel":
      modal.close();
      break;
    case "account":
      account();
      break;
    case "profile":{let p=d.profile||{};form('Candidate profile','profile',field('Name','name','text',p.name)+field('Hero headline','title','text',p.title)+field('Message','body','text',p.body)+area('Biography, work and career','about')+photoField,'Save profile');$('#modal textarea').value=p.about||'';break}
    case "note":form('Visit note','note',area('Progress or task update'),'Save note',id);break
    case "voice":await record(id);break
    case "login":
      form(
        "Private workspace",
        "login",
        field("Staff email or phone · optional","contact","text","","")+field("Staff or owner access key", "key", "password") +
          "<p>Session ends on reload. Activity and sign-in times are logged. Location only with permission.</p><a href=/#Ops>Explore local demo</a>",
        "Sign in",
      );
      {const note=document.createElement('p')
      note.className='notice'
      note.textContent='Checking workspace…'
      modal.append(note)
      fetch('/api/status').then(r=>r.json()).then(s=>{
        note.textContent=(s.version?'Stackwire '+s.version:'Stackwire unreachable')+' · '+(s.workspace?'Private workspace connected':s.project?'Owner setup pending':'Project setup pending')+' · '+(s.driveSettings?'Drive settings present':'Drive setup pending')
      }).catch(()=>note.textContent='Connection unavailable')}
      break;
    case "logout":
      location.reload();
      break;
    case "reset":
      if (confirm("Clear local demo records, quiz and files?")) {
        localStorage.clear();
        (await db).close();
        indexedDB.deleteDatabase("cc-media");
        location.reload();
      }
      break;
    case "role":
      u = {
        role: id,
        id:
          id === "Agent"
            ? demo.staff.find((z) => z.active && z.role === "Agent")?.id ||
              "none"
            : id,
        name: id,
        demo: true,
      };
      go("Overview");
      break;
    case "archive":await save({type:"archive",id});break
    case "sync":
      if(queue.length){modal.close();await drain();break}
      if (secret) d = (await request({ type: "sync" })).d;
      else demo = JSON.parse(localStorage.ccDemo || "null") || demo;
      modal.close();
      render();
      notify("Updated");
      break;
    case "filter":
      filter = id;
      render();
      break;
    case "date":
      date = id;
      render();
      break;
    case "week":
      date = shift(date, +id);
      render();
      break;
    case "staff":
      form(
        "Create staff",
        "staff",
        field("Full name", "name") +
          field("Phone or email", "contact") +
          pick("Role", "role", roles, "Agent") +
          field("Locality / team", "area") +
          "<small>" +
          (secret
            ? "A private access key will appear once."
            : "Local sample only · no invitation will be sent.") +
          "</small>",
        "Create staff",
      );
      break;
    case "rotate":
    case "toggle":
      if (
        confirm(
          "Change access for " +
            person(id) +
            "? This revokes any existing key.",
        )
      )
        await save({ type: a, id });
      break;
    case "newVisit": {
      let opts = agents().filter(
        ([k]) => d.staff.find((z) => z.id === k).active,
      );
      if (!opts.length)
        throw Error("Create an active field agent under Team first");
      form(
        "Plan a visit",
        "visit",
        pick("Field agent", "agent", opts, id) +
          field("Site / venue", "site") +
          field("Date (IST)", "day", "date", date) +
          field("Time (IST)", "time", "time", "10:00") +
          area("Instructions", "task"),
        agent() ? "Schedule visit" : "Schedule visit",
      );
      break;
    }
    case "visit":
      detail(id);
      break;
    case "start":
    case "finish":
      form(
        a === "start" ? "Check in" : "Complete visit",
        a,
        "<p>" +
          esc(visit(id).site) +
          "</p>" +
          (a === "finish" ? area("Field notes") : "") +
          consent,
        a === "start" ? "Confirm check-in" : "Check out & submit",
        id,
      );
      break;
    case "schedule":
    case "close":
      await save({ type: a, visit: id });
      break;
    case "capture":
      await camera(id);
      break;
    case "flip": {
      let k = $("#modal select[name=visit]").value,
        t = $("#modal select[name=kind]").value;
      facing = facing === "environment" ? "user" : "environment";
      await camera(k);
      $("#modal select[name=kind]").value = t;
      break;
    }
    case "snap":
      await shoot();
      break;
    case "savePhoto":
      if(!secret||!navigator.onLine)await media(captureData.id + "-source", original);
      if(secret) captureData.original = (await dataURL(original)).split(",")[1];
      await save(captureData, photo);
      break;
    case "source":
      await openFile(id, true);
      break;
    case "open":
      await openFile(id);
      break;
    case "record":
      await record();
      break;
    case "attach":
      popup(
        "Attach media",
        '<p>Shared with the entire team. Maximum 3 MB.</p><input id=attach type=file accept="image/*,video/*,audio/*">',
      );
      break;
    case "advance":
    case "expense":
      moneyForm(id, a === "advance");
      break;
    case "review":
      review(id);
      break;
    case "approve":
      await save({ type: "review", id, status: "Approved" });
      break;
    case "return":
      form(
        "Request correction",
        "return",
        area("Reason", "reason"),
        "Return claim",
        id,
      );
      break;
    case "print":
      window.print();
      break;
    case "ledger":
    case "export":
      csv(a === "ledger" || page === "Finance");
      break;
  }
}
document.addEventListener("click", (e) => {
  let el = e.target.closest("[data-act]");
  if (el) act(el.dataset.act, el.dataset.id).catch(error);
});
document.addEventListener("change", (e) => {
  let z = e.target;
  if (z.id === "upload" && z.files[0]) shoot(z.files[0]).catch(error);
  if (z.id === "attach" && z.files[0]) attachment(z.files[0]).catch(error);
  if (z.name === "visit" && $("#proof")) proof();
  if (!root.contains(z)) return;
  if (z.name === "day" && z.value) date = z.value;
  else if (z.name === "agentFilter") agentFilter = z.value;
  else if (z.name === "dateFilter") dateFilter = z.value;
  else return;
  render();
});
document.addEventListener("submit", async (e) => {
  let el = e.target,
    type = el.dataset.type;
  if (!type) return;
  e.preventDefault();
  let fd = new FormData(el),
    x = { ...Object.fromEntries(fd), type },
    id = el.dataset.id;
  let bt = el.querySelector("button:not([type=button])");
  bt.disabled = true;
  try {
    if(type==="note")x.visit=id
    let picture=$('#cover')?.files[0]
    if(picture){let img=await createImageBitmap(picture),c=document.createElement('canvas'),k=Math.min(1,960/Math.max(img.width,img.height));c.width=img.width*k;c.height=img.height*k;c.getContext('2d').drawImage(img,0,0,c.width,c.height);x.photo=c.toDataURL('image/jpeg',.72)}
    if (type === "login") {
      let r = await request({ type: "signin",contact:x.contact }, x.key.trim());
      secret = x.key.trim();
      u = r.user;
      d = r.d;
      queueId='pending-v1-'+u.id;queue=await media(queueId)||[]
      modal.close()
      go("Overview");drain();
      return;
    }
    if (["start", "finish"].includes(type)) {
      x.visit = id;
      if (x.loc) {
        bt.textContent = "Locating…";
        x.gps = await gps();
        if (!el.isConnected || !modal.open) return;
      }
    }
    if (type === "money") x.proof = fd.getAll("proof");
    if (type === "return")
      Object.assign(x, { type: "review", id, status: "Returned" });
    await save(x);
  } catch (e) {
    error(e);
  } finally {
    bt.disabled = false;
  }
});
function postList(list, edit = false) {
  return (
    list
      ?.map((z) =>
        card(
          esc(z.title),
          "<small>" +
            dt(z.at) +
            '</small><p style="white-space:pre-wrap">' +
            esc(z.body) +
            "</p>" +
            (z.video
              ? '<iframe loading=lazy title="Video update" style="width:100%;aspect-ratio:16/9;border:0" src="https://www.youtube-nocookie.com/embed/' +
                esc(z.video) +
                '" allowfullscreen></iframe>'
              : ""),
          edit ? btn("unpublish", "Unpublish", "", "", z.id) : "",
        ),
      )
      .join("<br>") || blank("No notices published yet.")
  );
}
function updates() {
  return (
    head(
      "Community updates",
      secret
        ? "Published notices are visible to everyone."
        : "Preview changes in the public portal on this device.",
      btn("profile","Edit profile","UserRound")+btn("qr", "QR code") + btn("notice", "New notice", "Plus", "hot"),
    ) + postList(d.notices, true)
  );
}
if (location.hash === "#Quiz")
  quiz({ root, esc, btn, ic, fmt, head, card, tag, notify, QRcode: QRCode });
else if (["#Ops","#Login"].includes(location.hash)){render();if(location.hash==="#Login")act("login")}
else landing(root,esc,demo);
window.addEventListener('hashchange',()=>location.reload());
if ("serviceWorker" in navigator)
  navigator.serviceWorker.register("/sw.js").catch(() => {});
