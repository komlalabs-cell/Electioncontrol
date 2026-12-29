import {createElement, Bell,UserRound,House,Newspaper,GraduationCap,LayoutGrid,List,ChevronRight,ChevronLeft,User,ArrowUpRight} from 'lucide'
export function landing(root,esc,demo){
const icon=i=>createElement(i,{width:21,height:21}).outerHTML
let profile=demo.profile||{},posts=demo.notices||[],list=false,expanded=false,n=4
function paint(){
const p=profile
const stories=posts.length?posts:[{title:'Community learning',body:'Explore Manipur through a timed quiz.',quiz:true},{title:'Voter services',body:'Access the Election Commission’s voter portal.',link:'https://voters.eci.gov.in/'}]
const cover=(z,sub)=>'<section style="background-image:linear-gradient(90deg,#032820ee,transparent),linear-gradient(0deg,#03282088,transparent),url('+(z.photo||'/valley.webp')+')"><strong>'+sub+'</strong><h1>'+esc(z.title)+'</h1><p>'+esc(z.body)+'</p></section>'
const embed=z=>z.video?'<iframe allowfullscreen loading=lazy title="Video" src="https://www.youtube-nocookie.com/embed/'+esc(z.video)+'"></iframe>':z.social?'<iframe loading=lazy title="Social post" src="'+(z.social.includes('instagram.com')?esc(z.social.replace(/\/$/,'')+'/embed/'):'https://www.facebook.com/plugins/video.php?href='+encodeURIComponent(z.social))+'"></iframe><a target=_blank rel=noopener href="'+esc(z.social)+'">Open original</a>':''
root.innerHTML='<div class=portal><div class=portalbar><img src="/logo.svg" width=42><b>Constituency Connect<small>MANIPUR</small></b><button id=bell aria-label=Notifications>'+icon(Bell)+'</button><a href="/#Login" aria-label="Sign in">'+icon(UserRound)+'</a></div><div class=feature><div id=strip>'+cover({title:p.title||'Together across generations',body:p.body||'Caring for our elders, guiding the next generation and building a stronger community together.',photo:p.photo},'COMMUNITY • MANIPUR')+posts.slice(0,3).map(z=>cover(z,'LATEST UPDATE')).join('')+cover({title:'How well do you know Manipur?',body:'20 questions · 5 minutes · Play the community quiz'},'QUIZ CLUB')+'</div><div class=arrows><button aria-label=Previous>'+icon(ChevronLeft)+'</button><button aria-label=Next>'+icon(ChevronRight)+'</button></div></div><div id=bio class="split intro"><div class=grow><small>CANDIDATE PROFILE</small><h2>'+esc(p.name||'About the candidate')+'</h2><p>'+esc(p.about||'The candidate’s biography, career and project history are awaiting publication.')+'</p></div><a class=btn href="/#Quiz">Play quiz '+icon(GraduationCap)+'</a></div><div class=split id=news><h2>Community highlights</h2><div class=row><button id=layout aria-label="Change layout">'+icon(list?LayoutGrid:List)+'</button><button id=all>'+(expanded?'Show less':'See all')+'</button></div></div><div id=stories class="'+(list?'linear':'')+'"></div><div class=foot>Constituency Connect · v3.2.1</div><div class=dock>'+[['Top',House],['About',User],['Updates',Newspaper],['Quiz',GraduationCap],['Login',UserRound]].map(([k,i])=>'<button data-nav="'+k+'">'+icon(i)+k+'</button>').join('')+'</div></div>'
const at=k=>document.getElementById(k)
function draw(){at('stories').innerHTML=stories.slice(0,expanded?stories.length:n).map(z=>'<article>'+(embed(z)||'<img loading=lazy src="'+(z.photo||'/valley.webp')+'" alt="">')+'<div><small>'+(z.at?new Date(z.at).toLocaleDateString('en-IN'):'Community resource')+'</small><h3>'+esc(z.title)+'</h3><p>'+esc(z.body)+'</p>'+(z.quiz||z.link?'<a href="'+(z.link||'/#Quiz')+'">Open '+icon(ArrowUpRight)+'</a>':'')+'</div></article>').join('')}
draw()
window.onscroll=()=>{if(!expanded&&n<stories.length&&innerHeight+scrollY>document.body.scrollHeight-200){n+=4;draw()}}
root.onclick=e=>{let el=e.target.closest('[data-nav]');if(!el)return;let k=el.dataset.nav;if(k==='Login'||k==='Quiz'){location.hash=k;return}(k==='About'?at('bio'):k==='Updates'?at('news'):root).scrollIntoView({behavior:'smooth'})}
at('all').onclick=()=>{expanded=!expanded;n=4;draw();at('all').textContent=expanded?'Show less':'See all'}
at('layout').onclick=()=>{list=!list;at('stories').classList.toggle('linear');at('layout').innerHTML=icon(list?LayoutGrid:List)}
at('bell').onclick=()=>{let m=document.querySelector('dialog');m.innerHTML='<h2>Notifications</h2>'+(posts.slice(0,6).map(z=>'<p>'+esc(z.title)+'</p>').join('')||'<p>No new announcements.</p>')+'<button data-act=cancel>Close</button>';m.showModal()}
root.querySelectorAll('.arrows button').forEach((b,i)=>b.onclick=()=>{let s=at('strip');s.scrollBy({left:(i?1:-1)*s.clientWidth,behavior:'smooth'})})
at('strip').lastElementChild.onclick=()=>location.hash='Quiz'
}
paint()
fetch('/api/ops',{method:'POST',headers:{'Content-Type':'application/json'},body:'{"type":"public"}'}).then(async r=>{if(r.ok){let data=await r.json();posts=data.notices;profile=data.profile||{};paint()}}).catch(()=>{})
}
