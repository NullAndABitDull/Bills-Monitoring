const $=s=>document.querySelector(s);
const DEFAULT_CATS=['Utilities','Education','Internet','Transport','Subscriptions','Rent & Living'];
let bills=[],cats=[...DEFAULT_CATS],db,view='All',catFilter='All',scopeFilter='All',only,paying;
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const parse=s=>{const[y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)};
function dueOf(b,k=b.k){const d=parse(b.start),n=b.n*k;
 if(b.rep==='d')d.setDate(d.getDate()+n);
 if(b.rep==='w')d.setDate(d.getDate()+7*n);
 if(b.rep==='m'){const day=d.getDate();d.setDate(1);d.setMonth(d.getMonth()+n);d.setDate(Math.min(day,new Date(d.getFullYear(),d.getMonth()+1,0).getDate()))}
 return iso(d)}
const days=s=>Math.round((parse(s)-parse(iso(new Date())))/864e5);
const peso=n=>'₱'+Number(n).toLocaleString('en-PH',{minimumFractionDigits:2});
const esc=s=>String(s).replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';');
const req=r=>new Promise((ok,no)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
function save(){const t=db.transaction('s','readwrite');const st=t.objectStore('s');st.put(bills,'bills');st.put(cats,'cats');
 t.onabort=()=>alert('Not saved. Your iPhone may be out of storage.');render()}
const active=b=>!(b.rep==='none'&&b.pays.length);

function syncThemeBtn(){
 const isDark=document.documentElement.getAttribute('data-theme')==='dark';
 $('#theme-toggle')?.setAttribute('aria-checked',String(isDark));
}
function toggleTheme(){
 const isDark=document.documentElement.getAttribute('data-theme')==='dark';
 const next=isDark?'light':'dark';
 document.documentElement.setAttribute('data-theme',next);
 try{localStorage.setItem('bills-theme',next)}catch{}
 syncThemeBtn();
}


function syncGlide(container, selector, instant=false){
 if(!container)return;
 container.classList.add('has-glide');
 let pill=container.querySelector('.glide-pill');
 if(!pill){
  pill=document.createElement('span');
  pill.className='glide-pill';
  pill.setAttribute('aria-hidden','true');
  container.prepend(pill);
 }
 const activeBtn=container.querySelector(selector+'[aria-pressed="true"]');
 if(!activeBtn){pill.style.opacity='0';return}
 pill.style.opacity='1';
 const x=activeBtn.offsetLeft,y=activeBtn.offsetTop,w=activeBtn.offsetWidth,h=activeBtn.offsetHeight;
 if(instant){
  const prev=pill.style.transition;
  pill.style.transition='none';
  pill.style.transform=`translate3d(${x}px,${y}px,0)`;
  pill.style.width=w+'px';
  pill.style.height=h+'px';
  pill.getBoundingClientRect();
  pill.style.transition=prev||'';
 }else{
  pill.style.transform=`translate3d(${x}px,${y}px,0)`;
  pill.style.width=w+'px';
  pill.style.height=h+'px';
 }
}

function render(){
 const scopeOf=b=>(b.scope==='non-personal'?'non-personal':'personal');
 const matchScope=b=>scopeFilter==='All'||scopeOf(b)===scopeFilter;
 const matchCat=b=>catFilter==='All'||(b.cat||'')===catFilter;
 const allOpen=bills.filter(active).sort((a,b)=>dueOf(a).localeCompare(dueOf(b)));
 const open=allOpen.filter(b=>matchScope(b)&&matchCat(b));
 const near=open.filter(b=>days(dueOf(b))<=7);
 const scopeLbl=scopeFilter==='personal'?'Personal':scopeFilter==='non-personal'?'Non-personal':'';
 const kpiParts=['Due ≤ 7 days / Overdue'];
 if(scopeLbl)kpiParts.push(scopeLbl);
 if(catFilter!=='All')kpiParts.push(catFilter);
 $('#sum-label').textContent=kpiParts.join(' · ');
 const scopeEl=$('#scope-bar');
 if(!scopeEl.querySelector('button'))scopeEl.innerHTML=[['All','All'],['personal','Personal'],['non-personal','Non-personal']].map(([v,t])=>`<button class="scope-chip" data-scope="${v}" aria-pressed="${scopeFilter===v}">${t}</button>`).join('');
 else scopeEl.querySelectorAll('button').forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.scope===scopeFilter)));
 syncGlide(scopeEl,'.scope-chip');
 $('#sum').textContent=peso(near.reduce((t,b)=>t+ +b.amt,0));
 const navEl=$('#nav');
 if(!navEl.querySelector('button'))navEl.innerHTML=['All','Recurring','One-off','Paid'].map(v=>`<button data-v="${v}" aria-pressed="${v===view}">${v}</button>`).join('');
 else navEl.querySelectorAll('button').forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.v===view)));
 syncGlide(navEl,'button');
 // Category filter pills with counts
 const chipCounts={};
 allOpen.forEach(b=>{if(b.cat)chipCounts[b.cat]=(chipCounts[b.cat]||0)+1});
 const barHtml=[
  `<button class="cat-chip" data-cat="All" aria-pressed="${catFilter==='All'}">All</button>`,
  ...cats.map(c=>`<button class="cat-chip" data-cat="${esc(c)}" aria-pressed="${catFilter===c}">${esc(c)}${chipCounts[c]?` (${chipCounts[c]})`:''}</button>`),
  `<button class="cat-chip cat-manage-chip" id="manage-cats-chip" type="button">Manage</button>`
 ].join('');
 $('#cat-bar').innerHTML=barHtml;

 let h='';
 if(view==='Paid'){
  h=bills.filter(b=>(!only||b.id===only)&&matchScope(b)&&matchCat(b)).flatMap(b=>b.pays.map((p,i)=>({b,p,i}))).sort((x,y)=>y.p.on.localeCompare(x.p.on)).map(({b,p,i})=>card(p.due,`<div class="bill-head"><b>${esc(b.name)}</b><b class="amt">${peso(p.amt)}</b></div><div class="bill-meta"><span class="pill scope">${scopeOf(b)==='non-personal'?'Non-personal':'Personal'}</span>${b.cat?`<span class="pill cat">${esc(b.cat)}</span>`:''}<small>Paid ${p.on}</small></div>${p.file?.startsWith('data:image')?`<button class="thumb" data-a="see" data-id="${b.id}" data-i="${i}" aria-label="View receipt"><img src="${p.file}" alt=""></button>`:''}
   <div class="row">${p.file?`<button data-a="see" data-id="${b.id}" data-i="${i}">View receipt</button>`:''}${i===b.pays.length-1?`<button data-a="undo" data-id="${b.id}">Undo</button>`:''}<button data-a="del" data-id="${b.id}">Delete</button></div>`)).join('');
 }else{
  h=open.filter(b=>view==='All'||(view==='Recurring')===(b.rep!=='none')).map(b=>{const due=dueOf(b),n=days(due);
   const s=n<0?['late',`Overdue ${-n}d`]:n===0?['soon','Due today']:n<=3?['soon',`Due in ${n}d`]:['',`In ${n} days`];
   const r=b.rep==='none'?'One-off':`Every ${b.n} ${({d:'day',w:'week',m:'month'})[b.rep]}${b.n>1?'s':''}`;
   return card(due,`<div class="bill-head"><b>${esc(b.name)}</b><b class="amt">${peso(b.amt)}</b></div><div class="bill-meta"><span class="pill ${s[0]}">${s[1]}</span><span class="pill scope">${scopeOf(b)==='non-personal'?'Non-personal':'Personal'}</span>${b.cat?`<span class="pill cat">${esc(b.cat)}</span>`:''}<small>· ${r}</small></div>
    <div class="row">${[['rcpt','Upload receipt','main'],['paid','Mark Paid'],['cal','Calendar'],['hist','History'],['edit','Edit']].map(([a,t,c])=>`<button class="${c||''}" data-a="${a}" data-id="${b.id}">${t}</button>`).join('')}</div>`)}).join('');
 }
 const one=view==='Paid'&&bills.find(b=>b.id===only);
 $('#list').innerHTML=(one?`<h2>${esc(one.name)} history</h2>`:'')+(h||`<p>${view==='Paid'?'No payments yet.':catFilter!=='All'?`No unpaid bills in ${esc(catFilter)}.`:'No unpaid bills here. Tap Add bill to add one.'}</p>`)}
