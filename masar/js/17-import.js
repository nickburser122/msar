/* ==================================================================
 * Masar (unified) — import · The import pool: every XLSX sheet and side-by-side table is detected
 * (merged cells filled, hidden sheets deprioritised, windows-1256 fallback
 * for legacy CSV), classified (visits / per-member rows / directory / cost),
 * then resolved per field with per-purpose team merging and plan inference.
 * ================================================================== */
const ROLE={a:{t:'جدول الزيارات',tag:'مطلوب',kinds:['visits','person'],hint:'يلزم عمودا جهة المرور والتاريخ'},b:{t:'دليل الجهات',tag:'اختياري',kinds:['dir'],hint:'الجهة، المنطقة، الموقع'},c:{t:'تكلفة المواقع',tag:'اختياري',kinds:['cost'],hint:'الموقع، بدل سفر، السعر، المسافة'}},RK=['a','b','c'],SMP={a:SA,b:SB,c:SC},XRE=/\.(xlsx|xlsm|xls)$/i,ACC='.xlsx,.xlsm,.xls,.csv,.tsv,.txt',SAVED='البيانات المحفوظة';
const cell=v=>v==null?'':v,isTxt=v=>typeof v==='string'&&v.trim()!=='',iKey=(s,d)=>norm(s)+'|'+d,tsvC=v=>String(cell(v)).replace(/[\t\r\n]+/g,' ').trim();
// Detect every side-by-side table inside one sheet: find the best header
// row, split it into contiguous text blocks, keep blocks with >= 2 roles.
function sheetTables(file,sheet,aoa,hidden,off,X){const out=[];if(!aoa.length)return out;
let hi=-1,bs=1;for(let i=0;i<Math.min(aoa.length,RULES.sheetHeaderScanRows);i++){const s=hRoles(aoa[i].map(norm)).size;if(s>bs){bs=s;hi=i}}
if(hi<0)return out;
const hr=aoa[hi],W=hr.length,blocks=[];let c=0;
while(c<W){while(c<W&&!isTxt(hr[c]))c++;if(c>=W)break;let e=c;while(e<W&&isTxt(hr[e]))e++;blocks.push([c,e]);c=e}
const ok=blocks.filter(([a,b])=>hRoles(hr.slice(a,b).map(norm)).size>=2);
ok.forEach(([a,b])=>{const rows=aoa.slice(hi+1).map(r=>r.slice(a,b)).filter(r=>r.some(x=>String(cell(x)).trim()!==''));
out.push({file,sheet,hidden,hdr:hr.slice(a,b),h:hr.slice(a,b).map(norm),rows,rng:X?X.utils.encode_col(off+a)+':'+X.utils.encode_col(off+b-1):'',nblk:ok.length})});
return out}
// Classify one table (visits / per-member rows / directory / cost) and score
// it as a candidate for each import field.
function tabInfo(t){const ix={};Object.keys(HVN).forEach(k=>ix[k]=hIdx(t.h,k));t.ix=ix;t.n=t.rows.length;t.kind='other';t.keys=0;t.okRows=0;t.nsites=0;t.score=0;t.d0=null;t.d1=null;
if(ix.site>=0&&ix.date>=0){let ok=0,dn=0,dv=0,mf=0,mm=0,pf=0,rf=0,d0=1/0,d1=-1/0;const keys=new Set();
t.rows.forEach(r=>{const s=String(cell(r[ix.site])).trim(),dd=cell(r[ix.date]);if(String(dd).trim()!==''){dn++;const d=parseDate(dd);if(d!=null){dv++;if(s){ok++;keys.add(iKey(s,d));if(d<d0)d0=d;if(d>d1)d1=d}}}
if(ix.mem>=0&&String(cell(r[ix.mem])).trim()){mf++;if(splitNames(r[ix.mem]).length>1)mm++}
if(ix.plan>=0&&String(cell(r[ix.plan])).trim())pf++;if(ix.region>=0&&String(cell(r[ix.region])).trim())rf++});
t.keys=keys.size;t.okRows=ok;
if(dn>0&&dv/dn>=RULES.dateParseRatio&&ok>=3){const person=ix.mem>=0&&mf>0&&mm/mf<RULES.personMultiRatio&&ok/Math.max(1,keys.size)>=RULES.personRowsPerKey;t.kind=person?'person':'visits';t.d0=d0;t.d1=d1;
t.score=(person?keys.size:ok)*1000+(ix.plan>=0&&pf/t.n>.5?300:0)+(ix.region>=0&&rf/t.n>.5?200:0)+(ix.type>=0?100:0)+(ix.mem>=0?50*mf/t.n:0)-(person?1:0)-(t.hidden?5000:0)}}
else if(ix.site>=0&&ix.date<0&&(ix.region>=0||ix.loc>=0)&&t.n>=2){t.kind='dir';t.nsites=new Set(t.rows.map(r=>norm(cell(r[ix.site]))).filter(Boolean)).size}
else if(ix.loc>=0&&ix.site<0&&(ix.allow>=0||ix.fare>=0||ix.km>=0)&&t.n>=1)t.kind='cost'}
// Read every uploaded file: every XLSX sheet (merged cells filled, hidden
// sheets deprioritised) or CSV/TSV (UTF-8 with windows-1256 fallback).
async function impAnalyze(files){const X=await xlsx(),T=[],skipped=[];
for(const f of files){
if(XRE.test(f.name)){const wb=X.read(await f.arrayBuffer(),{type:'array'}),meta=(wb.Workbook&&wb.Workbook.Sheets)||[];
wb.SheetNames.forEach((sn,si)=>{const ws=wb.Sheets[sn];if(!ws||!ws['!ref']){skipped.push({f:f.name,s:sn});return}
const aoa=X.utils.sheet_to_json(ws,{header:1,raw:true,blankrows:true,defval:''}),R0=X.utils.decode_range(ws['!ref']);
(ws['!merges']||[]).forEach(m=>{if((m.e.r-m.s.r+1)*(m.e.c-m.s.c+1)>RULES.mergeCellCap)return;const v=(aoa[m.s.r-R0.s.r]||[])[m.s.c-R0.s.c];if(v===''||v==null)return;for(let r=m.s.r;r<=m.e.r;r++)for(let c=m.s.c;c<=m.e.c;c++){const row=aoa[r-R0.s.r];if(row&&(row[c-R0.s.c]===''||row[c-R0.s.c]==null))row[c-R0.s.c]=v}});
const ts=sheetTables(f.name,sn,aoa,!!(meta[si]&&meta[si].Hidden),R0.s.c,X);
if(!ts.length)skipped.push({f:f.name,s:sn});T.push(...ts)})}
else{const buf=await f.arrayBuffer();let txt;try{txt=new TextDecoder('utf-8',{fatal:true}).decode(buf)}catch(e){txt=new TextDecoder('windows-1256').decode(buf)}
const ts=sheetTables(f.name,'',csvRows(txt),false,0,null);if(!ts.length)skipped.push({f:f.name,s:''});T.push(...ts)}}
T.forEach(tabInfo);return{T,skipped}}
function tabRows(t){const ix=t.ix,out=[],gm=new Map();
t.rows.forEach(r=>{const s=String(cell(r[ix.site])).trim();if(!s)return;const d=parseDate(cell(r[ix.date]));if(d==null)return;
const o={site:s,d,k:iKey(s,d),region:ix.region>=0?String(cell(r[ix.region])).trim():'',plan:ix.plan>=0?String(cell(r[ix.plan])).trim().replace(/^(\d+)\.0+$/,'$1'):'',type:ix.type>=0?String(cell(r[ix.type])).trim():'',loc:ix.loc>=0?String(cell(r[ix.loc])).trim():'',mem:ix.mem>=0?splitNames(cell(r[ix.mem])):[]};
if(t.kind==='person'){const gk=o.k+'|'+norm(o.type);const g=gm.get(gk);if(g){o.mem.forEach(x=>{if(!g.mem.includes(x))g.mem.push(x)});return}gm.set(gk,o)}
out.push(o)});return out}
const tLab=t=>t.file+(t.sheet?' › '+t.sheet:'')+(t.nblk>1&&t.rng?' ('+t.rng+')':''),tShort=t=>t.file+(t.sheet?' › '+t.sheet:''),tkey=t=>t.file+'|'+t.sheet+'|'+t.rng;
function tStat(t){if(t.kind==='dir')return cn(t.nsites,U.site);if(t.kind==='cost')return cn(t.n,U.row);const n=t.kind==='person'?t.keys:t.okRows;return cn(n,U.visit)+(t.d0!=null?' · '+fd(t.d0)+' — '+fd(t.d1):'')}
function impNew(){return{pool:[],seq:0,seeded:false,force:{},R:null,err:{},skips:{}}}
S.imp=impNew();
function impSort(k,c){const f=k==='a'?(x,y)=>y.score-x.score:k==='b'?(x,y)=>y.nsites-x.nsites||y.n-x.n:(x,y)=>y.n-x.n;return[...c].sort((x,y)=>f(x,y)||(!!x.saved-!!y.saved))}
function impCand(k){return impSort(k,S.imp.pool.filter(t=>ROLE[k].kinds.includes(t.kind)))}
function impUse(k){const I=S.imp,f=I.force[k];if(f==='none')return null;const c=impCand(k);if(f){const t=c.find(x=>x.id===f);if(t)return t}return c[0]||null}
function impSeed(){const I=S.imp;if(I.seeded)return;I.seeded=true;
RK.forEach(k=>{const raw=S.raw[k];if(!raw||!raw.trim()||raw===SMP[k])return;
sheetTables(SAVED,ROLE[k].t,csvRows(raw),false,0,null).forEach(t=>{tabInfo(t);if(t.kind==='other')return;t.id='t'+(++I.seq);t.saved=1;I.pool.push(t)})})}
function impAdd(T,skipped,names){const I=S.imp,old={};
RK.forEach(k=>{const f=I.force[k];if(f&&f!=='none'){const t=I.pool.find(x=>x.id===f);if(t&&names.includes(t.file))old[k]=tkey(t)}});
I.pool=I.pool.filter(t=>!names.includes(t.file));
names.forEach(n=>{I.skips[n]=skipped.filter(x=>x.f===n&&x.s).map(x=>x.s)});
T.forEach(t=>{t.id='t'+(++I.seq);I.pool.push(t)});
RK.forEach(k=>{if(old[k]){const t=T.find(x=>tkey(x)===old[k]);if(t)I.force[k]=t.id;else delete I.force[k]}})}
// Resolve the import pool: pick each field's table, fill member names per
// visit purpose from sibling tables, fill region/location gaps, infer plans
// from date windows, then re-serialize the three fields as TSV.
function impPlan(){const I=S.imp,use={},out={},stat={};RK.forEach(k=>use[k]=impUse(k));
const P=use.a;
if(P){const rows=tabRows(P),pk=new Set(rows.map(o=>o.k));
const E=I.pool.filter(t=>t!==P&&(t.kind==='visits'||t.kind==='person')).map(t=>{const er=tabRows(t),ek=new Set(er.map(o=>o.k));let ov=0;ek.forEach(k=>{if(pk.has(k))ov++});return{t,er,ek,ov:ek.size?ov/ek.size:0,mk:new Set(er.filter(o=>o.mem.length).map(o=>o.k)).size}}).filter(x=>x.ov>=RULES.siblingOverlap&&x.ek.size>=RULES.siblingMinKeys).sort((x,y)=>y.mk-x.mk);
const maps=E.map(x=>{const m=new Map();x.er.forEach(o=>{(m.get(o.k)||m.set(o.k,[]).get(o.k)).push(o)});return m});
const seen=new Map(),fill=new Map(E.map(x=>[x.t.id,0])),tot=new Map(),tk=o=>o.k+'|'+norm(o.type);rows.forEach(o=>tot.set(tk(o),(tot.get(tk(o))||0)+1));let filled=0,fReg=0,fLoc=0;
const lt=(x,y)=>{for(let i=0;i<x.length;i++)if(x[i]!==y[i])return x[i]<y[i];return false},pickMem=(o,n)=>{const k=tot.get(tk(o));let best=null;for(let j=0;j<E.length;j++){let a=(maps[j].get(o.k)||[]).filter(x=>x.mem.length);if(!a.length)continue;const st=a.filter(x=>x.type&&o.type&&norm(x.type)===norm(o.type)),ty=st.length>0&&E[j].t.kind!=='person'?0:1;if(st.length)a=st;const sc=[ty,k>1&&a.length!==k?1:0,a.length,E[j].t.kind==='person'?1:0];if(!best||lt(sc,best.sc))best={j,a,sc}}
if(!best)return null;const a=best.a;return{j:best.j,mem:a.length===1?a[0].mem.slice():k===1?[...new Set(a.flatMap(x=>x.mem))]:a[Math.min(n,a.length-1)].mem.slice()}};
rows.forEach(o=>{const n=seen.get(tk(o))||0;seen.set(tk(o),n+1);
if(!o.mem.length){const q=pickMem(o,n);if(q){o.mem=q.mem;fill.set(E[q.j].t.id,fill.get(E[q.j].t.id)+1);filled++}}
if(!o.region)for(let j=0;j<E.length;j++){const a=maps[j].get(o.k);const x=a&&a.find(y=>y.region);if(x){o.region=x.region;fReg++;break}}
if(!o.loc)for(let j=0;j<E.length;j++){const a=maps[j].get(o.k);const x=a&&a.find(y=>y.loc);if(x){o.loc=x.loc;fLoc++;break}}});
let inferred=0;const withP=rows.filter(o=>o.plan!=='');
if(withP.length&&withP.length<rows.length&&withP.length>=rows.length*.5){const rg=new Map();withP.forEach(o=>{const r=rg.get(o.plan);if(!r)rg.set(o.plan,[o.d,o.d]);else{if(o.d<r[0])r[0]=o.d;if(o.d>r[1])r[1]=o.d}});
rows.forEach(o=>{if(o.plan!=='')return;let best='',bd=1/0;rg.forEach((r,p)=>{const dd=o.d<r[0]?r[0]-o.d:o.d>r[1]?o.d-r[1]:0;if(dd<bd){bd=dd;best=p}});if(best!==''&&bd<=RULES.planInferDays*DAY){o.plan=best;inferred++}})}
const L=[['جهة المرور','المنطقة','الخطة','المرور','التاريخ','القائم بالمرور','الموقع'].join('\t')];
rows.forEach(o=>L.push([o.site,o.region,o.plan,o.type,iso(o.d),o.mem.join(' - '),o.loc].map(tsvC).join('\t')));
out.a=L.join('\n');
const ds=rows.map(o=>o.d);
stat.a={n:rows.length,keys:pk.size,filled:E.map(x=>({t:x.t,n:fill.get(x.t.id)})).filter(x=>x.n>0),extra:E.filter(x=>x.t.kind==='visits').map(x=>({t:x.t,n:[...x.ek].filter(k=>!pk.has(k)).length})).filter(x=>x.n>0),inferred,fReg,fLoc,from:ds.length?Math.min(...ds):null,to:ds.length?Math.max(...ds):null}}
const D0=use.b;
if(D0){const ix=D0.ix,ex=col(D0.h,'استبعاد','مستبعد'),L=[['الجهة','المنطقة','الموقع'].concat(ex>=0?['استبعاد']:[]).join('\t')];let n=0;
D0.rows.forEach(r=>{const s=String(cell(r[ix.site])).trim();if(!s)return;n++;L.push([s,ix.region>=0?r[ix.region]:'',ix.loc>=0?r[ix.loc]:''].concat(ex>=0?[r[ex]]:[]).map(tsvC).join('\t'))});
out.b=L.join('\n');stat.b={n}}
const C0=use.c;
if(C0){const ix=C0.ix,L=['الموقع\tبدل سفر\tالسعر\tالمسافة'];let n=0;
C0.rows.forEach(r=>{const s=String(cell(r[ix.loc])).trim();if(!s)return;n++;L.push([s,ix.allow>=0?r[ix.allow]:'',ix.fare>=0?r[ix.fare]:'',ix.km>=0?r[ix.km]:''].map(tsvC).join('\t'))});
out.c=L.join('\n');stat.c={n}}
return{use,out,stat}}
function impCommit(){const I=S.imp,R=impPlan();I.R=R;
RK.forEach(k=>{if(R.out[k]!=null)S.raw[k]=R.out[k];else if(I.force[k]==='none'||(I.pool.length&&S.raw[k]===SMP[k]))S.raw[k]=''});
S.filters=F0();save();build();applyFilters();updDrawer();if(S.visits.length||!$('#content .dc'))render()}
function impSummary(before){const p=[];RK.forEach(k=>{const u=impUse(k);if(u&&tkey(u)!==before[k])p.push(ROLE[k].t+' ← '+tShort(u))});return p.length?'تم: '+p.join(' · '):'تمت إضافة الملفات'}
async function importFiles(files,role){files=[...files];if(!files.length)return;
try{impSeed();const before={};RK.forEach(k=>{const u=impUse(k);before[k]=u?tkey(u):''});
const{T,skipped}=await impAnalyze(files),I=S.imp;I.err={};
impAdd(T,skipped,files.map(f=>f.name));
if(role){const c=impSort(role,T.filter(t=>ROLE[role].kinds.includes(t.kind)));
if(!c.length){I.err[role]='لم يُعثر في الملف على '+ROLE[role].t+' ('+ROLE[role].hint+')';impCommit();return}
I.force[role]=c[0].id}
else if(!T.length){I.err.a='لم يُعثر في الملفات على جدول زيارات أو دليل جهات أو تكلفة مواقع (يلزم عمودا جهة المرور والتاريخ)';updDrawer();if(!$('#drawer').classList.contains('on')&&!$('#content .dc'))openDrawer();return}
impCommit();toast(impSummary(before));
if(!$('#drawer').classList.contains('on')&&!$('#content .dc'))openDrawer()}
catch(e){const k=role||'a';S.imp.err[k]=e&&e.message==='xlsx-load'?'تعذر تحميل مكتبة قراءة Excel، تحقق من الاتصال':'تعذر قراءة الملف';updDrawer()}}
function impPickSrc(k,id){impSeed();S.imp.force[k]=id;S.imp.err={};impCommit()}
function impClear(k){impSeed();S.imp.force[k]='none';S.imp.err={};impCommit()}
function impRemove(name){const I=S.imp,was={};RK.forEach(k=>{const u=impUse(k);was[k]=!!u&&u.file===name});
I.pool=I.pool.filter(t=>t.file!==name);delete I.skips[name];
RK.forEach(k=>{const f=I.force[k];if(f&&f!=='none'&&!I.pool.some(t=>t.id===f))delete I.force[k];if(was[k]&&!impUse(k))I.force[k]='none'});
I.err={};impCommit()}
const errOf=k=>[S.imp.err[k],S.err[k]].filter(Boolean).join(' · '),ntOf=k=>(S.nt[k]||[]).map(x=>`<div>${esc(x)}</div>`).join('');
function chipsHTML(){const I=S.imp,fs=[...new Set(I.pool.map(t=>t.file))],use=RK.map(k=>[k,impUse(k)]);
return fs.map(f=>{const n=I.pool.filter(t=>t.file===f).length,used=use.filter(([k,u])=>u&&u.file===f).map(([k])=>ROLE[k].t),sk=I.skips[f]||[],
tip=cn(n,['جدول','جدولان','جداول','جدولاً'])+(used.length?' · يُستخدم في: '+used.join('، '):' · غير مستخدم حالياً')+(sk.length?' · ورقات متجاهلة: '+sk.join('، '):'');
return`<span class="chip on ifc" ${tipA(tip)}><span class="ifn">${esc(f)}</span>${used.length?`<em>${used.length}/3</em>`:''}<button type="button" data-action="frm" data-k="${esc(f)}" aria-label="إزالة الملف">${ic('x')}</button></span>`}).join('')
+`<button type="button" class="chip" data-action="fadd">${ic('upload')}إضافة ملفات</button><input type="file" class="vh" tabindex="-1" multiple accept="${ACC}" data-file="*">`}
function srcHTML(k){const I=S.imp,c=impCand(k),u=impUse(k);
if(!I.pool.length)return'';
if(!c.length)return`<div class="mut isn">لا يوجد جدول مناسب في الملفات المرفوعة (${esc(ROLE[k].hint)})</div>`;
const o=c.map(t=>[t.id,tLab(t),tStat(t)]);if(k!=='a')o.push(['none','بدون','']);
let h=csel('imp-'+k,`data-impsel="${k}"`,o,u?u.id:'none',{al:ROLE[k].t});
if(u)h+=`<div class="mut ist">${esc(tStat(u))}</div>`;
if(k==='a'&&u&&I.R&&I.R.stat.a){const a=I.R.stat.a,l=[];
a.filled.forEach(x=>l.push(`أسماء الأعضاء لـ ${cn(x.n,U.visit)} مأخوذة من «${esc(tLab(x.t))}»`));
if(a.fReg)l.push(`منطقة ${cn(a.fReg,U.visit)} مأخوذة من أوراق أخرى`);
if(a.inferred)l.push(`خطة ${cn(a.inferred,U.visit)} استُنتجت من التاريخ`);
a.extra.forEach(x=>l.push(`«${esc(tLab(x.t))}» فيها ${cn(x.n,U.visit)} لا مقابل لها في الجدول المختار (لم تُضَف)`));
if(l.length)h+=`<ul class="isl">${l.map(x=>`<li>${x}</li>`).join('')}</ul>`}
return h}
function impRender(){document.querySelectorAll('[data-ichips]').forEach(e=>{e.innerHTML=chipsHTML()});document.querySelectorAll('[data-isrc]').forEach(e=>{e.innerHTML=srcHTML(e.dataset.isrc)})}
function drawerBody(inl){
return`<div class="ifl" data-ichips>${chipsHTML()}</div><p class="mut ihint">اسحب ملفاً أو أكثر إلى أي حقل أو إلى الصفحة. تُفحص كل ورقة وكل جدول فيها ويأخذ كل حقل ما يناسبه، والملفات اللاحقة تُكمل الناقص ولا تهدم ما اخترته.</p>
<div class="dcards">${RK.map(k=>`<div class="dc" data-role="${k}"><h3 class="h" style="margin-bottom:8px">${ROLE[k].t} <span style="font-size:11px">· ${ROLE[k].tag}</span></h3><div class="isrc" data-isrc="${k}">${srcHTML(k)}</div><textarea data-raw="${k}" placeholder="الصق الجدول هنا أو اسحب ملفاً" spellcheck="false">${esc(S.raw[k])}</textarea><div class="row"><span data-cnt="${k}">${S.cnt[k]} صف</span><span class="sp"></span><button type="button" class="btn" style="padding:4px 10px" data-action="fpick" data-k="${k}">${ic('upload')}رفع</button><button type="button" class="btn" style="padding:4px 10px" data-action="clr" data-k="${k}">${ic('x')}مسح</button><input type="file" class="vh" tabindex="-1" multiple accept="${ACC}" data-file="${k}"></div><div class="err" data-err="${k}">${esc(errOf(k))}</div><div class="mut nt" data-nt="${k}">${ntOf(k)}</div></div>`).join('')}</div>
<div class="row" style="display:flex;gap:10px;align-items:center;margin-top:14px;font-size:12px"><button class="lnk mut" data-action="sample">بيانات تجريبية</button><button class="mut lnk" data-action="unm" data-unm ${S.un.length?'':'hidden'}>${unTxt()}</button><span class="sp"></span>${inl?'':`<button class="btn p" data-action="close">عرض</button>`}</div><div data-unml class="mut" style="font-size:12px;margin-top:6px"></div>`}
function setRaw(k,v){S.imp=impNew();S.raw[k]=v;save();build();applyFilters();updDrawer();if(S.visits.length||!$('#content .dc'))render()}
function updDrawer(){document.querySelectorAll('[data-raw]').forEach(t=>{if(t!==document.activeElement)t.value=S.raw[t.dataset.raw]});document.querySelectorAll('[data-cnt]').forEach(e=>{const n=S.cnt[e.dataset.cnt]+' صف';if(e.textContent!==n){e.textContent=n;e.classList.remove('pulse');e.offsetWidth;e.classList.add('pulse')}});document.querySelectorAll('[data-err]').forEach(e=>e.textContent=errOf(e.dataset.err));document.querySelectorAll('[data-nt]').forEach(e=>{e.innerHTML=ntOf(e.dataset.nt)});document.querySelectorAll('[data-unm]').forEach(e=>{e.textContent=unTxt();e.hidden=!S.un.length});impRender()}