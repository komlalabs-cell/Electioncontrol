import {recordScore} from './scoring.js'
import {onlineQuiz} from "./online.js"
const questions = [
  ["What is the capital of Manipur?", "Imphal", "Aizawl", "Shillong", "Kohima"],
  [
    "Which lake is known for its floating phumdis?",
    "Loktak",
    "Dal",
    "Chilika",
    "Wular",
  ],
  [
    "In which year did Manipur attain full statehood?",
    "1972",
    "1949",
    "1956",
    "1987",
  ],
  [
    "Which animal is known as the dancing deer of Manipur?",
    "Sangai",
    "Chital",
    "Sambar",
    "Hog deer",
  ],
  [
    "What is the traditional Manipuri form of polo called?",
    "Sagol Kangjei",
    "Kho Kho",
    "Kabaddi",
    "Hockey",
  ],
  ["Which city is home to Kangla Fort?", "Imphal", "Chennai", "Agra", "Delhi"],
  [
    "Which national park protects the Sangai in Manipur?",
    "Keibul Lamjao",
    "Kaziranga",
    "Gir",
    "Ranthambore",
  ],
  [
    "Which country borders Manipur to the east?",
    "Myanmar",
    "Bhutan",
    "Nepal",
    "Thailand",
  ],
  ["What is the capital of India?", "New Delhi", "Mumbai", "Jaipur", "Lucknow"],
  [
    "How many spokes are on the Ashoka Chakra on the Indian flag?",
    "24",
    "12",
    "20",
    "32",
  ],
  [
    "Which ocean lies south of India?",
    "Indian",
    "Arctic",
    "Atlantic",
    "Pacific",
  ],
  ["Which is the largest planet?", "Jupiter", "Saturn", "Earth", "Venus"],
  ["How many minutes are in three hours?", "180", "160", "240", "120"],
  [
    "Which gas do plants absorb during photosynthesis?",
    "Carbon dioxide",
    "Helium",
    "Oxygen",
    "Hydrogen",
  ],
  ["What is the chemical symbol for gold?", "Au", "Ag", "Fe", "Cu"],
  ["What is the square root of 144?", "12", "14", "16", "18"],
  ["Which planet is closest to the Sun?", "Mercury", "Venus", "Mars", "Earth"],
  ["How many sides does a hexagon have?", "6", "5", "7", "8"],
  [
    "Which organ pumps blood through the body?",
    "Heart",
    "Liver",
    "Lung",
    "Kidney",
  ],
  ["How many grams are in one kilogram?", "1000", "100", "10", "10000"],
];
const shuffle = (arr) => {
  let a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    let j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};