function card(due,body){const d=parse(due);return `<article class="bill"><div class="date">${d.toLocaleString('en',{month:'short'})}<b>${d.getDate()}</b></div><div>${body}</div></article>`}

function pay(b,file){const due=dueOf(b);b.pays.push({due,amt:b.amt,on:iso(new Date()),file});if(b.rep!=='none')b.k++;save()}

function form(b){const defScope=scopeFilter==='non-personal'?'non-personal':'personal';const x=b||{name:'',amt:'',rep:'m',n:1,cat:catFilter!=='All'?catFilter:'',scope:defScope},d=$('#dlg');const curScope=x.scope==='non-personal'?'non-personal':'personal';
 const catOpts=['<option value="">Uncategorized</option>',...cats.map(c=>`<option value="${esc(c)}" ${c===(x.cat||'')?'selected':''}>${esc(c)}</option>`)].join('');
 d.innerHTML=`<div class="dialog-panel"><form method="dialog">
 <div class="dialog-head"><h2>${b?'Edit bill':'New bill'}</h2><button class="dialog-close" value="no" formnovalidate aria-label="Close">×</button></div>
 <div class="dialog-body">
  <label>Bill name<input name="name" required placeholder="e.g. Meralco Electric" value="${esc(x.name)}"></label>
  <div class="dialog-grid">
   <label>Category<select name="cat">${catOpts}</select></label>
   <label>Type<select name="scope"><option value="personal" ${curScope==='personal'?'selected':''}>Personal</option><option value="non-personal" ${curScope==='non-personal'?'selected':''}>Non-personal</option></select></label>
  </div>
  <div class="dialog-grid">
   <label>Amount (₱)<input name="amt" type="number" step="0.01" min="0" inputmode="decimal" required placeholder="0.00" value="${x.amt}"></label>
   <label>Next due date<input name="due" type="date" required value="${b?dueOf(b):iso(new Date())}"></label>
  </div>
  <div class="dialog-grid">
   <label>Repeats<select name="rep">${[['none','Never (one-off)'],['d','Days'],['w','Weeks'],['m','Months']].map(([v,t])=>`<option value="${v}" ${v===x.rep?'selected':''}>${t}</option>`).join('')}</select></label>
   <label>Interval<input name="n" type="number" min="1" step="1" value="${x.n}" required></label>
  </div>
 </div>
 <div class="dialog-footer">${b?'<button value="del" formnovalidate style="margin-right:auto;color:var(--late)">Delete</button>':''}<button value="no" formnovalidate>Cancel</button><button class="main" value="ok">Save bill</button></div>
 </form></div>`;
 d.returnValue='';d.showModal();
 d.onclose=()=>{const v=d.returnValue;
  if(v==='del'&&confirm('Delete this bill and its receipts?')){bills=bills.filter(y=>y!==b);save()}
  if(v!=='ok')return;
  const f=Object.fromEntries(new FormData(d.querySelector('form')));
  const t=b||{id:String(Date.now()),k:0,pays:[]};
  if(!b||f.due!==dueOf(b)||f.rep!==b.rep||+f.n!==b.n){t.start=f.due;t.k=0}
  Object.assign(t,{name:f.name.trim(),amt:+f.amt,rep:f.rep,n:+f.n,cat:f.cat||'',scope:f.scope==='non-personal'?'non-personal':'personal'});
  if(!b)bills.push(t);save()}}

