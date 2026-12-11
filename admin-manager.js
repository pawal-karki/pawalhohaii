/* Progress manager: view/edit a user's sets, answers and exam results. Opened via openManager(email, name). */
const PM_CATS=["Vehicle operation","Vehicle act and rules","Vehicle technical and mechanical knowledge","Environmental pollution","Accident awareness","Traffic signals and signs"];
const PM_L=["क","ख","ग","घ"], PM_PAGE=50, PM_SET=25;
const PM_ICO={undo:"M3 7v6h6M3.5 13A9 9 0 1 0 6 6.3L3 9"};

/* ---- pure data edits (st = progress object; mutate in place) ---- */
const pmQ=n=>typeof Q!=="undefined"?(Q[n-1]&&Q[n-1].n===n?Q[n-1]:Q.find(x=>x.n===n)):undefined;
function pmSetAns(st,n,i){ // change answer everywhere it is recorded, keep timestamp
  st.q[n]={c:i,t:st.q[n]?.t||Date.now()};
  for(const k in st.ans)if(n in st.ans[k])st.ans[k][n]=i;
}
function pmAddToSet(st,key,n,i){(st.ans[key]??={})[n]=i;pmSetAns(st,n,i)}
function pmRemove(st,n,key){ // key: this set only; otherwise q and every set
  if(key){delete st.ans[key]?.[n];if(st.ans[key]&&!Object.keys(st.ans[key]).length)delete st.ans[key];return}
  delete st.q[n];
  for(const k in st.ans){delete st.ans[k][n];if(!Object.keys(st.ans[k]).length)delete st.ans[k]}
}
const pmClamp=(r,n)=>{n=Math.max(1,Math.floor(Number(n))||1);r=Math.min(n,Math.max(0,Math.floor(Number(r))||0));return{r,n}};
function pmSetExam(st,i,f,v){const e=st.exams[i];if(!e)return;e[f]=Number(v);Object.assign(e,pmClamp(e.r,e.n))}
function pmSetLabel(key,seed){
  let m=/^s(\d+):(\d+)$/.exec(key);
  if(m)return{g:+m[1]===seed?0:1,a:+m[1]===seed?0:-m[1],b:+m[2],t:`Set ${+m[2]+1}${+m[1]===seed?"":" · old shuffle"}`};
  m=/^f(\d*):(.*):(\d+)$/s.exec(key);
  if(m){const pg=` · page ${+m[3]+1}`;
    const cat=m[1]!==""?`Topic: ${PM_CATS[+m[1]]||"Category "+m[1]}`:"", sr=m[2]?`Search "${m[2]}"`:"";
    return{g:m[1]!==""&&!m[2]?2:3,a:+m[1]||0,s:m[2],b:+m[3],t:[cat,sr].filter(Boolean).join(" · ")+pg};}
  return{g:4,a:0,s:key,b:0,t:key};
}
const pmSortKeys=(keys,seed)=>keys.map(k=>({k,...pmSetLabel(k,seed)})).sort((x,y)=>x.g-y.g||x.a-y.a||String(x.s||"").localeCompare(y.s||"")||x.b-y.b);
function pmValid(d){ // mirrors server validation
  const ok=(v,a,b)=>Number.isInteger(v)&&v>=a&&v<=b;
  return typeof d.seed==="number"&&d.ans&&typeof d.ans==="object"&&d.q&&typeof d.q==="object"&&Array.isArray(d.exams)
   &&d.exams.every(e=>typeof e.t==="number"&&typeof e.r==="number"&&typeof e.n==="number"&&e.n>0&&e.r>=0&&e.r<=e.n)
   &&Object.values(d.q).every(e=>e&&ok(e.c,0,3)&&typeof e.t==="number")
   &&Object.values(d.ans).every(s=>s&&Object.values(s).every(v=>ok(v,0,3)))&&JSON.stringify(d).length<=262144;
}

