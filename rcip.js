// Canada RCIP tab: self-contained add-on
(()=>{
let R=null,on=false,busy=false,F={c:'',j:'',s:''};const S=new Set();
const q=s=>document.querySelector(s),nav=q('#nav'),mn=q('#mn');
const ok=r=>/@/.test(r.Email)&&!/^(applied|sending)/i.test(r.Status);
const state=r=>/replied/i.test(r.Status)?'Replied':/^applied/i.test(r.Status)?'Applied':/^failed/i.test(r.Status)?'Failed':/^sending/i.test(r.Status)?'Check Gmail Sent':'Not Applied';
const url=()=>localStorage.getItem('rc_url')||'',key=()=>localStorage.getItem('rc_key')||'';
function tab(){if(q('#rct'))return;const b=document.createElement('button');b.id='rct';b.className='t0';b.innerHTML='<span>Canada RCIP</span>';b.onclick=()=>{on=true;nav.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b));R?show():call('list')};nav.appendChild(b)}
new MutationObserver(tab).observe(nav,{childList:true});tab();
nav.addEventListener('click',e=>{if(!e.target.closest('#rct'))on=false},true);
async function call(action,x={}){
  if(!url()||!key())return setup();
  busy=true;toast(action==='send'?'Sending... keep this page open':'Loading...');
  try{const j=await (await fetch(url(),{method:'POST',body:JSON.stringify({token:key(),action,...x})})).json();
    if(j.error)throw new Error(j.error);R=j;S.clear();
    toast(j.result?`Sent ${j.result.sent}, failed ${j.result.failed}, skipped ${j.result.skipped}`:'Updated',4000);if(on)show()}
  catch(e){toast('Error: '+e.message+(action==='send'?'. Refresh and check Status before sending again.':''),9000);if(!R&&on)setup()}
  busy=false}
function setup(){mn.innerHTML=`<div class="cd"><h2>Connect Canada RCIP</h2><label>RCIP web app URL (/exec)</label><input id="ru" value="${E(url())}"><label>RCIP access token</label><input id="rk" type="password"><p><button class="b" id="rs">Save</button></p></div>`;
  q('#rs').onclick=()=>{localStorage.setItem('rc_url',q('#ru').value.trim());localStorage.setItem('rc_key',q('#rk').value.trim());call('list')}}
const list=()=>R.rows.filter(r=>(!F.c||r.Community===F.c)&&(!F.j||r.Job_NOC===F.j)&&(!F.s||state(r)===F.s));
function show(){
  const a=R.rows,L=list(),ap=a.filter(r=>/^applied/i.test(r.Status)).length;
  const op=(k,label,v)=>`<select id="r${k}"><option value="">${label}</option>${[...new Set(v)].filter(Boolean).sort().map(x=>`<option${x===F[k]?' selected':''}>${E(x)}</option>`).join('')}</select>`;
  mn.innerHTML=`<div class="kp">${[['Total',a.length],['With email',a.filter(r=>/@/.test(r.Email)).length],['Applied',ap],['Not applied',a.length-ap],['Replies',a.filter(r=>/replied/i.test(r.Status)).length],['Sent today',R.today.sent],['Failed today',R.today.failed]].map(k=>`<div class="k"><b>${k[1]}</b><span>${k[0]}</span></div>`).join('')}</div>
<div class="cd"><h2>Canada RCIP</h2>${op('c','All communities',a.map(r=>r.Community))}${op('j','All jobs / NOC',a.map(r=>r.Job_NOC))}${op('s','All status',a.map(state))}
<label>Daily limit</label><input id="rl" type="number" min="1" max="100" value="${R.limit}">
<div class="ac"><button class="b" id="r50">Select 50</button><button class="b" id="rgo">Apply selected (<span id="rn">${S.size}</span>)</button><button class="b o" id="rrp">Check replies</button><button class="b o" id="rrf">Refresh</button></div></div>
${L.map(r=>`<div class="cd">${ok(r)?`<label class="ck1"><input type="checkbox" data-r="${r.row}"${S.has(r.row)?' checked':''}> Select</label>`:''}<b>${E(r.Name)}</b><br><small>${E(r.Community)}, ${E(r.Province)} · ${E(r.Job_NOC)}<br>${E(r.Email||'No email: '+(r.Website||'no website'))}<br>${E(r.Status)}<br>${E(r.Detail)}</small>${ok(r)?`<p><button class="b" data-one="${r.row}">Apply</button></p>`:''}</div>`).join('')}`;
  ['c','j','s'].forEach(k=>q('#r'+k).onchange=e=>{F[k]=e.target.value;S.clear();show()});
  q('#rl').onchange=e=>call('limit',{limit:e.target.value});
  q('#r50').onclick=()=>{S.clear();list().filter(ok).slice(0,50).forEach(r=>S.add(r.row));show()};
  q('#rgo').onclick=()=>go([...S]);q('#rrp').onclick=()=>call('replies');q('#rrf').onclick=()=>call('list');
}
function go(ids){if(busy||!ids.length)return;const items=R.rows.filter(r=>ids.includes(r.row)&&ok(r)).map(r=>({row:r.row,email:r.Email}));
  if(confirm(`Send ${items.length} application(s) from Gmail with your CV?`))call('send',{items})}
mn.addEventListener('change',e=>{const n=+e.target.dataset.r;if(n){e.target.checked?S.add(n):S.delete(n);q('#rn').textContent=S.size}});
mn.addEventListener('click',e=>{const n=+e.target.dataset.one;if(n)go([n])});
})();
document.body.appendChild(Object.assign(document.createElement('script'),{src:'desk.js?v=1'}));