function openCats(){
 const d=$('#dlg');
 d.onclose=null;
 const draw=()=>{
  const counts={};
  bills.forEach(b=>{if(b.cat)counts[b.cat]=(counts[b.cat]||0)+1});
  const rows=cats.map((c,i)=>`<div class="cat-item">
   <div class="cat-item-info"><span class="cat-item-name">${esc(c)}</span><span class="cat-item-count">${counts[c]||0} bill${counts[c]===1?'':'s'}</span></div>
   <div class="cat-item-actions">
    <button type="button" data-ce="${i}">Edit</button>
    <button type="button" class="cat-del" data-cd="${i}">Delete</button>
   </div>
  </div>`).join('')||'<p style="color:var(--mute);margin:6px 0">No categories yet. Add one above.</p>';
  d.innerHTML=`<div class="dialog-panel">
   <div class="dialog-head"><h2>Manage Categories</h2><form method="dialog"><button class="dialog-close" aria-label="Close">×</button></form></div>
   <form class="cat-add-row" id="cat-add-form">
    <input id="cat-new" placeholder="New category (e.g. Health)" required>
    <button class="main" type="submit">+ Add</button>
   </form>
   <div class="cat-list">${rows}</div>
   <div class="dialog-footer"><form method="dialog"><button class="main">Done</button></form></div>
  </div>`;
  d.querySelector('#cat-add-form').onsubmit=e=>{
   e.preventDefault();
   const name=d.querySelector('#cat-new').value.trim();
   if(!name)return;
   if(cats.some(x=>x.toLowerCase()===name.toLowerCase())){alert('Category already exists.');return}
   cats.push(name);save();draw();
  };
  d.querySelectorAll('[data-ce]').forEach(btn=>btn.onclick=()=>{
   const i=+btn.dataset.ce,old=cats[i];
   const next=prompt('Rename category:',old)?.trim();
   if(!next||next===old)return;
   if(cats.some((x,j)=>j!==i&&x.toLowerCase()===next.toLowerCase())){alert('Category already exists.');return}
   cats[i]=next;
   bills.forEach(b=>{if(b.cat===old)b.cat=next});
   if(catFilter===old)catFilter=next;
   save();draw();
  });
  d.querySelectorAll('[data-cd]').forEach(btn=>btn.onclick=()=>{
   const i=+btn.dataset.cd,old=cats[i],used=counts[old]||0;
   const msg=used?`Delete "${old}"? ${used} bill${used===1?'':'s'} will become Uncategorized.`:`Delete "${old}"?`;
   if(!confirm(msg))return;
   cats.splice(i,1);
   bills.forEach(b=>{if(b.cat===old)b.cat=''});
   if(catFilter===old)catFilter='All';
   save();draw();
  });
 };
 draw();
 d.showModal();
}

