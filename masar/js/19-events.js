/* ==================================================================
 * Masar (unified) — events · All delegated events: the main data-action click switch, input/change
 * handlers with debounced re-render and focus restoration, and keyboard
 * support (menus, tabs, date segments, Escape).
 * ================================================================== */
let tmr;const deb=(f,ms=150)=>{clearTimeout(tmr);tmr=setTimeout(f,ms)};
const refocus=(id,pos)=>{const n=document.getElementById(id);if(n){n.focus();try{n.setSelectionRange(pos,pos)}catch(e){}}};
document.addEventListener('toggle',e=>{if(e.target.id==='wbox')S.sel.wopen=e.target.open},true);
// The main delegated click handler: one switch for every data-action.
document.addEventListener('click',e=>{const t=e.target.closest('[data-action]');if(!pop.contains(e.target)&&!e.target.closest('[data-action="ms"]'))pop.classList.remove('on');if(!e.target.closest('#tmenu')&&!e.target.closest('#csm')&&!e.target.closest('[data-action="tmenu"]'))tm.classList.remove('on');if(!t)return;const a=t.dataset.action,k=t.dataset.k,F=S.filters;
if(a==='mchk'){e.stopPropagation();const i=F.m.indexOf(k);i<0?F.m.push(k):F.m.splice(i,1);refresh();return}
switch(a){case'drawer':openDrawer();break;case'report':if(S.visits.length)openReport();else openDrawer();break;case'close':closeAll();break;
case'tmenu':toggleTheme(t);break;case'theme':setTheme(k);break;
case'tab':setTab(k);break;case'dclr':{const df=t.closest('.df');setSegs(df,'');commitDate(df,false);const n=document.querySelector(`.df[data-f="${k}"] [data-s="d"]`);if(n)n.focus();break}
case'go':if(k==null||k==='')break;S.tab=t.dataset.t;if(S.tab==='members'){S.sel.m=[k];if(F.m.length&&!F.m.includes(k)){F.m=[];applyFilters()}}else if(S.tab==='sites')S.sel.site=k;else S.sel.reg=k;closeAll();render();scrollTo({top:0,behavior:SMB()});break;
case'fset':setF(JSON.parse(t.dataset.q));break;
case'pair':S.tab='members';setF({m:[t.dataset.a,t.dataset.b],mm:'all'});break;
case'preset':preset(k);break;case'ms':pop.classList.contains('on')&&pop.dataset.k===k?pop.classList.remove('on'):openMS(k,t);break;
case'mm':F.mm=k;pop.querySelectorAll('[data-action=mm]').forEach(b=>b.classList.toggle('on',b.dataset.k===k));refresh();break;
case'rmf':F[k]=F[k].filter(x=>x!==t.dataset.v);refresh();break;case'clear':S.filters=F0();refresh();break;
case'ftog':$('#fbar').classList.toggle('open');break;
case'sort':{const st=S.tbl[t.dataset.t];st.k===k?st.d*=-1:(st.k=k,st.d=-1);document.getElementById('t-'+t.dataset.t).innerHTML=tblH(t.dataset.t);markScroll();break}
case'sortdir':{const st=S.tbl[t.dataset.t];st.d*=-1;document.getElementById('t-'+t.dataset.t).innerHTML=tblH(t.dataset.t);markScroll();break}
case'page':{const st=S.tbl[t.dataset.t];st.p=Math.max(0,st.p+(+t.dataset.d));document.getElementById('t-'+t.dataset.t).innerHTML=tblH(t.dataset.t);markScroll();break}
case'msort':S.sel.ms=k;render();break;case'msel':if(F.m.length){F.m=[k];F.mm='any';refresh()}else{S.sel.m=[k];render()}break;
case'lx':S.sel.lx=k;render();break;
case'sl':{const v=t.dataset.v;F[k]=F[k].includes(v)?F[k].filter(x=>x!==v):[...F[k],v];refresh();break}
case'slall':F[k]=[];refresh();break;
case'pgo':{const d=document.getElementById('pt-'+k);if(d){d.open=true;d.scrollIntoView({behavior:SMB(),block:'start'})}break}
case'texp':document.querySelectorAll('#ptree details').forEach(d=>d.open=k==='open');break;
case'tier':S.sel.ptier=k;render();break;case'fst':S.sel.fst=k;render();break;case'gmode':S.sel.gmode=k;render();break;
case'ong':S.opt.ong=k;save();S.memo={};render();break;
case'excl':S.excl.add(k);if(S.sel.site===k)delete S.sel.site;save();S.memo={};render();break;
case'unexcl':S.excl.delete(k);save();S.memo={};render();break;
case'merge':merge(t.dataset.t,t.dataset.f,k);break;
case'unmerge':delete S.alias[t.dataset.t][k];save();build();refresh();toast('تم التراجع عن التوحيد');break;
case'notdup':S.dis.add(k);save();S.dqc={};S.memo={};render();break;
case'undis':S.dis.delete(k);save();S.dqc={};S.memo={};render();break;
case'wreset':S.opt.w={...W0};save();S.memo={};render();break;
case'sreset':S.opt.sch={start:'',per:0,days:'',team:0,plan:''};save();render();break;
case'schd':{const cur=sched(AN()).days,d=+k,n=cur.includes(d)?cur.filter(x=>x!==d):[...cur,d];if(n.length){S.opt.sch.days=n.join(',');save();render()}break}
case'scopy':cpRun([secModel('sched')],'tsv',{...cpOpts(),date:'iso'});break;
case'scsv':dl(new Blob([cpCSV([secModel('sched')],{date:'iso'})],{type:'text/csv;charset=utf-8'}),fname('csv','schedule'));break;
case'cfgx':dl(new Blob([JSON.stringify(cfgObj(),null,2)],{type:'application/json'}),fname('json','settings'));break;
case'pcopy':cpRun([prioModel(AN())],'tsv',{...cpOpts(),date:'iso'});break;
case'pcsv':dl(new Blob([cpCSV([prioModel(AN())],{date:'iso'})],{type:'text/csv;charset=utf-8'}),fname('csv','next-plan'));break;
case'sample':S.raw={a:SA,b:SB,c:SC};S.imp=impNew();save();build();applyFilters();render();updDrawer();break;
case'clr':impClear(k);break;
case'fpick':{const i=t.closest('.dc').querySelector('input[type=file]');if(i)i.click();break}
case'fadd':{const i=t.parentNode.querySelector('input[type=file]');if(i)i.click();break}
case'frm':impRemove(k);break;
case'unm':document.querySelectorAll('[data-unml]').forEach(x=>x.textContent=x.textContent?'':S.un.map(nm).join('، '));break;
case'rfmt':{S.rep.fmt=k;openReport();const n=document.querySelector(`#modal [data-action="rfmt"][data-k="${k}"]`);if(n)n.focus();break}
case'export':{if(!activeSecs().length){$('#rerr').textContent='لا أقسام';break}$('#rerr').textContent='';const f=S.rep.fmt;if(f==='pdf'){closeAll();doPDF()}else if(f==='csv')doCSV();else if(f==='copy')cpReport();else doXLSX().catch(()=>$('#rerr').textContent='تعذر تحميل مكتبة XLSX');break}}});
document.addEventListener('change',e=>{const t=e.target;if(t.dataset.pk){const k=t.dataset.pk,F=S.filters;F[k]=t.checked?[...F[k],t.value]:F[k].filter(x=>x!==t.value);refresh()}
else if(t.dataset.cfg){const f=t.files[0];if(f)importCfg(f);t.value=''}
else if(t.dataset.sortsel){const id=t.dataset.sortsel,st=S.tbl[id];st.k=t.value;st.d=ASC.includes(t.value)?1:-1;document.getElementById('t-'+id).innerHTML=tblH(id);markScroll()}
else if(t.dataset.file){const fs=[...t.files],r=t.dataset.file==='*'?undefined:t.dataset.file;t.value='';if(fs.length)importFiles(fs,r)}
else if(t.dataset.impsel){impPickSrc(t.dataset.impsel,t.value)}
else if(t.dataset.rs){const id=t.dataset.rs;t.checked?S.rep.on.add(id):S.rep.on.delete(id);openReport();const n=document.querySelector(`[data-rs="${id}"]`);if(n)n.focus()}
else if(t.dataset.rm){const all=memberRows().map(r=>r.k);let m=S.rep.mem||all.slice();m=t.checked?[...new Set([...m,t.dataset.rm])]:m.filter(x=>x!==t.dataset.rm);S.rep.mem=m.length===all.length?null:m;t.parentNode.classList.toggle('on',t.checked)}
else if(t.dataset.ro==='charts'||t.dataset.ro==='pages')S.rep[t.dataset.ro]=t.checked});
document.addEventListener('input',e=>{const t=e.target;if(t.classList.contains('ds'))segInput(t);
else if(t.dataset.raw){const k=t.dataset.raw;S.raw[k]=t.value;deb(()=>setRaw(k,t.value),300)}
else if(t.dataset.search){const k=t.dataset.search,id=t.id,pos=t.selectionStart;S.sel[k]=t.value;deb(()=>{render();const n=document.getElementById(id);if(n){n.focus();n.setSelectionRange(pos,pos)}})}
else if(t.dataset.popq!=null){const q=norm(t.value);pop.querySelectorAll('label[data-n]').forEach(l=>l.style.display=l.dataset.n.includes(q)?'':'none')}
else if(t.dataset.opt){const k=t.dataset.opt,id=t.id,pos=t.selectionStart,v=Math.round(+latin(t.value));if(!isFinite(v)||v<1)return;S.opt[k]=k==='gapT'?Math.min(720,Math.max(7,v)):Math.min(500,v);save();deb(()=>{S.memo={};render();const n=document.getElementById(id);if(n){n.focus();try{n.setSelectionRange(pos,pos)}catch(e){}}})}
else if(t.dataset.w){const k=t.dataset.w,id=t.id,pos=t.selectionStart,v=Math.round(+latin(t.value));if(t.value.trim()===''||!isFinite(v)||v<0)return;S.opt.w[k]=Math.min(100,v);save();deb(()=>{S.memo={};render();refocus(id,pos)})}
else if(t.dataset.sch){const k=t.dataset.sch,id=t.id,pos=t.selectionStart;let v=t.value.trim();if(k==='per'||k==='team'){v=Math.round(+latin(v));if(!isFinite(v)||v<1)return;v=Math.min(k==='per'?20:12,v)}S.opt.sch[k]=v;save();deb(()=>{render();refocus(id,pos)},k==='start'?50:300)}
else if(t.dataset.ro&&t.dataset.ro!=='charts'&&t.dataset.ro!=='pages')S.rep[t.dataset.ro]=t.value});
document.addEventListener('paste',e=>{const t=e.target;if(t.dataset&&t.dataset.raw)setTimeout(()=>setRaw(t.dataset.raw,t.value),0)});
document.addEventListener('mouseover',e=>{const t=e.target.closest('[data-tip]');if(t){tip.textContent=t.dataset.tip;tip.style.opacity=1}else tip.style.opacity=0});
document.addEventListener('mousemove',e=>{if(tip.style.opacity==1){const w=tip.offsetWidth;tip.style.left=Math.min(innerWidth-w-8,Math.max(8,e.clientX-w/2))+'px';tip.style.top=(e.clientY-36)+'px'}});
document.addEventListener('focusout',e=>{const t=e.target;if(!(t.classList&&t.classList.contains('ds')))return;const df=t.closest('.df');setTimeout(()=>{if(!df.isConnected||df.contains(document.activeElement))return;padSegs(df);commitDate(df,true)},0)});
document.addEventListener('focusin',e=>{const t=e.target;if(t.classList&&t.classList.contains('ds')){t.dataset.sel='1';t.select()}});
document.addEventListener('mouseup',e=>{const t=e.target;if(t.dataset&&t.dataset.sel){e.preventDefault();delete t.dataset.sel}});
document.addEventListener('beforeinput',e=>{const t=e.target;if(t.classList&&t.classList.contains('ds')&&e.inputType==='insertText'&&t.selectionStart===t.selectionEnd&&t.value.length>=(t.dataset.s==='y'?4:2))t.value=''});
document.addEventListener('paste',e=>{const t=e.target;if(!(t.classList&&t.classList.contains('ds')))return;e.preventDefault();const df=t.closest('.df'),v=parseLoose((e.clipboardData||window.clipboardData).getData('text'));if(v==null){dateBad(df,'تاريخ غير صالح');return}setSegs(df,iso(v));dateOk(df);commitDate(df,false)});
document.addEventListener('keydown',e=>{if(e.target.classList&&e.target.classList.contains('ds')&&segKey(e))return;
if(e.key==='Escape'){if(tm.classList.contains('on')){tm.classList.remove('on');$('#thm').focus();return}closeAll()}
const tg=e.target;
if((e.key==='Enter'||e.key===' ')&&tg.matches&&tg.matches('[data-action]:not(button):not(input):not(a):not(textarea):not(select)')){e.preventDefault();tg.dispatchEvent(new MouseEvent('click',{bubbles:true}))}
else if(e.key===' '&&tg.matches&&tg.matches('label.chip[tabindex]')){e.preventDefault();const c=tg.querySelector('input');if(c)c.click()}
if((e.key==='ArrowDown'||e.key==='ArrowUp')&&tm.classList.contains('on')){e.preventDefault();const L=[...tm.querySelectorAll('.tmi')],i=L.indexOf(document.activeElement);L[(i+(e.key==='ArrowDown'?1:-1)+L.length)%L.length].focus()}
if(e.key==='Tab'){const o=$('#drawer.on,#modal.on');if(o){const f=[...o.querySelectorAll('button,input,textarea,select,[tabindex="0"]')].filter(x=>!x.disabled&&!x.hidden&&x.offsetParent!==null&&!x.classList.contains('vh'));if(f.length){const a=f[0],z=f[f.length-1],cur=document.activeElement;if(!o.contains(cur)){e.preventDefault();a.focus()}else if(e.shiftKey&&cur===a){e.preventDefault();z.focus()}else if(!e.shiftKey&&cur===z){e.preventDefault();a.focus()}}}}
const t=e.target.closest&&e.target.closest('.tab');if(t&&(e.key==='ArrowLeft'||e.key==='ArrowRight'||e.key==='Home'||e.key==='End')){e.preventDefault();const L=[...document.querySelectorAll('.tab')],i=L.indexOf(t),n=e.key==='Home'?0:e.key==='End'?L.length-1:(i+(e.key==='ArrowLeft'?1:-1)+L.length)%L.length;setTab(L[n].dataset.k);document.querySelector('.tab[aria-selected=true]').focus()}});
addEventListener('resize',()=>{syncTop();fitDock();placeBlob(true);scrollTab();markScroll()});addEventListener('scroll',()=>pop.classList.remove('on'),{passive:true});addEventListener('afterprint',()=>{$('#print-root').innerHTML=''});
if(mql.addEventListener)mql.addEventListener('change',()=>{if(document.documentElement.dataset.pref==='system')applyTheme('system')});
addEventListener('storage',e=>{if(e.key==='masar.theme'&&THEMES.some(x=>x[0]===e.newValue))applyTheme(e.newValue)});
addEventListener('hashchange',()=>{const t=S.tab,f=JSON.stringify(S.filters);readHash();if(t!==S.tab||f!==JSON.stringify(S.filters))refresh()});