export async function quiz({ media, root, esc, card, QRcode, notify }) {
  const draft=await media('quiz-draft-v34').catch(()=>null)||JSON.parse(localStorage.clubCfg||'null')
  let cfg = draft || {
      name: "Sunday knowledge quiz",
      minutes: 5,
      questions,
    },
    scores = JSON.parse(localStorage.clubRanks34 || "{}"),
    run = JSON.parse(localStorage.clubRun34 || "null"),
    timer;
  let b = (a, t, c = "") =>
    '<button class="' + c + '" data-q="' + a + '">' + esc(t) + "</button>";
  let shell = (s) =>
    (root.innerHTML =
      '<div class="body reading"><div class="split heading"><h2>Manipur Quiz Club</h2><a href="/" class=btn>Home</a></div>' +
      s +
      "<div class=foot>Manipur Quiz Club · Practice scores stay on this device · v3.4.0</div></div>");
  const stamp = (n) => (n / 1000).toFixed(3) + " s",
    save = () => {
      localStorage.clubRanks34 = JSON.stringify(scores);
      localStorage.clubRun34 = JSON.stringify(run);
    };
  function home() {
    shell(
      "<div class=banner><h2>" +
        esc(cfg.name) +
        "</h2><p>" +
        cfg.questions.length +
        " questions · " +
        cfg.minutes +
        " minutes · "+esc(cfg.audience||"Open to all")+"</p>" +
        b("online","Online quiz & leaderboard","hot")+b("join", "Local practice") +
        "</div><div class=tabs>" +
        b("studio", "Quiz studio") + b("check","Roster check")+
        b("qr", "Show QR") +
        "</div>" +
        '<details><summary>Owner · Publish saved draft</summary><p>Save the quiz in Quiz studio first. Publishing starts a new open round. Quiz images will be public. Use PNG, JPEG or WebP up to 100 KB.</p><label>Owner access key<input id=quizOwner type=password autocomplete=off></label>'+b('publishOnline','Publish online','primary')+'</details>'+
        card(
          "Local leaderboard",
          Object.values(scores).filter(x=>x.bestAttempt)
            .sort((a, b) => b.best - a.best || a.ms - b.ms || a.bestAttempt - b.bestAttempt)
            .map(
              (r, i) =>
                "<div class=entry><strong>" +
                (i + 1) +
                ". " +
                esc(r.alias) +
                "</strong><span>" +
                r.best +
                "/" +
                cfg.questions.length +
                " · " +
                r.n +
                " attempts · " +
                stamp(r.ms) +
                "</span></div>",
            )
            .join("") || "<p>Play to record the first result.</p>",
        ),
    );
  }
  function step() {
    clearInterval(timer);
    let q = cfg.questions[run.order[run.i]];
    shell(
      card(
        "Question " + (run.i + 1) + " / " + run.order.length,
        "<div class=split><span>Attempt " +
          scores[run.key].n +
          '</span><b id=clock></b></div><progress max="' +
          run.order.length +
          '" value="' +
          (run.i + 1) +
          '"></progress>' +
          (q[5]
            ? '<img alt="Question illustration" src="' + esc(q[5]) + '">'
            : "") +
          "<h2>" +
          esc(q[0]) +
          "</h2>" +
          shuffle([1, 2, 3, 4])
            .map((k) => b("ans" + k, q[k], "entry"))
            .join("") +
          b("end", "End attempt"),
      ),
    );
    function tick() {
      let remain = cfg.minutes * 60000 - (Date.now() - run.start);
      if (remain <= 0) return end();
      document.querySelector("#clock").textContent = stamp(remain);
    }
    timer = setInterval(tick, 70);
    tick();
  }
  function end() {
    clearInterval(timer);
    let r = scores[run.key];
    recordScore(r,run.score,Math.min(cfg.minutes*60000, Math.max(0,Date.now()-run.start)));
    let score = run.score;
    run = null;
    save();
    shell(
      card(
        "Quiz result",
        "<h1>" +
          score +
          " / " +
          cfg.questions.length +
          "</h1><p>" +
          esc(r.alias) +
          " · Best " +
          r.best +
          " · Attempts " +
          r.n +
          " · Best adjusted time " +
          stamp(r.ms) +
          "</p><div class=tabs>" +
          b("home", "Leaderboard", "primary") +
          b("certificate", "Print certificate") +
          "</div>",
      ),
    );
  }
  const online=onlineQuiz({shell,esc,card,b,home,notify,draft})
  root.onclick = async (e) => {
    let a = e.target.closest("[data-q]")?.dataset.q;
    if (!a || await online(a)) return;
    if (a === "home") home();
    if (a === "join")
      shell(
        card(
          "Choose a local profile",
          '<input id=alias maxlength=24 placeholder="Display name" value="' +
            esc(localStorage.clubName) +
            '"><p>Highest score wins, then fastest adjusted time. Add 15% of the current time per previous attempt. Your best result is kept. Starting again adds an attempt even if you leave. The timer continues on reload.</p><div class=tabs>' +
            b("start", "Start timed quiz", "hot") +
            b("home", "Back") +
            "</div>",
        ),
      );
    if (a === "start") {
      if(cfg.audience&&cfg.audience!=='Open to all'&&!confirm("Audience: "+cfg.audience+". Confirm you are eligible."))return
      let alias = document.querySelector("#alias").value.trim();
      if (!alias) return notify("Enter a display name");
      localStorage.clubName = alias;
      let key = "user:" + alias.toLowerCase();
      scores[key] ??= { alias, n: 0, best: 0, ms: 0 };
      scores[key].n++;
      run = {
        order: shuffle(cfg.questions.map((_, i) => i)),
        score: 0,
        start: Date.now(),
        key,
        i: 0,
      };
      save();
      step();
    }
    if (a.startsWith("ans") && run) {
      if (Date.now() - run.start >= cfg.minutes * 60000) return end();
      if (a === "ans1") run.score++;
      run.i++;
      if (run.i === run.order.length) end();
      else {
        save();
        step();
      }
    }
    if (a === "end" && confirm("End now? This attempt counts.")) end();
    if (a === "certificate") {
      shell(
        card(
          "Certificate of participation",
          "<p>Manipur Quiz Club · Local practice</p><h1>" +
            esc(localStorage.clubName) +
            "</h1><p>" +
            esc(cfg.name) +
            " · " +
            new Date().toLocaleDateString() +
            "</p>" +
            b("home", "Back"),
        ),
      );
      window.print();
    }
    if (a === "qr")
      shell(
        card(
          "Scan to play",
          '<img style="object-fit:contain" src="' +
            (await QRcode.toDataURL(location.href)) +
            '"><p>Open this link to join the online quiz. Practice results stay on each device.</p>' +
            b("home", "Back"),
        ),
      );
    if(a==='check'){
shell(card('Opt-in roster check','<p>Local validation only. Export one contact per line from Excel as a CSV or TXT. Use only consenting participants. No registration or invitations are sent.</p><input id="roster" type="file" accept=".csv,.txt"><p id="summary"></p>'+b('home','Back')))
document.querySelector('#roster').onchange=async e=>{
let f=e.target.files[0],summary=document.querySelector('#summary')
if(!f||f.size>8000000)return summary.textContent="Select up to 8 MB"
let lines=(await f.text()).split(/\r?\n/).filter(s=>s.trim()),seen=new Set(),bad=0,dupes=0
for(let v of lines){v=v.trim().toLowerCase();if(!/^[^,\s@]+@[^,\s@]+\.[^,\s@]+$/.test(v)){v=v.replace(/[ +()-]/g,'').replace(/^91(?=\d{10}$)/,'');if(!/^\d{10}$/.test(v)){bad++;continue}}if(seen.has(v))dupes++;seen.add(v)}
summary.textContent=lines.length+' rows · '+seen.size+' unique · '+dupes+' duplicates · '+bad+' invalid'
}
}
if (a === "studio") {
      let qs = structuredClone(cfg.questions);
      shell(
        card(
          "Quiz studio · local draft",
          '<label>Quiz title<input id=name maxlength=80 value="' +
            esc(cfg.name) +
            '"></label><label>Minutes<input type=number min=1 max=60 id=minutes value="' +
            cfg.minutes +
            '"></label><div class=tabs>' +
            '<label>Audience<select id=audience>'+['Open to all','Students','College students'].map(o=>'<option '+(cfg.audience===o?'selected':'')+'>'+o+'</option>').join('')+'</select></label>'+b("template", "Download JSON") +
            '<input type=file id=import accept=".json"></div><p>Import 10–50 rows of [question, correct answer, option, option, option, optional image]. All choices shuffle on play.</p><div id=ed></div><div class=tabs>' +
            b("add", "Add question") +
            b("publish", "Save & reset scores", "primary") +
            b("home", "Cancel") +
            "</div>",
        ),
      );
      let ed = document.querySelector("#ed");
      function draw() {
        ed.innerHTML = qs
          .map(
            (q, i) =>
              "<details><summary class=entry>" +
              esc(i + 1 + ". " + q[0]) +
              "</summary>" +
              ["Question", "Correct", "Choice 2", "Choice 3", "Choice 4"]
                .map(
                  (t, j) =>
                    "<label>" +
                    t +
                    '<input data-i="' +
                    i +
                    '" data-j="' +
                    j +
                    '" value="' +
                    esc(q[j]) +
                    '"></label>',
                )
                .join("") +
              '<label>Image ≤ 100 KB<input data-img="' +
              i +
              '" type=file accept="image/png,image/jpeg,image/webp"></label><button data-remove="' +
              i +
              '">Remove</button></details>',
          )
          .join("");
      }
      draw();
      ed.oninput = (e) => {
        let { i, j } = e.target.dataset;
        if (i != null) qs[i][j] = e.target.value;
      };
      ed.onchange = (e) => {
        let i = e.target.dataset.img,
          f = e.target.files?.[0];
        if (f && i != null) {
          if (f.size > 100000) return notify("Image too large");
          let r = new FileReader();
          r.onload = () => (qs[i][5] = r.result);
          r.readAsDataURL(f);
        }
      };
      ed.onclick = (e) => {
        if (e.target.dataset.remove != null) {
          qs.splice(+e.target.dataset.remove, 1);
          draw();
        }
      };
      let valid = (q) =>
        Array.isArray(q) &&
        q.length >= 10 &&
        q.length <= 50 &&
        q.every(
          (v) =>
            Array.isArray(v) &&
            [5, 6].includes(v.length) &&
            v
              .slice(0, 5)
              .every(
                (s) => typeof s === "string" && s.trim() && s.length < 500,
              ) &&
            new Set(v.slice(1, 5)).size === 4 &&
            (!v[5] ||
              (typeof v[5] === "string" &&
                /^data:image\/(jpeg|png|webp);base64,/.test(v[5]))),
        );
      document.querySelector("#import").onchange = async (ev) => {
        try {
          let list = JSON.parse(await ev.target.files[0].text());
          if (!valid(list)) throw Error();
          qs = list;
          draw();
        } catch {
          notify("Invalid JSON. Check the template.");
        }
      };
      document.querySelector("[data-q=template]").onclick = () => {
        let a = document.createElement("a");
        a.href = URL.createObjectURL(new Blob([JSON.stringify(qs, null, 2)]));
        a.download = "questions.json";
        a.click();
      };
      document.querySelector("[data-q=add]").onclick = () => {
        if (qs.length < 50) {
          qs.push(["", "", "", "", ""]);
          draw();
          ed.lastChild.open = true;
        }
      };
      document.querySelector("[data-q=publish]").onclick = async () => {
        let minutes = +document.querySelector("#minutes").value,
          name = document.querySelector("#name").value.trim();
        if (!valid(qs) || !name || !(minutes >= 1 && minutes <= 60))
          return notify(
            "Check 10–50 questions, unique choices, title and minutes",
          );
        if (!confirm("Replace this local quiz and clear previous results?"))
          return;
        try {
          await media('quiz-draft-v34',{
            name,
            minutes,
            questions: qs,audience:document.querySelector("#audience").value,
          });
          localStorage.removeItem("clubCfg");run=null; scores = {};
          save();
          location.reload();
        } catch {
          notify("Storage full. Use smaller images.");
        }
      };
    }
  };
  if (run) step();
  else home();
}