function ics(b){const due=dueOf(b),day=+b.start.slice(8),ymd=due.replace(/-/g,'');
 let rule='';
 if(b.rep!=='none'){rule='RRULE:FREQ='+({d:'DAILY',w:'WEEKLY',m:'MONTHLY'})[b.rep]+';INTERVAL='+b.n;
  if(b.rep==='m'&&day>28)rule+=';BYMONTHDAY='+Array.from({length:day-27},(_,i)=>28+i)+';BYSETPOS=-1'}
 const title=('Pay '+b.name+' '+peso(b.amt)).replace(/([\\;,])/g,'\\$1');
 const alarm=t=>['BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:'+title,'TRIGGER:'+t,'END:VALARM'];
 return ['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Bills//EN','BEGIN:VEVENT','UID:'+b.id+'@bills','DTSTAMP:'+new Date().toISOString().replace(/[-:]|\.\d+/g,''),
 'DTSTART:'+ymd+'T090000','DURATION:PT15M','SUMMARY:'+title,rule,...alarm('-P3D'),...alarm('-P1D'),...alarm('PT0M'),'END:VEVENT','END:VCALENDAR'].filter(Boolean).join('\r\n')}
function send(text,name,type){const file=new File([text],name,{type});
 if(navigator.canShare?.({files:[file]}))return navigator.share({files:[file]}).catch(e=>{if(e.name!=='AbortError')download(file)});
 download(file)}
function download(file){const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download=file.name;a.click()}

const read=f=>new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=no;r.readAsDataURL(f)});
async function shrink(f){if(!f.type.startsWith('image/'))return read(f);
 const i=new Image();i.src=await read(f);await i.decode();
 const s=Math.min(1,1600/Math.max(i.width,i.height)),c=document.createElement('canvas');c.width=i.width*s;c.height=i.height*s;
 c.getContext('2d').drawImage(i,0,0,c.width,c.height);return c.toDataURL('image/jpeg',.8)}

