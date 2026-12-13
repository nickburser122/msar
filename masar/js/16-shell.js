/* ==================================================================
 * Masar (unified) — shell · The shell: URL hash filter state (validated: only ISO dates are accepted
 * from the hash), the filters bar and slicers, the dock tab bar, the
 * render/refresh cycle, the custom dropdown and switch components.
 * ================================================================== */
function save(){try{localStorage.setItem('masar.v1',JSON.stringify({raw:S.raw,...cfgObj()}))}catch(e){}}
function writeHash(){const F=S.filters,o={};Object.entries(F).forEach(([k,v])=>{if(Array.isArray(v)?v.length:v&&!(k==='mm'&&v==='any')&&!(k==='pr'&&v==='all'))o[k]=v});o.tab=S.tab;const h='#'+encodeURIComponent(JSON.stringify(o));if(location.hash!==h)history.replaceState(null,'',h)}
// Only ISO dates are accepted from the URL hash (they used to reach
// dateField() as arbitrary strings — see the security notes in README).
const ISO_RE=/^\d{4}-\d{2}-\d{2}$/;
function readHash(){try{const o=JSON.parse(decodeURIComponent(location.hash.slice(1)));if(!o||typeof o!=='object')return;const B=F0(),f={};Object.keys(B).forEach(k=>{const v=o[k];if(v==null)return;f[k]=Array.isArray(B[k])?(Array.isArray(v)?v.map(String).slice(0,500):[]):(k==='from'||k==='to')?(ISO_RE.test(String(v))?String(v):''):String(v)});S.filters={...B,...f};if(S.filters.mm!=='all')S.filters.mm='any';if(TABS.some(t=>t[0]===o.tab))S.tab=o.tab}catch(e){}}
function distinct(f){const m=new Map();S.visits.forEach(v=>[].concat(f(v)).forEach(k=>m.set(k,(m.get(k)||0)+1)));return topK(m)}
const FD=[['m','الأعضاء','users',v=>v.m],['r','المناطق','layers',v=>v.region],['s','الجهات','building',v=>v.site],['l','المواقع','pin',v=>v.loc],['t','نوع المرور','filter',v=>v.type],['p','الخطة','filter',v=>v.plan]];
function renderFilters(){const F=S.filters,P=[['all','الكل'],['30','آخر 30 يوم'],['month','هذا الشهر'],['q','الربع'],['year','السنة']],nAct=FD.reduce((s,x)=>s+F[x[0]].length,0)+(F.from?1:0)+(F.to?1:0);
let h=`<button class="chip ftog" data-action="ftog" aria-expanded="${$('#fbar').classList.contains('open')}">${ic('filter')}تصفية${nAct?` <b>${nAct}</b>`:''}</button>${ic('calendar')}${dateField('from','من',F.from)}<span>—</span>${dateField('to','إلى',F.to)}${P.map(([k,l])=>`<button class="chip ${F.pr===k?'on':''}" data-action="preset" data-k="${k}">${l}</button>`).join('')}<span style="width:8px"></span>`;
FD.forEach(([k,l,i,f])=>{if(k==='l'&&!S.hasLoc)return;if(k==='t'||k==='p')return;h+=`<button class="chip ${F[k].length?'on':''}" data-action="ms" data-k="${k}">${ic(i)}${l}${F[k].length?` <b>${F[k].length}</b>`:''}</button>`});
const ch=[];FD.forEach(([k,l])=>F[k].forEach(v=>ch.push(`<span class="chip on">${esc(fl(k,v))}<button data-action="rmf" data-k="${k}" data-v="${esc(v)}" aria-label="x">${ic('x')}</button></span>`)));
if(F.m.length>1)ch.unshift(`<span class="chip">${F.mm==='all'?'معاً':'أي منهم'}</span>`);
const any=ch.length||F.from||F.to;h+=`<div class="achips">${ch.join('')}${any?`<button class="chip" data-action="clear">مسح</button>`:''}</div>`;
const fb=$('#fbar'),op=fb.classList.contains('open'),ae=document.activeElement,ak=ae&&ae.classList&&ae.classList.contains('ds')?[ae.closest('.df').dataset.f,ae.dataset.s]:null;fb.innerHTML=h;fb.classList.toggle('open',op);if(ak){const n=fb.querySelector(`.df[data-f="${ak[0]}"] [data-s="${ak[1]}"]`);if(n){n.focus();n.select()}}renderSlicers()}
function openMS(k,btn){const F=S.filters,d=FD.find(x=>x[0]===k),items=distinct(d[3]).filter(([x])=>x!==''),r=btn.getBoundingClientRect();
pop.innerHTML=(k==='m'?`<div class="seg"><button class="${F.mm==='any'?'on':''}" data-action="mm" data-k="any">أي منهم</button><button class="${F.mm==='all'?'on':''}" data-action="mm" data-k="all">معاً</button></div>`:'')+`<input class="inp" data-popq placeholder="بحث" style="margin-bottom:6px">`+items.map(([x,n])=>`<label data-n="${esc(norm(fl(k,x)))}"><input type="checkbox" data-pk="${k}" value="${esc(x)}" ${F[k].includes(x)?'checked':''}><span style="flex:1">${esc(fl(k,x))}</span><em class="mut" style="font-style:normal;font-size:11px">${n}</em></label>`).join('');
pop.style.top=Math.min(r.bottom+6,innerHeight-350)+'px';pop.style.left=Math.max(8,Math.min(r.right-250,innerWidth-258))+'px';pop.classList.add('on');pop.dataset.k=k}
let dockSig='',blobSet=false,swAt=0;
function renderDock(){const tabs=TABS.filter(t=>t[0]!=='locations'||S.hasLoc);if(!tabs.find(t=>t[0]===S.tab))S.tab='overview';const s=A('st',()=>stats(S.f)),an=AN(),c={overview:s.n,plans:an.plans.length,coverage:an.ev.filter(e=>big(e,an.gapT)).length,priority:an.tc.crit+an.tc.high,sites:an.UN.size,members:s.mem.size,regions:s.reg.size,locations:s.loc.size,quality:dqData().n},d=$('#dock'),sig=tabs.map(t=>t[0]).join();
if(sig!==dockSig||!d.querySelector('.tab')){dockSig=sig;blobSet=false;d.innerHTML='<span class="blob"></span>'+tabs.map(([k,l,i])=>`<button class="tab" role="tab" data-action="tab" data-k="${k}" aria-label="${l}" title="${l}" aria-selected="${S.tab===k}" tabindex="${S.tab===k?0:-1}">${ic(i)}<span>${l}</span><b>${c[k]}</b></button>`).join('')}
else d.querySelectorAll('.tab').forEach(t=>{const k=t.dataset.k,on=k===S.tab,b=t.querySelector('b');t.setAttribute('aria-selected',on);t.tabIndex=on?0:-1;if(b.textContent!==String(c[k]))b.textContent=c[k]});
fitDock();placeBlob();scrollTab()}
function fitDock(){const d=$('#dock');if(!d||!d.offsetWidth)return;d.classList.remove('tight','compact','scrolls');if(d.scrollWidth>d.clientWidth+1){d.classList.add('tight');if(d.scrollWidth>d.clientWidth+1){d.classList.add('compact');if(d.scrollWidth>d.clientWidth+1)d.classList.add('scrolls')}}}
function markScroll(){document.querySelectorAll('.tw').forEach(w=>w.classList.toggle('hs',w.scrollWidth>w.clientWidth+1))}
function scrollTab(){const d=$('#dock'),t=d&&d.querySelector('[aria-selected=true]');if(!t||d.scrollWidth<=d.clientWidth+1)return;const a=d.getBoundingClientRect(),b=t.getBoundingClientRect();d.scrollLeft+=(b.left+b.width/2)-(a.left+a.width/2)}
function setPfoot(t,x){let s=document.getElementById('pst');if(!s){s=document.createElement('style');s.id='pst';document.head.appendChild(s)}s.textContent='@media print{@page{@bottom-right{content:"'+t.replace(/[\\"\r\n{};<>]/g,' ')+'";font-size:9px;color:#7D7180}}'+(x||'')+'}'}
function placeBlob(instant){const d=$('#dock'),a=d.querySelector('[aria-selected=true]'),b=d.querySelector('.blob');if(!a||!b||!a.offsetWidth)return;const L=a.offsetLeft+'px',W=a.offsetWidth+'px';
if(!blobSet||instant){b.style.transition='none';b.style.left=L;b.style.width=W;b.offsetWidth;b.style.transition='';blobSet=true}else{b.style.left=L;b.style.width=W}}
function enter(){const c=$('#content');c.classList.remove('enter');void c.offsetWidth;c.classList.add('enter');clearTimeout(enter.t);enter.t=setTimeout(()=>c.classList.remove('enter'),800)}
function setTab(k){if(k===S.tab||!V[k])return;swAt=performance.now();S.tab=k;S.lastTab=k;renderDock();S.CH=[];$('#content').innerHTML=V[k]();cpDecorate();enter();writeHash();markScroll();if(scrollY>0)scrollTo(0,0)}
function render(){const c=$('#content');if(!S.visits.length){$('#fbar').innerHTML='';$('#slic').innerHTML='';$('#bcp').hidden=true;$('#dock').style.display='none';$('#range').textContent='';c.innerHTML=`<section class="card" style="max-width:760px;margin:20px auto;grid-column:1/-1"><h3 class="h">${ic('db')}البيانات</h3>${drawerBody(true)}</section>`;return}
$('#dock').style.display='';$('#range').textContent=periodTxt()+' · '+cn(S.f.length,U.visit);const ch=S.lastTab!==S.tab;if(ch)swAt=performance.now();S.lastTab=S.tab;renderFilters();renderDock();S.CH=[];c.innerHTML=V[S.tab]();cpDecorate();if(ch)enter();writeHash();markScroll()}
function refresh(){applyFilters();render()}
I.chev='<path d="M6 9l6 6 6-6"/>';
const cso=new Map();
function csel(key,attrs,opts,val,o={}){cso.set(key,{opts});const cur=opts.find(x=>String(x[0])===String(val));
return`<div class="cs${o.sm?' sm':''}" data-cs="${esc(key)}"><button type="button" class="csb" aria-haspopup="listbox" aria-expanded="false"${o.al?` aria-label="${esc(o.al)}"`:''}><span class="csv${cur?'':' ph'}">${esc(cur?cur[1]:(o.ph||''))}</span>${ic('chev')}</button><input type="hidden" ${attrs} value="${esc(val)}"></div>`}
function csClose(f){csm.classList.remove('on');const b=csm._b;csm._b=null;csm._w=null;if(b){b.setAttribute('aria-expanded','false');if(f&&b.isConnected)b.focus()}}
function csOpen(b){const w=b.closest('.cs'),d=w&&cso.get(w.dataset.cs);if(!d)return;
if(csm.classList.contains('on')&&csm._b===b){csClose(true);return}
document.querySelectorAll('.csb[aria-expanded=true]').forEach(x=>x.setAttribute('aria-expanded','false'));
const v=w.querySelector('input[type=hidden]').value;
csm.innerHTML=d.opts.map(([x,l,s])=>`<button type="button" class="cso${String(x)===v?' on':''}" role="option" aria-selected="${String(x)===v}" tabindex="-1" data-v="${esc(x)}"><span class="cot"><b>${esc(l)}</b>${s?`<small>${esc(s)}</small>`:''}</span><span class="ck">${ic('check')}</span></button>`).join('');
csm._b=b;csm._w=w;b.setAttribute('aria-expanded','true');
const r=b.getBoundingClientRect(),W=Math.min(innerWidth-16,Math.max(r.width,230));csm.style.width=W+'px';csm.classList.add('on');
const H=csm.offsetHeight;let top=r.bottom+6;if(top+H>innerHeight-8)top=Math.max(8,r.top-6-H);
csm.style.top=top+'px';csm.style.left=Math.max(8,Math.min(r.right-W,innerWidth-W-8))+'px';
const t=csm.querySelector('.cso.on')||csm.querySelector('.cso');if(t){t.focus();t.scrollIntoView({block:'nearest'})}}
function csPick(v){const w=csm._w;if(!w)return;const key=w.dataset.cs,inp=w.querySelector('input[type=hidden]');csClose(false);
if(String(inp.value)!==String(v)){inp.value=v;const d=cso.get(key),c=d&&d.opts.find(x=>String(x[0])===String(v));if(c){const s=w.querySelector('.csv');s.textContent=c[1];s.classList.remove('ph')}inp.dispatchEvent(new Event('change',{bubbles:true}))}
requestAnimationFrame(()=>{const n=[...document.querySelectorAll('.cs')].find(x=>x.dataset.cs===key);const b=n&&n.querySelector('.csb');if(b)b.focus()})}
document.addEventListener('keydown',e=>{const on=csm.classList.contains('on');
if(on&&csm.contains(e.target)){const L=[...csm.querySelectorAll('.cso')],i=L.indexOf(e.target),k=e.key,stop=()=>{e.preventDefault();e.stopPropagation()};
if(k==='ArrowDown'){stop();L[(i+1)%L.length].focus()}else if(k==='ArrowUp'){stop();L[(i-1+L.length)%L.length].focus()}else if(k==='Home'){stop();L[0].focus()}else if(k==='End'){stop();L[L.length-1].focus()}else if(k==='Escape'||k==='Tab'){stop();csClose(true)}
return}
if(e.target.classList&&e.target.classList.contains('csb')&&(e.key==='ArrowDown'||e.key==='ArrowUp')){e.preventDefault();e.stopPropagation();csOpen(e.target);return}
if(on&&e.key==='Escape'){e.stopPropagation();csClose(true)}},true);
document.addEventListener('click',e=>{const b=e.target.closest('.csb');if(b){csOpen(b);return}const o=e.target.closest('#csm .cso');if(o){csPick(o.dataset.v);return}if(csm.classList.contains('on'))csClose()});
document.addEventListener('scroll',e=>{if(csm.classList.contains('on')&&!csm.contains(e.target))csClose()},true);
addEventListener('resize',()=>csClose());
const sw=(attr,label,on,sub)=>`<label class="swr"><span>${label}${sub?`<small class="mut">${sub}</small>`:''}</span><input type="checkbox" class="sw" role="switch" ${attr} ${on?'checked':''}></label>`;