/* ---- UI ---- */
const pm=document.querySelector("#pm"), pmS={}; // state
const pmIc=n=>`<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${PM_ICO[n]||IC[n]}"/></svg>`;
const pmDirty=()=>!!pmS.st&&JSON.stringify(pmS.st)!==pmS.orig;

function pmChips(n,chosen,att){
  const ak=att.replace(/\W/g,""); // option chips for question n; att = extra data attrs
  const x=pmQ(n), cor=x?.a;
  const head=x?`<div class="pm-qt"><span class="pm-qn">#${n}</span><div><div class="pm-np">${esc(x.q)}</div>${x.qe?`<div class="pm-en">${esc(x.qe)}</div>`:""}</div></div>`
    :`<div class="pm-qt"><span class="pm-qn">#${n}</span><div class="mut">Question ${n} is not in the question bank.</div></div>`;
  const opts=[0,1,2,3].map(i=>{
    const sel=chosen===i, cls=sel?(cor===undefined?"pm-sel":i===cor?"pm-ok":"pm-bad"):(i===cor?"pm-key":"");
    const mark=sel&&cor!==undefined?`<span class="pm-mk">${pmIc(i===cor?"check":"x")}</span>`:"";
    return`<button type="button" class="pm-opt ${cls}" data-o="${i}" data-n="${n}" ${att} aria-pressed="${sel}" data-fk="o${ak}${n}.${i}"><b>${PM_L[i]}</b><span>${x?esc(x.o?.[i]):""}${x?.oe?.[i]?`<em>${esc(x.oe[i])}</em>`:""}</span>${mark}</button>`}).join("");
  return head+`<div class="pm-opts" role="group" aria-label="Answer for question ${n}">${opts}</div>`;
}
const pmCard=(n,c,att,rmLabel,extra="",ak=a=>a.replace(/\W/g,""))=>`<div class="pm-q">${pmChips(n,c,att)}<div class="pm-qf">${extra}<button type="button" class="btn ghost pm-rm" data-rm="${n}" ${att} data-fk="r${ak(att)}${n}">${pmIc("trash")}${rmLabel}</button></div></div>`;

function pmSets(){
  const st=pmS.st, keys=pmSortKeys(Object.keys(st.ans).filter(k=>Object.keys(st.ans[k]).length),st.seed);
  if(!keys.length)return`<div class="empty">No practice set answers yet.</div>`;
  const done=keys.filter(x=>Object.keys(st.ans[x.k]).length>=PM_SET).length;
  return`<p class="pm-sum"><b>${keys.length}</b> sets started · <b>${done}</b> completed (${PM_SET}+ answered)</p>`+keys.map(x=>{
    const a=st.ans[x.k], ns=Object.keys(a).map(Number).sort((p,q)=>p-q), cor=ns.filter(n=>pmQ(n)&&pmQ(n).a===a[n]).length, open=pmS.open.has(x.k), id="pm-s"+keys.indexOf(x);
    return`<section class="pm-set card"><div class="pm-sh"><button type="button" class="pm-tg" data-set="${esc(x.k)}" aria-expanded="${open}" aria-controls="${id}" data-fk="t${esc(x.k)}">${pmIc(open?"down":"right")}<span class="pm-st">${esc(x.t)}</span><span class="pm-sm"><span class="badge b-info">${ns.length} answered</span> <span class="badge b-ok">${cor} correct</span></span><span class="pm-bar" role="img" aria-label="${ns.length} of ${PM_SET} answered"><i style="width:${Math.min(100,ns.length/PM_SET*100)}%"></i></span></button>
      <button type="button" class="btn red pm-rs" data-reset="${esc(x.k)}" data-fk="x${esc(x.k)}">${pmIc("eraser")}Reset set</button></div>
      ${open?`<div class="pm-sb" id="${id}">${ns.map(n=>pmCard(n,a[n],`data-set="${esc(x.k)}"`,"Remove from set")).join("")}</div>`:""}</section>`}).join("");
}