document.onclick=e=>{if(!e.target.closest('#menu'))$('#menu').open=false;const t=e.target.closest('button');if(!t||t.closest('dialog'))return;
 if(t.id==='add')return form();
 if(t.id==='theme-toggle'){toggleTheme();return}
 if(t.id==='manage-cats'||t.id==='manage-cats-chip'){$('#menu').open=false;return openCats()}
 if(t.closest('#menu'))$('#menu').open=false;
 if(t.id==='clear'){if(prompt('This deletes all bills, history and receipts on this phone. Back up first if unsure. Type DELETE to confirm.')?.trim().toUpperCase()==='DELETE'){bills=[];view='All';catFilter='All';scopeFilter='All';only=null;save()}return}
 if(t.id==='backup')return send(JSON.stringify({app:'bills',bills,cats}),'bills-backup-'+iso(new Date())+'.json','application/json');
 if(t.dataset.scope!==undefined){scopeFilter=t.dataset.scope;return render()}
 if(t.dataset.cat!==undefined){catFilter=t.dataset.cat;return render()}
 if(t.dataset.v){view=t.dataset.v;only=null;return render()}
 const b=bills.find(x=>x.id===t.dataset.id),a=t.dataset.a;if(!b)return;
 if(a==='edit')form(b);
 if(a==='hist'){view='Paid';only=b.id;render();scrollTo(0,0)}
 if(a==='cal')send(ics(b),'bill.ics','text/calendar');
 if(a==='rcpt'){paying={b,due:dueOf(b)};$('#pick').click()}
 if(a==='paid'&&confirm('Mark as paid without a receipt?'))pay(b);
 if(a==='undo'&&confirm('Undo this payment and remove its receipt?')){b.pays.pop();if(b.rep!=='none'&&b.k>0)b.k--;save()}
 if(a==='del'&&confirm('Delete this bill, its history and receipts?')){bills=bills.filter(y=>y!==b);save()}
 if(a==='see')see(b.pays[t.dataset.i].file)};
async function see(url){const d=$('#dlg'),blob=await(await fetch(url)).blob(),u=URL.createObjectURL(blob);
 d.onclose=null;d.innerHTML=`<div class="dialog-panel"><div class="dialog-head"><h2>Receipt</h2><form method="dialog"><button class="dialog-close" aria-label="Close">×</button></form></div>`+(url.startsWith('data:image')?`<img src="${u}" alt="Receipt">`:`<p><a href="${u}" target="_blank">Open PDF receipt</a></p>`)+'<div class="dialog-footer"><form method="dialog"><button class="main">Close</button></form></div></div>';d.showModal()}
$('#pick').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f||!paying)return;
 try{const file=await shrink(f);if(dueOf(paying.b)===paying.due)pay(paying.b,file)}catch{alert('Could not read that file. Try a screenshot or PDF.')}};
$('#restore').onchange=async e=>{$('#menu').open=false;const f=e.target.files[0];e.target.value='';if(!f)return;
 try{const j=JSON.parse(await f.text());if(j.app!=='bills'||!Array.isArray(j.bills))throw 0;
  if(confirm('Replace everything here with this backup?')){bills=j.bills;if(Array.isArray(j.cats))cats=j.cats;catFilter='All';save()}}catch{alert('That is not a Bills backup file.')}};

(async()=>{syncThemeBtn();try{const o=indexedDB.open('bills',1);o.onupgradeneeded=()=>o.result.createObjectStore('s');db=await req(o);
 const tx=db.transaction('s');
 bills=await req(tx.objectStore('s').get('bills'))||[];
 const savedCats=await req(tx.objectStore('s').get('cats'));
 if(Array.isArray(savedCats))cats=savedCats;
 render();
 navigator.storage?.persist?.()}catch{document.body.textContent='Could not open your saved bills. Close the app and reopen it.'}})();
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&db)render()});
window.addEventListener('resize',()=>{syncGlide($('#nav'),'button',true);syncGlide($('#scope-bar'),'.scope-chip',true)});
navigator.serviceWorker?.register('sw.js').then(r=>r.update()).catch(()=>{});
