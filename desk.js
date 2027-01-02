// Job Desk v2: Search sorts jobs into Email Apply, Pending and Applied
(()=>{
TABS.splice(0,TABS.length,['sr','Search'],['em','Email Apply'],['pd','Pending'],['ap','Applied'],['wi','Walk-in'],['cv','CVs']);
RX.Gulf=new RegExp(RX.Gulf.source+'|\\bAE\\b','i');
const REG=['All','Gulf','Canada','America','Europe','Worldwide','Other'];
let F={};try{F=JSON.parse(localStorage.getItem('jd_found'))||{}}catch(e){}
let RG='All',SORT='region',PER='all',FQ='',LAST='',BUSY=false,SENDING=false,LIST=[];
const SEL=new Set(),low=s=>String(s||'').trim().toLowerCase();
const nk=(t,c,u)=>!c||/confidential/i.test(c)?low(u||t):(t+'|'+c).toLowerCase().replace(/[^\p{L}\p{N}|]/gu,'');
const good=e=>/^[\w.+-]+@[\w-]+(\.[\w-]+)+$/.test(String(e||'').trim())&&!/accommodat|privacy|no-?reply|support|abuse|dpo@|legal|example|unsubscribe/i.test(e);
const done=j=>X.done.has(j.k);
const save=()=>{try{localStorage.setItem('jd_found',JSON.stringify(F));localStorage.setItem('jd_ap',JSON.stringify(AP))}catch(e){toast('Phone storage is full',4000)}};

function all(){const out=[],seen=new Set();
 const put=j=>{const n=nk(j.t,j.c,j.u);if(seen.has(n))return;seen.add(n);out.push(j)};
 const sheet=X.all.map(o=>{const x=o.r;return{k:o.k,o,t:x['Job Title'],c:x.Company,l:x.Location,d:o.d,src:x.Portal,u:x['Apply Link'],em:x.Email,rg:regs(x.Location,isRem(x)?'Worldwide':'Gulf')}});
 sheet.filter(done).forEach(put);sheet.forEach(put);
 Object.entries(F).forEach(([k,v])=>put({k,...v}));
 Object.entries(AP).forEach(([k,v])=>{if(v.s&&v.t)put({k,t:v.t,c:v.c,l:v.l,u:v.u,d:pd(v.d),src:'',rg:regs(v.l,'Other')})});
 return out}

async function mark(j,s){AP[j.k]={s,d:today(),t:j.t,c:j.c,l:j.l,u:j.u};s?X.done.add(j.k):X.done.delete(j.k);save();
 if(!j.o)return;const m=(sheet,row,values)=>api('mark',{sheet,row,values}),e=X.easy.get(j.k),f=X.form.get(j.k);
 try{if(e)await m('Easy Apply',e._row,{'Applied?':!!s,'Date Applied':s?today():''});if(f)await m('Fill-up Forms',f._row,{'Form Status':s?'Submitted':'Not started','Date Submitted':s?today():''});await m('Search',j.o.r._row,{Status:s})}catch(x){toast('Saved on this device only: '+x.message,5000)}}

async function send(list){if(SENDING||!list.length)return;list=list.slice(0,50);
 if(!confirm('Send '+list.length+' application email(s) with your CV?\n\n'+list.map(j=>j.em+' : '+j.t).join('\n')))return;
 SENDING=true;toast('Sending... keep this page open');
 const same=(r,j)=>low(r.Email)===low(j.em)&&low(r['Job Title'])===low(j.t),went=r=>!!r&&(/sent|applied/i.test(r.Status||'')||!!r['Sent Date']);
 let ok=0,err='';
 try{let d=await api('data');const cv=t=>(d.cv.find(r=>r.Type===t)||{}).Name||'';let row=Math.max(1,...d.direct.map(r=>r._row));
  for(const j of list)if(!d.direct.some(r=>same(r,j)))await api('mark',{sheet:'Direct Apply',row:++row,values:{Company:j.c,'Job Title':j.t,Email:j.em.trim(),'Apply Link':j.u||'','CV Style':cv('CV Style'),'Cover Letter':cv('Cover Letter')}});
  d=await api('data');
  const pick=list.map(j=>({j,r:d.direct.find(r=>same(r,j))})).filter(p=>p.r),rows=pick.filter(p=>!went(p.r)).map(p=>p.r._row);
  if(rows.length)try{await api('send',{rows})}catch(x){err=x.message}
  d=await api('data');
  for(const p of pick)if(went(d.direct.find(r=>r._row===p.r._row&&same(r,p.j)))){await mark(p.j,'Applied by email');SEL.delete(p.j.k);ok++}
 }catch(x){err=x.message}
 SENDING=false;
 toast(ok+' of '+list.length+' confirmed sent'+(ok<list.length?'. Check Gmail Sent before trying the rest again':'')+(err?' ('+err+')':''),9000);
 try{D=await api('data');prep()}catch(e){}draw()}

async function search(){if(BUSY)return;const kw=$('#kw').value.trim(),days=+$('#dy').value||3,set={keywords:kw,location:$('#lc').value,days,remote:$('#rmo').value==='Yes'};
 BUSY=true;draw();const before=new Set(all().map(j=>nk(j.t,j.c,j.u))),bad=[],found=[];
 const terms=(kw||'accounts receivable').split(',').map(s=>s.trim()).filter(Boolean);
 const has=t=>terms.some(k=>low(k).split(/\s+/).every(w=>low(t).includes(w)));
 const get=async(n,u,f)=>{try{const r=await fetch(u);if(!r.ok)throw 0;f(await r.json())}catch(e){bad.includes(n)||bad.push(n)}};
 const since=Date.now()-days*864e5;
 const add=(t,c,l,d,src,u,info,rg)=>{if(d&&d<since&&!rg)return;const x=T0(info);found.push({t:T0(t),c:T0(c),l:l||'',d:d||0,src,u,em:(x.match(/[\w.+-]+@[\w-]+(\.[\w-]+)+/)||[''])[0],info:x.slice(0,600),rg:rg||regs(l,'Worldwide')})};
 const jobs=[
  get('Job Bank Canada','canada.json?'+Date.now(),j=>j.items.forEach(i=>{if(has([i.title,i.cat,i.tasks].join(' ')))add(i.title,i.company,i.location,pd(i.date)||Date.parse(i.date),'Job Bank',i.link,[i.salary,i.tasks].join(' | '),['Canada'])})),
  get('Arbeitnow','https://www.arbeitnow.com/api/job-board-api',j=>(j.data||[]).forEach(i=>{if(has(i.title+' '+(i.tags||[]).join(' ')))add(i.title,i.company_name,i.location,i.created_at*1000,'Arbeitnow',i.url,i.description)}))];
 terms.slice(0,3).forEach(k=>{const q=encodeURIComponent(k);
  jobs.push(get('Jobicy','https://jobicy.com/api/v2/remote-jobs?count=50&tag='+q,j=>(j.jobs||[]).forEach(i=>add(i.jobTitle,i.companyName,i.jobGeo,Date.parse(String(i.pubDate).replace(' ','T')),'Jobicy',i.url,i.jobDescription))),
   get('Remotive','https://remotive.com/api/remote-jobs?search='+q,j=>(j.jobs||[]).forEach(i=>add(i.title,i.company_name,i.candidate_required_location,Date.parse(i.publication_date),'Remotive',i.url,i.description))))});
 jobs.push((async()=>{try{await api('settings',set);await api('search')}catch(e){bad.push('Sheet portals: '+e.message)}})());
 await Promise.all(jobs);
 try{D=await api('data');prep()}catch(e){bad.push('Sheet reload')}
 const have=new Set(all().map(j=>nk(j.t,j.c,j.u)));
 found.forEach(j=>{const n=nk(j.t,j.c,j.u);if(!have.has(n)){have.add(n);F[n]=j}});
 F=Object.fromEntries(Object.entries(F).sort((a,b)=>b[1].d-a[1].d).slice(0,600));save();
 const fresh=all().filter(j=>!before.has(nk(j.t,j.c,j.u))&&!done(j)),e=fresh.filter(j=>good(j.em)).length;
 LAST=fresh.length+' new jobs sorted: '+e+' in Email Apply, '+(fresh.length-e)+' in Pending. Duplicates were skipped.'+(bad.length?' Could not load: '+bad.join(', ')+'.':'');
 BUSY=false;draw()}

function searchTab(){const s=D.settings;$('#mn').innerHTML=`<div class="cd"><h2>Search jobs</h2><label>Keywords (comma separated)</label><textarea id="kw" rows="2">${E(s.keywords)}</textarea><div class="row"><div><label>Location</label><input id="lc" value="${E(s.location)}"></div><div><label>Posted within (days)</label><input id="dy" type="number" value="${E(s.days)}"></div><div><label>Remote only</label><select id="rmo"><option>No</option><option${s.remote=='Yes'?' selected':''}>Yes</option></select></div></div><div class="sb"><button class="b" id="go"${BUSY?' disabled':''}>${BUSY?'Searching everywhere...':'Search'}</button></div></div>${LAST?`<div class="cd"><p>${E(LAST)}</p><button class="b" data-tab="em">Open Email Apply</button> <button class="b" data-tab="pd">Open Pending</button></div>`:''}`;
 $('#go').onclick=search}

function table(){const q=low(FQ),cut=X.cut;
 let l=all().filter(j=>T=='ap'?done(j):!done(j)&&(T=='em')===good(j.em));
 const base=l.filter(j=>(PER=='all'||(PER=='new')===(j.d>=cut))&&low([j.t,j.c,j.l,j.src].join(' ')).includes(q));
 l=base.filter(j=>RG=='All'||j.rg.includes(RG));
 const ri=j=>REG.indexOf(j.rg[0]);l.sort((a,b)=>(SORT=='region'?ri(a)-ri(b):0)||b.d-a.d);LIST=l.slice(0,150);
 let g='';const rows=[];
 LIST.forEach((j,i)=>{if(SORT=='region'&&j.rg[0]!==g){g=j.rg[0];rows.push(`<tr><td colspan="7"><b>${g}</b></td></tr>`)}
  const link=/^https?:/i.test(j.u||'')?`<a class="b o" href="${E(j.u)}" target="_blank" rel="noopener">${T=='pd'?'Apply':'Open'}</a>`:'';
  const act=T=='em'?`<button class="b" data-send="${i}">Apply</button>`:T=='pd'?`<button class="b" data-mk="${i}">Mark applied</button>`:`${E((AP[j.k]||{}).s||(j.o&&j.o.r.Status)||'Applied')} ${E((AP[j.k]||{}).d||'')}<br><button class="b o" data-un="${i}">Undo</button>`;
  rows.push(`<tr><td>${T=='em'?`<input type="checkbox" data-ck="${i}"${SEL.has(j.k)?' checked':''}> `:''}${j.d?fmt(j.d):'-'}</td><td><b>${E(j.t)}</b></td><td>${E(j.c)}</td><td>${E(j.l)}<br><small>${E(j.src)}</small></td><td>${T=='em'?E(j.em):link}</td><td>${dt(j.t,[['Company',j.c],['Location',j.l],['Email',j.em],['Details',j.info]],j.u)}${T=='em'?' '+link:''}</td><td>${act}</td></tr>`)});
 const chips=REG.map(r=>`<button class="b${r==RG?'':' o'}" data-rg="${r}">${r} (${base.filter(j=>r=='All'||j.rg.includes(r)).length})</button>`).join('');
 $('#tb').innerHTML=`<div class="sb" style="margin-bottom:10px">${chips}</div>`+(T=='em'?`<div class="sb" style="margin-bottom:10px"><button class="b o" id="sa">Select all</button><button class="b" id="ss">Apply selected (${SEL.size})</button></div>`:'')+(rows.length?tb(['Date','Job title','Company','Location',T=='em'?'Email':'Link','Details',T=='ap'?'Status':'Action'],rows)+(l.length>150?`<p>Showing 150 of ${l.length}. Use the filter.</p>`:''):'<div class="cd"><p>No jobs here.</p></div>');
 if(T=='em'){$('#sa').onclick=()=>{LIST.slice(0,50).forEach(j=>SEL.add(j.k));table()};$('#ss').onclick=()=>send(all().filter(j=>SEL.has(j.k)&&!done(j)&&good(j.em)))}}

function listTab(){const h={em:'Email Apply: send with your CV',pd:'Pending: needs a form or login',ap:'Applied jobs'}[T];
 const op=(v,cur,t)=>`<option value="${v}"${v==cur?' selected':''}>${t}</option>`;
 $('#mn').innerHTML=`<div class="cd"><h2>${h}</h2><div class="row"><div><label>Filter</label><input id="q" value="${E(FQ)}"></div><div><label>Sort</label><select id="so">${op('region',SORT,'Region wise')+op('new',SORT,'Newest first')}</select></div><div><label>Dates</label><select id="pe">${op('all',PER,'All')+op('new',PER,'Last 3 days')+op('old',PER,'Previous')}</select></div></div></div><div id="tb"></div>`;
 $('#q').oninput=e=>{FQ=e.target.value;table()};$('#so').onchange=e=>{SORT=e.target.value;table()};$('#pe').onchange=e=>{PER=e.target.value;table()};table()}

const walk=wi;wi=()=>{WI=null;return walk()};
draw=function(){if(!D||!X)return;if(!TABS.some(t=>t[0]==T))T='sr';const rc=!!$('#rct.on'),i=TABS.findIndex(t=>t[0]==T),l=all();
 localStorage.setItem('jd_tab',T);
 const n={em:l.filter(j=>!done(j)&&good(j.em)).length,pd:l.filter(j=>!done(j)&&!good(j.em)).length,ap:l.filter(done).length};
 $('#nav').innerHTML=TABS.map((t,x)=>`<button class="t${x}${!rc&&t[0]==T?' on':''}" data-v="${t[0]}"><span>${t[1]}</span>${t[0] in n?`<small>${n[t[0]]}</small>`:''}</button>`).join('');
 if(rc){setTimeout(()=>{const b=$('#rct');b&&b.classList.add('on')});return}
 document.body.className='t'+i;({sr:searchTab,em:listTab,pd:listTab,ap:listTab,wi,cv})[T]()};

const go=t=>{const b=$('#rct');b&&b.classList.remove('on');T=t;SEL.clear();RG='All';draw()};
$('#nav').addEventListener('click',e=>{const b=e.target.closest('[data-v]');b&&go(b.dataset.v)});
$('#mn').addEventListener('click',async e=>{const d=e.target.dataset;
 if(d.tab)go(d.tab);else if(d.rg){RG=d.rg;table()}else if(d.send)send([LIST[d.send]]);
 else if(d.mk||d.un){e.target.disabled=true;await mark(LIST[d.mk||d.un],d.mk?'Applied':'');draw()}});
$('#mn').addEventListener('change',e=>{const i=e.target.dataset.ck;if(i!==undefined){const k=LIST[i].k;e.target.checked?SEL.add(k):SEL.delete(k);$('#ss').textContent='Apply selected ('+SEL.size+')'}});
draw();
})();