function pmAnswers(){
  const st=pmS.st, all=Object.entries(st.q).map(([n,v])=>({n:+n,c:v.c,t:v.t})).sort((a,b)=>b.t-a.t);
  const st2=n=>{const x=pmQ(n.n);return x?(x.a===n.c?"c":"w"):"?"}, cw=all.filter(e=>st2(e)==="w").length, cc=all.filter(e=>st2(e)==="c").length;
  const term=pmS.term.trim().toLowerCase(), f=pmS.filter;
  const list=all.filter(e=>{
    if(f==="w"&&st2(e)!=="w"||f==="c"&&st2(e)!=="c")return false;
    if(!term)return true;
    if(/^#?\d+$/.test(term))return String(e.n)===term.replace("#","");
    const x=pmQ(e.n);return!!x&&[x.q,x.qe,...(x.o||[]),...(x.oe||[])].some(s=>String(s||"").toLowerCase().includes(term))});
  const shown=list.slice(0,pmS.show), mx=(typeof Q!=="undefined"?Q.length:999);
  const fb=(k,l,c)=>`<button type="button" class="pm-f" data-filter="${k}" aria-pressed="${f===k}" data-fk="f${k}">${l} <span>${c}</span></button>`;
  return`<div class="pm-add"><label class="pm-lb">Add answer by question number</label><div class="pm-addr"><input class="in sm" id="pm-an" type="number" min="1" max="${mx}" inputmode="numeric" placeholder="No." aria-label="Question number" value="${esc(pmS.addN)}" data-fk="an">
    <select class="in sm pm-pick" id="pm-ac" aria-label="Chosen option">${PM_L.map((l,i)=>`<option value="${i}"${+pmS.addC===i?" selected":""}>${l}</option>`).join("")}</select><button type="button" class="btn soft" data-add="1" data-fk="add">${pmIc("plus")}Add</button></div></div>
  <div class="pm-tool"><div class="search">${pmIc("search")}<input class="in" id="pm-search" type="search" placeholder="Search number or text" aria-label="Search answers" value="${esc(pmS.term)}" data-fk="search"></div>
   <div class="pm-fs" role="group" aria-label="Filter">${fb("a","All",all.length)}${fb("w","Wrong",cw)}${fb("c","Correct",cc)}</div></div>`
  +(!all.length?`<div class="empty">No answers recorded yet.</div>`:!list.length?`<div class="empty">No answers match.</div>`
   :shown.map(e=>pmCard(e.n,e.c,"",  "Remove everywhere",`<span class="mut pm-when">${esc(date(e.t))}</span>`)).join("")
    +(list.length>shown.length?`<div class="pm-more"><button type="button" class="btn soft" data-more="1" data-fk="more">Show more (${list.length-shown.length} left)</button></div>`:""));
}

function pmExams(){
  const ex=pmS.st.exams, idx=ex.map((e,i)=>i).sort((a,b)=>ex[b].t-ex[a].t);
  const pass=ex.filter(e=>e.r*100>=e.n*60).length;
  const row=i=>{const e=ex[i],p=e.r*100>=e.n*60;
    return`<div class="pm-ex"><span class="pm-exd">${esc(date(e.t))}</span><span class="pm-exs"><input class="in sm" type="number" min="0" max="${e.n}" value="${e.r}" data-ex="${i}" data-f="r" aria-label="Score, exam ${esc(date(e.t))}"><span class="mut" aria-hidden="true">/</span><input class="in sm" type="number" min="1" value="${e.n}" data-ex="${i}" data-f="n" aria-label="Total questions, exam ${esc(date(e.t))}"><span class="mut">${Math.round(e.r/e.n*100)}%</span></span>
      <span class="badge ${p?"b-ok":"b-bad"}">${p?"Passed":"Failed"}</span><button type="button" class="iconbtn" data-exdel="${i}" aria-label="Delete exam ${esc(date(e.t))}" data-fk="xd${i}">${pmIc("trash")}</button></div>`};
  return`<p class="pm-sum"><b>${ex.length}</b> exams · pass rate <b>${ex.length?Math.round(pass/ex.length*100)+"%":"—"}</b> (pass mark 60%). Only scores are stored, not the individual exam answers.</p>
  <div class="pm-ex pm-exnew"><span class="pm-exd">Add exam result (now)</span><span class="pm-exs"><input class="in sm" id="pm-er" type="number" min="0" placeholder="Score" aria-label="New exam score" value="${esc(pmS.addR)}" data-fk="er"><span class="mut" aria-hidden="true">/</span><input class="in sm" id="pm-en" type="number" min="1" placeholder="Total" aria-label="New exam total" value="${esc(pmS.addT)}" data-fk="en"></span><span></span><button type="button" class="btn soft" data-exadd="1" data-fk="exadd">${pmIc("plus")}Add</button></div>`
  +(ex.length?idx.map(row).join(""):`<div class="empty">No exam results yet.</div>`);
}

function pmRender(){
  const body=$("#pm .pm-body"); if(!body)return;
  const sc=body.scrollTop, ae=document.activeElement, fk=pm.contains(ae)&&ae.dataset?.fk, cs=ae?.selectionStart, ce=ae?.selectionEnd;
  const st=pmS.st, tabs=[["sets","Sets",Object.values(st.ans).filter(a=>Object.keys(a).length).length],["answers","Answers",Object.keys(st.q).length],["exams","Exams",st.exams.length]];
  $("#pm .pm-tabs").innerHTML=tabs.map(([k,l,c])=>`<button type="button" role="tab" id="pm-t-${k}" aria-selected="${pmS.tab===k}" aria-controls="pm-panel" tabindex="${pmS.tab===k?0:-1}" data-tab="${k}">${l} <span class="pm-ct">${c}</span></button>`).join("");
  body.setAttribute("aria-labelledby","pm-t-"+pmS.tab);
  body.innerHTML=`<p class="pm-note">${pmIc("alert")}<span>Changes reach the user's phone the next time the app opens. If the app is open right now, it may overwrite your edits when it next saves.</span></p>`+(pmS.tab==="sets"?pmSets():pmS.tab==="answers"?pmAnswers():pmExams());
  const d=pmDirty();
  $("#pm .pm-state").textContent=d?"Unsaved changes":"No changes";$("#pm .pm-state").classList.toggle("pm-dirty",d);
  $("#pm [data-save]").disabled=!d||pmS.saving;$("#pm [data-discard]").disabled=!d||pmS.saving;
  body.scrollTop=sc;
  if(fk){const el=[...body.querySelectorAll("[data-fk]"),...$("#pm .pm-tabs").querySelectorAll("button")].find(e=>e.dataset.fk===fk);
    if(el){el.focus({preventScroll:true});if(cs!=null&&el.setSelectionRange&&el.type!=="number"&&el.type!=="search"||cs!=null&&el.type==="search")try{el.setSelectionRange(cs,ce)}catch{}}}
}

async function pmClose(force){
  if(!force&&pmDirty()&&!await confirmBox("Discard your unsaved changes?","Discard"))return;
  pmS.st=null;pm.close();
}
async function pmSave(){
  if(!pmValid(pmS.st))return toast("Data is invalid, not saved",false);
  pmS.saving=true;pmRender();
  try{await api({action:"setprogress",email:pmS.email,data:pmS.st});pmS.orig=JSON.stringify(pmS.st);toast("Progress saved");loadUsers()}
  catch(e){toast(say(e),false)}
  pmS.saving=false;pmRender();
}

function pmInit(){
  if(pm._init)return;pm._init=1;
  pm.addEventListener("cancel",e=>{e.preventDefault();pmClose()});
  pm.addEventListener("click",async e=>{
    if(e.target===pm)return pmClose();
    const b=e.target.closest("button");if(!b||!pmS.st)return;const d=b.dataset,st=pmS.st;
    if("close" in d)return pmClose();
    if("save" in d)return pmSave();
    if("discard" in d){if(await confirmBox("Discard all unsaved changes?","Discard"))Object.assign(st,JSON.parse(pmS.orig));return pmRender()}
    if(d.tab){pmS.tab=d.tab}
    else if(d.set&&b.classList.contains("pm-tg")){pmS.open.has(d.set)?pmS.open.delete(d.set):pmS.open.add(d.set)}
    else if(d.reset){if(!await confirmBox(`Reset ${pmSetLabel(d.reset,st.seed).t}? All answers in this set are deleted.`,"Reset set"))return;delete st.ans[d.reset];pmS.open.delete(d.reset)}
    else if(d.rm){pmRemove(st,+d.rm,d.set)}
    else if(d.o!==undefined&&d.n){pmSetAns(st,+d.n,+d.o)}
    else if(d.filter){pmS.filter=d.filter;pmS.show=PM_PAGE}
    else if("more" in d){pmS.show+=PM_PAGE}
    else if("add" in d){const n=Number(pmS.addN),mx=typeof Q!=="undefined"?Q.length:Infinity;
      if(!Number.isInteger(n)||n<1||n>mx)return toast(`Enter a question number from 1 to ${mx}`,false);
      pmSetAns(st,n,+pmS.addC);pmS.addN="";pmS.term="";pmS.filter="a";toast(`Answer saved for question ${n} (not yet saved to the user)`)}
    else if("exadd" in d){const n=Number(pmS.addT),r=Number(pmS.addR);
      if(!Number.isInteger(n)||n<1||!Number.isInteger(r)||r<0||r>n)return toast("Enter a score between 0 and the total, and a total of at least 1",false);
      st.exams.push({t:Date.now(),r,n});pmS.addR=pmS.addT=""}
    else if(d.exdel!==undefined){st.exams.splice(+d.exdel,1)}
    else return;
    pmRender();
  });
  pm.addEventListener("input",e=>{const t=e.target;
    if(t.id==="pm-search"){pmS.term=t.value;pmS.show=PM_PAGE;pmRender()}
    else if(t.id==="pm-an")pmS.addN=t.value;else if(t.id==="pm-ac")pmS.addC=t.value;
    else if(t.id==="pm-er")pmS.addR=t.value;else if(t.id==="pm-en")pmS.addT=t.value});
  pm.addEventListener("change",e=>{const t=e.target;
    if(t.dataset.ex!==undefined&&pmS.st){pmSetExam(pmS.st,+t.dataset.ex,t.dataset.f,t.value);pmRender()}});
}

async function openManager(email,name){
  pmInit();Object.assign(pmS,{email,st:null,orig:"",tab:"sets",open:new Set,term:"",filter:"a",show:PM_PAGE,addN:"",addC:"0",addR:"",addT:"50",saving:false});
  pm.innerHTML=`<div class="pm-head">${av(name)}<div class="pm-who"><h2>${esc(name)}</h2><div class="mut">${esc(email)}</div></div><button type="button" class="iconbtn" data-close="1" aria-label="Close">${pmIc("x")}</button></div>
   <div class="pm-tabs" role="tablist" aria-label="Progress sections"></div>
   <div class="pm-body" id="pm-panel" role="tabpanel"><div class="empty" role="status">Loading progress…</div></div>
   <div class="pm-foot"><span class="pm-state" role="status">No changes</span><button type="button" class="btn ghost" data-discard="1" disabled>${pmIc("undo")}Discard</button><button type="button" class="btn" data-save="1" disabled>Save changes</button></div>`;
  pm.showModal();pm.focus();
  try{
    const r=await api({action:"progress",email});if(pmS.email!==email||!pm.open)return;
    const d=r.data&&typeof r.data==="object"?r.data:{};
    pmS.st={...d,seed:typeof d.seed==="number"?d.seed:Math.floor(Math.random()*2**31),ans:d.ans||{},q:d.q||{},exams:Array.isArray(d.exams)?d.exams:[]};
    pmS.orig=JSON.stringify(pmS.st); // normalised so an untouched edit is not "dirty"
    pmRender();
  }catch(e){toast(say(e),false);pm.close()}
}
