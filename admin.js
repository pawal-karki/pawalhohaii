const $=s=>document.querySelector(s), app=$("#app"), panel=$("#panel"), modal=$("#modal");
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const IC={moon:"M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z",sun:"M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10zM12 1v2M12 21v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M1 12h2M21 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4",list:"M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01",grid:"M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z",down:"M6 9l6 6 6-6",right:"M9 6l6 6-6 6",users:"M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8",
 activity:"M22 12h-4l-3 9L9 3l-3 9H2",settings:"M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z",
 out:"M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9",search:"M21 21l-4.3-4.3M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14z",plus:"M12 5v14M5 12h14",x:"M18 6 6 18M6 6l12 12",
 ban:"M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM4.9 4.9l14.2 14.2",
 ok:"M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10zM9 12l2 2 4-4",key:"M21 2l-2 2m-7.6 7.6a5.5 5.5 0 1 1-7.8 7.8 5.5 5.5 0 0 1 7.8-7.8zM15.5 7.5l3 3L22 7l-3-3",trash:"M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14",
 eraser:"M20 20H8l-4-4a2 2 0 0 1 0-2.8l9.2-9.2a2 2 0 0 1 2.8 0l5 5a2 2 0 0 1 0 2.8L12 20M7 13l6 6",eye:"M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12zM15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0z",
 eyeoff:"M17.9 17.9A10.1 10.1 0 0 1 12 19c-6.5 0-10-7-10-7a18 18 0 0 1 5-5.9M9.9 4.2A9.7 9.7 0 0 1 12 4c6.5 0 10 7 10 7a18 18 0 0 1-2.2 3.2M1 1l22 22",check:"M5 12.5l4.5 4.5L19 7.5",alert:"M12 9v4M12 17h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"};
const LOGO=n=>`<svg width="${n}" height="${n}" viewBox="0 0 72 72" aria-hidden="true"><path d="M36 3 69 36 36 69 3 36Z" fill="#c8102e"/><circle cx="25" cy="44" r="7" fill="none" stroke="#fff" stroke-width="4"/><circle cx="48" cy="44" r="7" fill="none" stroke="#fff" stroke-width="4"/><path d="M25 44l8-14h8l7 14M33 30l-3-4h-4M41 30l3-6h5" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
const ic=n=>`<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${IC[n]}"/></svg>`;

