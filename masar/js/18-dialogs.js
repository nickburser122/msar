/* ==================================================================
 * Masar (unified) — dialogs · Drag-and-drop targeting, the data drawer and report modal (focus traps),
 * setF/preset, themes, and the segmented date field (no native controls).
 * ================================================================== */
let dzCur=null;
function dzSet(n){if(dzCur===n)return;if(dzCur)dzCur.classList.remove('drag');dzCur=n;if(n)n.classList.add('drag')}
document.addEventListener('dragover',e=>{if(!e.dataTransfer||![...e.dataTransfer.types].includes('Files'))return;e.preventDefault();dzSet(e.target.closest?e.target.closest('.dc[data-role]'):null)});
document.addEventListener('dragleave',e=>{if(!e.relatedTarget)dzSet(null)});
document.addEventListener('drop',e=>{dzSet(null);const fs=e.dataTransfer?[...e.dataTransfer.files]:[];if(!fs.length)return;e.preventDefault();const z=e.target.closest?e.target.closest('.dc[data-role]'):null;importFiles(fs,z?z.dataset.role:undefined)});
function openDrawer(){const d=$('#drawer');if(!d.classList.contains('on'))S.lf=document.activeElement;d.innerHTML=`<div style="display:flex;align-items:center;margin-bottom:14px"><h3 class="h" style="margin:0;flex:1">${ic('db')}البيانات</h3><button class="btn" data-action="close">${ic('x')}</button></div>`+drawerBody();d.classList.add('on');$('#ov').classList.add('on');const fb=d.querySelector('button');if(fb)fb.focus()}
function openReport(){const m=$('#modal'),fresh=!m.classList.contains('on');if(fresh)S.lf=document.activeElement;m.innerHTML=repHTML();m.classList.add('on');$('#ov').classList.add('on');bindDrag();if(fresh){const fb=m.querySelector('button');if(fb)fb.focus()}}
function closeAll(){const was=$('#drawer').classList.contains('on')||$('#modal').classList.contains('on');$('#drawer').classList.remove('on');$('#modal').classList.remove('on');$('#ov').classList.remove('on');pop.classList.remove('on');tm.classList.remove('on');$('#cmenu').classList.remove('on');csClose();if(was&&S.lf&&S.lf.isConnected)S.lf.focus()}
function bindDrag(){const ul=$('#secs');if(!ul)return;let dg=null;ul.querySelectorAll('li').forEach(li=>{li.ondragstart=e=>{dg=li;li.classList.add('dg');e.dataTransfer.effectAllowed='move'};li.ondragend=()=>{li.classList.remove('dg');S.rep.order=[...ul.children].map(x=>x.dataset.id).concat(S.rep.order.filter(id=>!ul.querySelector(`[data-id="${id}"]`)))};li.ondragover=e=>{e.preventDefault();if(!dg||dg===li)return;const r=li.getBoundingClientRect();ul.insertBefore(dg,e.clientY>r.top+r.height/2?li.nextSibling:li)}})}
function setF(o){if(o.go){S.tab=o.go;delete o.go}const F=S.filters;Object.assign(F,o);refresh();scrollTo({top:0,behavior:SMB()})}
function preset(k){const ref=S.visits.length?S.visits[S.visits.length-1].d:Date.now(),d=new Date(ref),y=d.getUTCFullYear(),m=d.getUTCMonth();let a='',b='';
if(k==='30'){a=iso(ref-29*DAY);b=iso(ref)}else if(k==='month'){a=iso(Date.UTC(y,m,1));b=iso(Date.UTC(y,m+1,0))}else if(k==='q'){const q=Math.floor(m/3)*3;a=iso(Date.UTC(y,q,1));b=iso(Date.UTC(y,q+3,0))}else if(k==='year'){a=iso(Date.UTC(y,0,1));b=iso(Date.UTC(y,11,31))}
S.filters.from=a;S.filters.to=b;S.filters.pr=k;refresh()}
const THEMES=[['system','النظام','monitor'],['light','فاتح','sun'],['dark','داكن','moon']],mql=matchMedia('(prefers-color-scheme: light)');
function applyTheme(p){const r=document.documentElement,t=THEMES.find(x=>x[0]===p)||THEMES[0];r.dataset.pref=t[0];r.dataset.theme=t[0]==='system'?(mql.matches?'light':'dark'):t[0];const m=document.querySelector('meta[name=theme-color]');if(m)m.content=getComputedStyle(r).getPropertyValue('--bg').trim();const b=$('#thm');b.innerHTML=ic(t[2]);b.dataset.tip=t[1]}
function setTheme(p){if(!THEMES.some(x=>x[0]===p))return;const r=document.documentElement;r.classList.add('theming');clearTimeout(setTheme.t);setTheme.t=setTimeout(()=>r.classList.remove('theming'),450);applyTheme(p);try{localStorage.setItem('masar.theme',p)}catch(e){}tm.classList.remove('on');$('#thm').focus()}
function toggleTheme(btn){if(tm.classList.contains('on')){tm.classList.remove('on');return}const p=document.documentElement.dataset.pref||'system',r=btn.getBoundingClientRect();tm.innerHTML=THEMES.map(([k,l,i])=>`<button class="tmi ${k===p?'on':''}" role="menuitemradio" aria-checked="${k===p}" data-action="theme" data-k="${k}">${ic(i)}<span>${l}</span><span class="ck">${ic('check')}</span></button>`).join('')+TMX();tm.style.top=r.bottom+6+'px';tm.style.left=Math.max(8,Math.min(r.left,innerWidth-198))+'px';pop.classList.remove('on');$('#cmenu').classList.remove('on');tm.classList.add('on');tm.querySelector('.on').focus()}
function syncTop(){document.documentElement.style.setProperty('--tb',$('.top').offsetHeight+'px')}
const AD='٠١٢٣٤٥٦٧٨٩',PD='۰۱۲۳۴۵۶۷۸۹',latin=v=>String(v).replace(/[٠-٩]/g,d=>AD.indexOf(d)).replace(/[۰-۹]/g,d=>PD.indexOf(d));
const AMO=[['يناير'],['فبراير'],['مارس'],['ابريل'],['مايو','ماي'],['يونيو','يونيه'],['يوليو','يوليه'],['اغسطس'],['سبتمبر'],['اكتوبر'],['نوفمبر'],['ديسمبر']];
const monthIdx=w=>{const e=MM[w.toLowerCase().slice(0,3)];if(e!=null&&/^[a-z]/i.test(w))return e;const n=norm(w);return AMO.findIndex(a=>a.some(x=>n===x||(n.length>=3&&x.startsWith(n))))};
const refYear=()=>new Date(S.visits.length?S.visits[S.visits.length-1].d:Date.now()).getUTCFullYear();
function parseLoose(txt){let s=latin(txt).trim();if(!s)return null;const T=new Date(),today=Date.UTC(T.getFullYear(),T.getMonth(),T.getDate()),n=norm(s);
if(n==='اليوم'||n==='today')return today;if(n==='امس'||n==='yesterday')return today-DAY;
s=s.replace(/^[A-Za-z]{3,9}[,\s]+(?=\d)/,'');let m;const Y=v=>v<100?2000+v:v,ok=(y,mo,d)=>{if(y<1900||y>2100)return null;const t=Date.UTC(y,mo-1,d),q=new Date(t);return q.getUTCFullYear()===y&&q.getUTCMonth()===mo-1&&q.getUTCDate()===d?t:null};
if(m=s.match(/^(\d{4})[\/.\-\s](\d{1,2})[\/.\-\s](\d{1,2})$/))return ok(+m[1],+m[2],+m[3]);
if(m=s.match(/^(\d{1,2})[\/.\-\s](\d{1,2})[\/.\-\s](\d{4}|\d{2})$/))return ok(Y(+m[3]),+m[2],+m[1]);
if(m=s.match(/^(\d{1,2})[\/.\-\s](\d{1,2})$/))return ok(refYear(),+m[2],+m[1]);
if(m=s.match(/^(\d{2})(\d{2})(\d{4})$/)){const a=ok(+m[3],+m[2],+m[1]);if(a!=null)return a;const b=s.match(/^(\d{4})(\d{2})(\d{2})$/);return ok(+b[1],+b[2],+b[3])}
if(m=s.match(/^(\d{2})(\d{2})(\d{2})$/))return ok(Y(+m[3]),+m[2],+m[1]);
if(m=s.match(/^(\d{1,2})\s+([^\d\s]+)\s*(\d{4}|\d{2})?$/)){const mo=monthIdx(m[2]);if(mo>=0)return ok(m[3]?Y(+m[3]):refYear(),mo+1,+m[1])}
return null}
// Segmented date field (d/m/y) with keyboard stepping, paste parsing and
// validation. All interpolated values are escaped. No native controls.
const dateField=(k,l,v,nl)=>{const[y,m,d]=v?v.split('-'):['','',''],g=(x,ph,val,n)=>`<input class="ds" data-s="${x}" maxlength="${n}" inputmode="numeric" autocomplete="off" spellcheck="false" placeholder="${esc(ph)}" aria-label="${esc(ph)}" value="${esc(val)}">`;
return`${nl?'':`<span class="dl">${esc(l)}</span>`}<div class="df" data-f="${k}" data-v="${esc(v||'')}" role="group" aria-label="${esc(l)} تاريخ">${g('d','يوم',d,2)}<i>/</i>${g('m','شهر',m,2)}<i>/</i>${g('y','سنة',y,4)}<button class="dx" tabindex="-1" data-action="dclr" data-k="${k}" aria-label="مسح" ${v?'':'hidden'}>${ic('x')}</button><span class="dterr" role="alert"></span></div>`};
const seg=(df,x)=>df.querySelector(`[data-s="${x}"]`),dmax=(y,m)=>new Date(Date.UTC(y,m,0)).getUTCDate();
function dateBad(df,msg){df.classList.add('bad');df.querySelector('.dterr').textContent=msg;df.querySelectorAll('.ds').forEach(i=>i.setAttribute('aria-invalid','true'))}
function dateOk(df){df.classList.remove('bad');df.querySelector('.dterr').textContent='';df.querySelectorAll('.ds').forEach(i=>i.removeAttribute('aria-invalid'))}
function readDate(df){const d=seg(df,'d').value,m=seg(df,'m').value,y=seg(df,'y').value;return{d,m,y,empty:!d&&!m&&!y,full:!!d&&!!m&&y.length===4}}
function setSegs(df,v){const[y,m,d]=v?v.split('-'):['','',''];seg(df,'d').value=d;seg(df,'m').value=m;seg(df,'y').value=y;df.dataset.v=v||'';df.querySelector('.dx').hidden=!v}
function padSegs(df){df.querySelectorAll('.ds').forEach(t=>{const x=t.dataset.s;if(x!=='y'&&t.value.length===1)t.value='0'+t.value;else if(x==='y'&&t.value.length===2)t.value='20'+t.value})}
function commitDate(df,final){if(!df.isConnected)return;const k=df.dataset.f,F=S.filters,sc=k==='sch',r=readDate(df),had=df.contains(document.activeElement);
const done=v=>{if(sc){if((S.opt.sch.start||'')!==v){S.opt.sch.start=v;save();render();if(had){const n=document.querySelector('.df[data-f="sch"] [data-s="y"]');if(n){n.focus();n.select()}}}}else if((F[k]||'')!==v){F[k]=v;F.pr='';refresh()}};
if(r.empty){dateOk(df);done('');return}
if(!r.full){if(final)dateBad(df,'التاريخ غير مكتمل');return}
const y=+r.y,m=+r.m,d=+r.d,t=Date.UTC(y,m-1,d),q=new Date(t);if(y<1900||y>2100||q.getUTCMonth()!==m-1||q.getUTCDate()!==d){dateBad(df,'تاريخ غير صالح');return}
const v=iso(t),o=sc?'':(k==='from'?F.to:F.from);if(o&&(k==='from'?v>o:v<o)){dateBad(df,'ترتيب التواريخ غير صحيح');return}
dateOk(df);setSegs(df,v);done(v)}
const defDate=(k,df)=>{const c=k==='sch'?(df&&df.dataset.v):S.filters[k];return new Date(c?parseDate(c):(k==='sch'?Date.now():(S.visits.length?S.visits[k==='from'?0:S.visits.length-1].d:Date.now())))};
function stepSeg(df,x,dir,big){const k=df.dataset.f,r=readDate(df),D=defDate(k,df),y=+r.y||D.getUTCFullYear(),m=+r.m||D.getUTCMonth()+1,d=+r.d||D.getUTCDate();let t;
if(r.empty)t=Date.UTC(D.getUTCFullYear(),D.getUTCMonth(),D.getUTCDate());
else if(x==='d')t=Date.UTC(y,m-1,d+dir*(big?7:1));
else if(x==='m'){const mm=m+dir*(big?3:1);t=Date.UTC(y,mm-1,Math.min(d,dmax(y,mm)))}
else{const yy=y+dir*(big?10:1);t=Date.UTC(yy,m-1,Math.min(d,dmax(yy,m)))}
setSegs(df,iso(t));dateOk(df);commitDate(df,false)}
function segInput(t){const df=t.closest('.df'),x=t.dataset.s;let v=latin(t.value).replace(/\D/g,'').slice(0,x==='y'?4:2),adv=false;dateOk(df);
if(x==='d'){if(v.length===1&&+v>3){v='0'+v;adv=true}else if(v.length===2){if(+v>31)v='31';adv=true}}
else if(x==='m'){if(v.length===1&&+v>1){v='0'+v;adv=true}else if(v.length===2){if(+v>12)v='12';adv=true}}
t.value=v;df.querySelector('.dx').hidden=readDate(df).empty;
if(adv){const n=seg(df,x==='d'?'m':'y');n.focus();n.select()}
if(adv||(x==='y'&&v.length===4))commitDate(df,false)}
function segKey(e){const t=e.target,df=t.closest('.df'),k=df.dataset.f,x=t.dataset.s,O=['d','m','y'],i=O.indexOf(x),go=n=>{const q=seg(df,n);q.focus();q.select()};
if(e.key==='Enter'){e.preventDefault();padSegs(df);commitDate(df,true);return true}
if(e.key==='Escape'){setSegs(df,k==='sch'?(df.dataset.v||''):S.filters[k]);dateOk(df);return true}
if(e.key==='Backspace'&&!t.value&&i>0){e.preventDefault();go(O[i-1]);return true}
if(e.key.length===1&&/[\/.\-\s]/.test(e.key)){e.preventDefault();if(t.value&&i<2){padSegs(df);go(O[i+1]);commitDate(df,false)}return true}
if(e.key==='ArrowRight'&&i<2&&t.selectionEnd===t.value.length){e.preventDefault();go(O[i+1]);return true}
if(e.key==='ArrowLeft'&&i>0&&t.selectionStart===0){e.preventDefault();go(O[i-1]);return true}
if(e.key==='ArrowUp'||e.key==='ArrowDown'){e.preventDefault();stepSeg(df,x,e.key==='ArrowUp'?1:-1,e.shiftKey);return true}
return false}