const ago=t=>{if(!t)return"Never";const s=(Date.now()-t)/1e3;if(s<60)return"Just now";if(s<3600)return`${Math.floor(s/60)} min ago`;if(s<86400)return`${Math.floor(s/3600)} h ago`;if(s<2592e3)return`${Math.floor(s/86400)} d ago`;return new Date(t).toLocaleDateString("en-GB",{dateStyle:"medium"})};
const date=t=>t?new Date(t).toLocaleString("en-GB",{dateStyle:"medium",timeStyle:"short"}):"—";
const place=r=>[r.city,r.country].filter(Boolean).join(", ")||"—";
const device=ua=>{if(!ua)return"—";const os=/iPhone|iPad/.test(ua)?"iOS":/Android/.test(ua)?"Android":/Windows/.test(ua)?"Windows":/Mac OS/.test(ua)?"macOS":/Linux/.test(ua)?"Linux":"";
  const br=/Edg\//.test(ua)?"Edge":/OPR\//.test(ua)?"Opera":/Firefox\//.test(ua)?"Firefox":/Chrome\//.test(ua)?"Chrome":/Safari\//.test(ua)?"Safari":"";return[br,os].filter(Boolean).join(" · ")||ua.slice(0,24)};
const gen=()=>{const A="abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";let o="";while(o.length<12)for(const x of crypto.getRandomValues(new Uint8Array(24)))if(x<228&&o.length<12)o+=A[x%57];return o}; // 57 symbols without look-alikes; 228 = 4*57 avoids modulo bias
const av=n=>`<span class="av">${esc([...String(n)][0]?.toUpperCase()||"?")}</span>`;

let tok=sessionStorage.getItem("adm")||"", tab="overview", q="", failedOnly=false;
async function api(body){
  const r=await fetch("/api/admin",{method:"POST",headers:{"content-type":"application/json",authorization:"Bearer "+tok},body:JSON.stringify(body)});
  const j=await r.json().catch(()=>({}));
  if(!r.ok){if(r.status==401&&body.action!="login"&&body.action!="changepw")signOut();throw Object.assign(new Error(j.error||r.status),{code:j.error,detail:j.detail})}
  return j;
}
const MSG={mail:"Email could not be sent.",wrong:"Wrong password.",locked:"Too many attempts. Try again in 15 minutes.",taken:"That email already exists.",input:"Check the fields: valid email, name up to 30 characters, password length.",nouser:"User not found.",auth:"Session expired. Please sign in again."};
const say=e=>MSG[e.code]||"Something went wrong.";
function toast(text,ok=true){const t=document.createElement("div");t.className="toast";t.innerHTML=`<span style="color:${ok?"#34d399":"#f87171"}">${ic(ok?"check":"alert")}</span>${esc(text)}`;$("#toasts").append(t);setTimeout(()=>t.remove(),4000)}
function signOut(){tok="";sessionStorage.removeItem("adm");panel.open&&panel.close();draw()}
const confirmBox=(text,action)=>new Promise(res=>{
  modal.innerHTML=`<div class="pad"><p style="margin:0">${esc(text)}</p><div class="rowf" style="justify-content:flex-end;margin-top:20px"><button class="btn ghost" id="cn">Cancel</button><button class="btn red" id="cy">${esc(action)}</button></div></div>`;
  modal.showModal();modal.onclose=()=>res(false);$("#cn").onclick=()=>modal.close();$("#cy").onclick=()=>{modal.onclose=null;modal.close();res(true)};
});
[panel,modal].forEach(d=>d.addEventListener("click",e=>{if(e.target===d)d.close()}));

function draw(){
  if(!tok){
    app.innerHTML=`<div class="auth"><form class="box" id="lf">${LOGO(48)}<h1>Admin sign in</h1><p class="s">Likhit NP · superadmin</p>
      <label class="f"><span>Password</span><div class="pw"><input class="in" id="pw" type="password" autocomplete="current-password" autofocus><button type="button" id="eye" aria-label="Show password">${ic("eye")}</button></div></label>
      <p class="err" id="e" role="alert"></p><button class="btn wide" id="go">Sign in</button></form></div>`;
    $("#eye").onclick=()=>{const p=$("#pw"),s=p.type=="password";p.type=s?"text":"password";$("#eye").innerHTML=ic(s?"eyeoff":"eye");$("#eye").setAttribute("aria-label",s?"Hide password":"Show password")};
    $("#lf").onsubmit=async e=>{e.preventDefault();$("#go").disabled=true;$("#e").textContent="";
      try{tok=(await api({action:"login",password:$("#pw").value})).token;sessionStorage.setItem("adm",tok);draw()}catch(x){$("#e").textContent=say(x);$("#go").disabled=false}};
    return;
  }
  const nav=(id,label,icon)=>`<button class="nav" data-t="${id}" ${tab==id?'aria-current="page"':""}>${ic(icon)}<span>${label}</span></button>`;
  app.innerHTML=`<div class="app"><aside><div class="brand">${LOGO(32)}<div>Likhit NP<small>Superadmin</small></div></div>
    ${nav("overview","Overview","grid")}${nav("users","Users","users")}${nav("activity","Activity","activity")}${nav("settings","Settings","settings")}
    <button class="nav out" id="thm"></button><button class="nav" id="out">${ic("out")}<span>Sign out</span></button></aside><main id="m"></main></div>`;
  app.querySelectorAll("[data-t]").forEach(b=>b.onclick=()=>{tab=b.dataset.t;draw()});
  $("#out").onclick=signOut;
  const themeBtn=()=>{const d=document.documentElement.dataset.theme=="dark";$("#thm").innerHTML=ic(d?"sun":"moon")+`<span>${d?"Light mode":"Dark mode"}</span>`;$("#thm").setAttribute("aria-pressed",d)};
  themeBtn();$("#thm").onclick=()=>{const n=document.documentElement.dataset.theme=="dark"?"light":"dark";document.documentElement.dataset.theme=n;localStorage.setItem("adm-theme",n);themeBtn();redraws.forEach(f=>f())};
  ({overview:overviewView,users:usersView,activity:activityView,settings:settingsView})[tab]();
}
const safe=f=>async(...a)=>{try{await f(...a)}catch(e){toast(say(e),false)}};

const stat=(label,v,c)=>`<div class="kpi"><span class="lb"><i style="--c:var(--${c})"></i>${label}</span><b>${v}</b></div>`;
const usersView=safe(async()=>{
  $("#m").innerHTML=`<div class="top"><div><h1>Users</h1><p>Accounts, sign-ins and progress.</p></div><button class="btn" id="new">${ic("plus")}New user</button></div>
    <div class="card"><div class="bar"><div class="search">${ic("search")}<input class="in" id="q" placeholder="Search name or email" aria-label="Search users" value="${esc(q)}"></div></div><div class="tw" id="tb"><div class="empty">Loading…</div></div></div>`;
  $("#new").onclick=newUser;
  let timer;$("#q").oninput=e=>{clearTimeout(timer);timer=setTimeout(()=>{q=e.target.value.trim();loadUsers()},250)};
  await loadUsers();
});
const loadUsers=safe(async()=>{
  const {users}=await api({action:"users",q});
  $("#tb").innerHTML=users.length?`<table><tr><th>User</th><th>Status</th><th class="h">Last active</th><th class="h">Last IP</th><th class="h">Location</th><th class="h">Questions</th><th class="h">Exams</th></tr>${users.map(u=>`<tr class="u" tabindex="0" data-e="${esc(u.email)}">
    <td><div class="who">${av(u.name)}<div>${esc(u.name)}<small>${esc(u.email)}</small></div></div></td>
    <td>${u.disabled?'<span class="badge b-bad">Disabled</span>':'<span class="badge b-ok">Active</span>'}<div class="mo">${ago(u.last_login)}</div></td>
    <td class="mut h" title="${esc(date(u.last_login))}">${ago(u.last_login)}</td><td class="mono h">${esc(u.last_ip||"—")}</td><td class="h">${esc(place({city:u.last_city,country:u.last_country}))}</td><td class="h">${u.questions}</td><td class="h">${u.exams}</td></tr>`).join("")}</table>`:'<div class="empty">No users found.</div>';
  $("#tb").querySelectorAll("tr.u").forEach(r=>{r.onclick=()=>openUser(r.dataset.e);r.onkeydown=e=>e.key=="Enter"&&openUser(r.dataset.e)});
});

const KIND={login:"b-ok",signup:"b-info",reset:"b-warn",blocked:"b-bad",session:"b-mute"}, KLBL={session:"app opened"};
const logTable=(l,showEmail=true)=>l.length?`<div class="tw"><table><tr><th${showEmail?' class="h"':""}>Time</th>${showEmail?"<th>Email</th>":""}<th>Event</th><th class="h">IP address</th><th class="h">Location</th><th class="h">Device</th></tr>${l.map(r=>`<tr>
  <td class="mut${showEmail?" h":""}">${date(r.t)}${showEmail?"":`<div class="mo">${esc(r.ip)} · ${esc(place(r))}</div>`}</td>
  ${showEmail?`<td><span class="tr">${esc(r.email)}</span><div class="mo">${date(r.t)} · ${esc(r.ip)}</div></td>`:""}
  <td><span class="badge ${r.ok?KIND[r.kind]||"b-ok":"b-bad"}">${esc(KLBL[r.kind]||r.kind)}${r.ok||r.kind=="blocked"?"":" · failed"}</span></td><td class="mono h">${esc(r.ip)}</td><td class="h">${esc(place(r))}</td><td class="mut h" title="${esc(r.ua)}">${esc(device(r.ua))}</td></tr>`).join("")}</table></div>`:'<div class="empty">Nothing recorded yet.</div>';
const activityView=safe(async()=>{
  $("#m").innerHTML=`<div class="top"><div><h1>Activity</h1><p>Latest 200 sign-ins with IP and location. Recorded from the day logging was enabled.</p></div><button class="btn soft" id="f">${failedOnly?"Show all":"Failed only"}</button></div><div class="card" id="lg"><div class="empty">Loading…</div></div>`;
  $("#f").onclick=()=>{failedOnly=!failedOnly;activityView()};
  $("#lg").innerHTML=logTable((await api({action:"logins",failed:failedOnly})).logins);
});

const settingsView=()=>{
  $("#m").innerHTML=`<div class="top"><div><h1>Settings</h1></div></div><form class="card pad" id="cp" style="max-width:440px"><h3 style="margin:0">Change admin password</h3><p class="mut" style="margin:4px 0 18px">Stored only as a one-way hash. Use at least 10 characters.</p>
    <label class="f"><span>Current password</span><input class="in" id="o" type="password" autocomplete="current-password"></label><label class="f"><span>New password</span><input class="in" id="n" type="password" autocomplete="new-password"></label><button class="btn">Change password</button></form>
    <form class="card pad" id="tm" style="max-width:440px;margin-top:16px"><h3 style="margin:0">Email check</h3><p class="mut" style="margin:4px 0 18px">Sends a test message through Resend, so you can confirm password emails will arrive.</p>
    <label class="f"><span>Send to</span><input class="in" id="to" type="email" placeholder="you@example.com"></label><p class="err" id="te" role="alert"></p><button class="btn soft">Send test email</button></form>`;
  $("#tm").onsubmit=async e=>{e.preventDefault();$("#te").textContent="";try{await api({action:"testmail",to:$("#to").value});toast("Test email sent")}catch(x){$("#te").textContent=x.detail||say(x);toast("Email failed",false)}};
  $("#cp").onsubmit=async e=>{e.preventDefault();try{await api({action:"changepw",old:$("#o").value,password:$("#n").value});toast("Admin password changed");$("#cp").reset()}catch(x){toast(say(x),false)}};
};

function newUser(){
  modal.innerHTML=`<form class="pad" id="nf"><h2 style="margin:0 0 16px;font-size:17px">New user</h2><label class="f"><span>Name</span><input class="in" id="nm" maxlength="30" autofocus></label><label class="f"><span>Email</span><input class="in" id="em" type="email"></label><label class="f"><span>Password (6+ characters)</span><div class="rowf"><input class="in" id="pw" autocomplete="off"><button type="button" class="btn soft" id="gen">${ic("key")}Generate</button></div></label>
    <label class="chk"><input type="checkbox" id="mail" checked>Email the login details to the user</label>
    <div class="rowf" style="justify-content:flex-end;margin-top:18px"><button type="button" class="btn ghost" id="cn">Cancel</button><button class="btn">Create user</button></div></form>`;
  modal.showModal();$("#cn").onclick=()=>modal.close();$("#gen").onclick=()=>{$("#pw").value=gen()};
  $("#nf").onsubmit=async e=>{e.preventDefault();try{const n=$("#mail").checked,r=await api({action:"create",name:$("#nm").value,email:$("#em").value,password:$("#pw").value,notify:n});modal.close();n&&r.mailed===false?toast("User created, but the email could not be sent",false):toast(n?"User created and emailed":"User created");loadUsers()}catch(x){toast(say(x),false)}};
}

const openUser=safe(async email=>{
  const d=await api({action:"user",email}), u=d.user, ex=d.progress?.exams||[];
  panel.innerHTML=`<div class="ph">${av(u.name)}<div style="min-width:0"><h2>${esc(u.name)} ${d.disabled?'<span class="badge b-bad">Disabled</span>':""}</h2><div class="mut">${esc(u.email)}</div><div class="mut" style="font-size:12px">Joined ${date(u.created)} · ${d.progress?`${d.progress.questions} questions answered`:"no saved progress"}</div></div><button class="iconbtn x" id="x" aria-label="Close">${ic("x")}</button></div>
  <div class="sec"><h3>Profile</h3><div class="bd"><div class="g2"><label class="f"><span>Name</span><input class="in" id="nm" maxlength="30" value="${esc(u.name)}"></label><label class="f"><span>Email</span><input class="in" id="em" value="${esc(u.email)}"></label></div><button class="btn" id="save" style="margin-top:14px">Save changes</button></div></div>
  <div class="sec"><h3>Password</h3><p class="h">Passwords are stored as one-way hashes and can't be shown. Set a new one and share it with the user.</p><div class="bd"><div class="rowf"><input class="in" id="pw" placeholder="New password (6+ characters)" autocomplete="off" aria-label="New password"><button class="btn soft" id="gen" type="button">${ic("key")}Generate</button></div>
    <label class="chk"><input type="checkbox" id="mail" checked>Email the new password to ${esc(u.email)}</label><button class="btn" id="setpw" style="margin-top:14px">Set password</button></div></div>
  <div class="sec"><h3>Account</h3><div class="bd rowf"><button class="btn soft" id="dis">${ic(d.disabled?"ok":"ban")}${d.disabled?"Enable account":"Disable account"}</button><button class="btn soft" id="clr">${ic("eraser")}Clear progress</button><button class="btn red" id="del">${ic("trash")}Delete user</button></div></div>
  <div class="sec"><h3>Progress</h3><p class="h">${d.progress?`${d.progress.questions} questions answered · ${ex.length} exams.`:"Nothing saved yet."} Review and edit practice sets, individual answers and exam results.</p><div class="bd"><button class="btn soft" id="pg">${ic("list")}Manage sets, answers &amp; exams</button></div></div>
  ${ex.length?`<div class="sec"><h3>Exam results</h3><div class="bd">${ex.slice().reverse().map(e=>{const p=e.r*100>=e.n*60;return`<div class="li"><span class="mut">${date(e.t)}</span><span>${e.r} / ${e.n} <span class="badge ${p?"b-ok":"b-bad"}">${p?"Passed":"Failed"}</span></span></div>`}).join("")}</div></div>`:""}
  <div class="sec" style="padding-left:0;padding-right:0"><h3 style="padding:0 24px 8px">Recent sign-ins</h3>${logTable(d.logins,false)}</div>`;
  panel.showModal();panel.focus(); // keep the browser from ringing the close button on open
  const run=async(body,ok,close)=>{try{const r=await api({email:u.email,...body});
    if(body.notify&&r.mailed===false)toast(ok+", but the email could not be sent",false);else toast(body.notify&&r.mailed?ok+" and emailed":ok);
    loadUsers();close?panel.close():openUser(r.email||u.email)}catch(x){toast(say(x),false)}};
  $("#x").onclick=()=>panel.close();
  $("#pg").onclick=()=>openManager(u.email,u.name);
  $("#save").onclick=()=>run({action:"update",name:$("#nm").value,newEmail:$("#em").value},"Profile saved");
  $("#gen").onclick=()=>{$("#pw").value=gen()};
  $("#setpw").onclick=()=>run({action:"setpassword",password:$("#pw").value,notify:$("#mail").checked},"Password updated");
  $("#dis").onclick=()=>run({action:"disable",disabled:!d.disabled},d.disabled?"Account enabled":"Account disabled");
  $("#clr").onclick=async()=>{if(await confirmBox(`Clear all saved progress for ${u.name}?`,"Clear progress"))run({action:"clearprogress"},"Progress cleared")};
  $("#del").onclick=async()=>{if(await confirmBox(`Delete ${u.email} permanently? This can't be undone.`,"Delete user"))run({action:"delete"},"User deleted",true)};
});
/* ---------- Overview: charts (plain SVG/HTML, sized to their container, redrawn on resize) ---------- */
const fd=d=>new Date(d+"T00:00:00Z").toLocaleDateString("en-GB",{day:"numeric",month:"short",timeZone:"UTC"});
const nf=n=>Number(n).toLocaleString("en-GB");
function scaleY(max){const raw=Math.max(max,1)/4,p=10**Math.floor(Math.log10(raw)),m=raw/p,step=Math.max(1,(m<=1?1:m<=2?2:m<=5?5:10)*p);return{step,max:step*4}}
const tipHTML=(title,rows)=>`<b>${esc(title)}</b>${rows.map(r=>`<span><span style="gap:8px"><i style="background:${r.c}"></i>${esc(r.n)}</span><em>${nf(r.v)}</em></span>`).join("")}`;
function placeTip(el,tip,x){tip.style.left=Math.max(0,Math.min(x+12,el.clientWidth-tip.offsetWidth))+"px"}

// area/line over time; `series` = [{name,color,values,area?}]
function lineChart(el,labels,series){
  const W=el.clientWidth||320,H=200,L=34,R=10,T=10,B=24,iw=W-L-R,ih=H-T-B,n=labels.length;
  const {step,max}=scaleY(Math.max(...series.flatMap(s=>s.values)));
  const X=i=>L+iw*i/(n-1), Y=v=>T+ih-ih*v/max;
  let g="";for(let k=0;k<=4;k++){const y=T+ih-ih*k/4;g+=`<line x1="${L}" x2="${W-R}" y1="${y}" y2="${y}" stroke="var(--line)"/><text x="${L-8}" y="${y+4}" text-anchor="end">${nf(step*k)}</text>`}
  let xt="";for(let i=n-1;i>=0;i-=7)xt+=`<text x="${X(i)}" y="${H-6}" text-anchor="${i==n-1?"end":"middle"}">${fd(labels[i])}</text>`;
  const path=v=>v.map((y,i)=>`${i?"L":"M"}${X(i).toFixed(1)},${Y(y).toFixed(1)}`).join("");
  const marks=series.map(s=>`${s.area?`<path d="${path(s.values)}L${X(n-1)},${T+ih}L${X(0)},${T+ih}Z" fill="${s.color}" opacity=".1"/>`:""}<path d="${path(s.values)}" fill="none" stroke="${s.color}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>
    <circle cx="${X(n-1)}" cy="${Y(s.values[n-1])}" r="4" fill="${s.color}" stroke="var(--card)" stroke-width="2"/>`).join("");
  el.innerHTML=`<svg width="${W}" height="${H}" role="img" aria-label="${esc(series.map(s=>s.name).join(", "))} over the last ${n} days">${g}${xt}${marks}<g id="hv" style="display:none"><line y1="${T}" y2="${T+ih}" stroke="var(--muted)" stroke-width="1"/>${series.map((s,k)=>`<circle r="4.5" fill="${s.color}" stroke="var(--card)" stroke-width="2" data-k="${k}"/>`).join("")}</g><rect x="${L}" y="${T}" width="${iw}" height="${ih}" fill="transparent" id="ov"/></svg><div class="tip" hidden></div>`;
  const svg=el.querySelector("svg"),hv=svg.querySelector("#hv"),tip=el.querySelector(".tip");
  const move=e=>{const r=svg.getBoundingClientRect(),i=Math.max(0,Math.min(n-1,Math.round((e.clientX-r.left-L)/iw*(n-1))));
    hv.style.display="";hv.querySelector("line").setAttribute("x1",X(i));hv.querySelector("line").setAttribute("x2",X(i));
    hv.querySelectorAll("circle").forEach((c,k)=>{c.setAttribute("cx",X(i));c.setAttribute("cy",Y(series[k].values[i]))});
    tip.hidden=false;tip.innerHTML=tipHTML(fd(labels[i]),series.map(s=>({n:s.name,v:s.values[i],c:s.color})));placeTip(el,tip,X(i))};
  const ov=svg.querySelector("#ov");ov.onpointermove=move;ov.onpointerdown=move;ov.onpointerleave=()=>{hv.style.display="none";tip.hidden=true};
}

// single-series columns; xl = x labels to print (index -> text)
function colChart(el,labels,values,name,color,xl){
  const W=el.clientWidth||320,H=190,L=34,R=6,T=10,B=24,iw=W-L-R,ih=H-T-B,n=values.length,slot=iw/n,bw=Math.min(24,Math.max(2,slot-4));
  const {step,max}=scaleY(Math.max(...values));
  let g="";for(let k=0;k<=4;k++){const y=T+ih-ih*k/4;g+=`<line x1="${L}" x2="${W-R}" y1="${y}" y2="${y}" stroke="var(--line)"/><text x="${L-8}" y="${y+4}" text-anchor="end">${nf(step*k)}</text>`}
  let bars="",hit="",xt="";
  values.forEach((v,i)=>{const x=L+slot*i+(slot-bw)/2,h=v/max*ih,y=T+ih-h,r=Math.min(2,bw/2,h);
    if(v>0)bars+=`<path d="M${x},${y+h}V${y+r}Q${x},${y} ${x+r},${y}H${x+bw-r}Q${x+bw},${y} ${x+bw},${y+r}V${y+h}Z" fill="${color}"/>`;
    hit+=`<rect x="${L+slot*i}" y="${T}" width="${slot}" height="${ih}" fill="transparent" data-i="${i}"/>`;
    const t=xl(i);if(t!=null)xt+=`<text x="${L+slot*i+slot/2}" y="${H-6}" text-anchor="middle">${esc(t)}</text>`});
  el.innerHTML=`<svg width="${W}" height="${H}" role="img" aria-label="${esc(name)}">${g}${bars}${xt}${hit}</svg><div class="tip" hidden></div>`;
  const tip=el.querySelector(".tip");
  el.querySelectorAll("rect[data-i]").forEach(r=>{const i=+r.dataset.i;const show=()=>{tip.hidden=false;tip.innerHTML=tipHTML(labels[i],[{n:name,v:values[i],c:color}]);placeTip(el,tip,L+slot*i+slot/2)};
    r.onpointermove=show;r.onpointerdown=show;r.onpointerleave=()=>tip.hidden=true});
}

const hbars=(rows,empty)=>rows.length?`<div>${rows.map(r=>{const m=Math.max(...rows.map(x=>x.v));return`<div class="hb" title="${esc(r.l)}: ${nf(r.v)}"><span class="lab">${esc(r.l)}</span><div class="trk"><i style="width:${Math.max(2,r.v/m*80)}%"></i><b>${nf(r.v)}</b></div></div>`}).join("")}</div>`:`<div class="nod">${empty}</div>`;
const tableHTML=(head,rows)=>`<div class="tw"><table><tr>${head.map(h=>`<th>${esc(h)}</th>`).join("")}</tr>${rows.map(r=>`<tr>${r.map(c=>`<td>${esc(c)}</td>`).join("")}</tr>`).join("")}</table></div>`;
const cardHead=(id,title,sub)=>`<header><div><h2>${title}</h2><div class="sub">${sub}</div></div><button class="tbtn" data-tbl="${id}" aria-pressed="false">Table</button></header>`;
const sum=a=>a.reduce((x,y)=>x+y,0);

let redraws=[];
addEventListener("resize",(()=>{let t;return()=>{clearTimeout(t);t=setTimeout(()=>redraws.forEach(f=>f()),120)}})());

const overviewView=safe(async()=>{
  $("#m").innerHTML=`<div class="top"><div><h1>Overview</h1><p>Last 30 days · Nepal time</p></div></div><div id="ov"><div class="empty">Loading…</div></div>`;
  const [s,o,{logins}]=await Promise.all([api({action:"stats"}),api({action:"overview"}),api({action:"logins"})]);
  const names=new Intl.DisplayNames(["en"],{type:"region"});
  const cname=c=>{try{return names.of(c)||c}catch{return c}};
  const days=o.days,n=days.length;
  const ex=o.exams,rate=ex.total?Math.round(ex.passed/ex.total*100):0,BIN=["0–19%","20–39%","40–59%","60–79%","80–100%"];
  const empty=t=>`<div class="nod">${t}</div>`;
  $("#ov").innerHTML=`<div class="card kpis">${stat("Total users",s.users,"info")}${stat("Sign-ins, 24h",s.logins24,"ok")}${stat("Failed sign-ins, 24h",s.failed24,"warn")}${stat("Disabled accounts",s.disabled,"bad")}</div>
  <div class="grid">
   <section class="card cc c8" id="k1">${cardHead("k1","Activity","Sign-ins and active users per day")}
     <div class="leg"><span><i style="background:var(--s1)"></i>Sign-ins</span><span><i style="background:var(--s2)"></i>Active users</span></div><div class="cv" data-v="chart"></div><div data-v="table" hidden></div></section>
   <section class="card cc c4" id="k2">${cardHead("k2","New users","Sign-ups per day")}<div class="cv" data-v="chart"></div><div data-v="table" hidden></div></section>
   <section class="card cc c4" id="k3">${cardHead("k3","Exam results","Mock exams, all users")}
     ${ex.total?`<div class="big">${rate}%<span class="mut" style="font-size:14px;font-weight:500"> pass rate</span></div><div class="seg" role="img" aria-label="${ex.passed} passed, ${ex.total-ex.passed} failed">${ex.passed?`<i style="flex:${ex.passed};background:var(--good)"></i>`:""}${ex.total-ex.passed?`<i style="flex:${ex.total-ex.passed};background:var(--crit)"></i>`:""}</div>
     <div class="lg2"><span>✓ Passed <b>${ex.passed}</b></span><span>✕ Failed <b>${ex.total-ex.passed}</b></span><span>Pass mark <b>60%</b></span></div><div class="cv" data-v="chart"></div>`:empty("No exams taken yet.")}<div data-v="table" hidden></div></section>
   <section class="card cc c4" id="k4">${cardHead("k4","Where users sign in","Distinct users by country")}<div data-v="chart">${hbars(o.countries.map(r=>({l:cname(r.c),v:r.n})),"No sign-ins with a location yet.")}</div><div data-v="table" hidden></div></section>
   <section class="card cc c4" id="k5">${cardHead("k5","Devices","Distinct users by operating system")}<div data-v="chart">${hbars(o.devices.map(r=>({l:r.name,v:r.n})),"No sign-ins yet.")}</div><div data-v="table" hidden></div></section>
   <section class="card cc c12"><header><div><h2>Recent activity</h2><div class="sub">Latest sign-ins, app opens and failures</div></div><button class="tbtn" id="all">View all</button></header>${logTable(logins.slice(0,8))}</section>
  </div>`;
  $("#all").onclick=()=>{tab="activity";draw()};
  const tables={
    k1:tableHTML(["Day","Sign-ins","Active users"],days.map((d,i)=>[fd(d),o.signins[i],o.active[i]])),
    k2:tableHTML(["Day","New users"],days.map((d,i)=>[fd(d),o.signups[i]])),
    k3:tableHTML(["Score","Exams"],BIN.map((b,i)=>[b,ex.buckets[i]])),
    k4:tableHTML(["Country","Users"],o.countries.map(r=>[cname(r.c),r.n])),
    k5:tableHTML(["Device","Users"],o.devices.map(r=>[r.name,r.n]))};
  for(const id in tables)$(`#${id} [data-v=table]`).innerHTML=tables[id];
  const d7=i=>(n-1-i)%7==0?fd(days[i]):null;
  const draw1=()=>{
    const a=$("#k1 .cv");if(!a)return;
    sum(o.signins)+sum(o.active)?lineChart(a,days,[{name:"Sign-ins",color:"var(--s1)",values:o.signins,area:true},{name:"Active users",color:"var(--s2)",values:o.active}]):a.innerHTML=empty("No sign-ins in this period yet.");
    const b=$("#k2 .cv");sum(o.signups)?colChart(b,days.map(fd),o.signups,"New users","var(--s1)",d7):b.innerHTML=empty("No sign-ups in this period.");
    const c=$("#k3 .cv");c&&colChart(c,BIN,ex.buckets,"Exams","var(--s1)",i=>BIN[i]);
  };
  draw1();redraws=[draw1];
  document.querySelectorAll("[data-tbl]").forEach(b=>b.onclick=()=>{const c=b.closest("section"),on=b.getAttribute("aria-pressed")!="true";b.setAttribute("aria-pressed",on);
    c.querySelectorAll("[data-v=chart]").forEach(x=>x.hidden=on);c.querySelectorAll(".leg,.big,.seg,.lg2").forEach(x=>x.hidden=on);c.querySelector("[data-v=table]").hidden=!on;if(!on)draw1()});
});

draw();
