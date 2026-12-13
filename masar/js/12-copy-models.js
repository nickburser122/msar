/* ==================================================================
 * Masar (unified) — copy-models · The copy system, part 1: clipboard writing with HTML+plain payloads, the
 * copy state (S.cp), the shared table models (cpModel/cpRaw), block models
 * for KPI rows, lists and charts, and modelOf() used by exports.
 * ================================================================== */
function copyTxt(t,msg,html){const ok=()=>toast(msg||'تم النسخ'),fb=()=>{const x=document.createElement('textarea');x.value=t;x.style.cssText='position:fixed;opacity:0';document.body.appendChild(x);x.select();try{document.execCommand('copy')&&ok()}catch(e){}x.remove()},wt=()=>navigator.clipboard&&navigator.clipboard.writeText?navigator.clipboard.writeText(t).then(ok,fb):fb();
if(html&&window.ClipboardItem&&navigator.clipboard&&navigator.clipboard.write){try{navigator.clipboard.write([new ClipboardItem({'text/plain':new Blob([t],{type:'text/plain'}),'text/html':new Blob([html],{type:'text/html'})})]).then(ok,wt)}catch(e){wt()}}else wt()}
function toast(m){const e=$('#toast');e.textContent=m;e.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.remove('on'),1800)}

const covK=()=>{const a=AN();if(!a.plans.length)return'';const P=lastPlan(a);return kpiP('تغطية '+P.name,pct(P.cov)+'%',P.sites.size+' من '+a.UN.size)+kpiP('لم تُزر قط',a.never)+kpiP('تحتاج انتباه',a.tc.crit+a.tc.high)};
function slicerItems(k){const F=S.filters,fr=F.from?parseDate(F.from):null,to=F.to?parseDate(F.to):null,tot=new Map(),fac=new Map();
S.visits.forEach(v=>{const x=k==='p'?v.plan:v.type;tot.set(x,(tot.get(x)||0)+1);if(match(v,F,fr,to,false,k))fac.set(x,(fac.get(x)||0)+1)});
const ks=[...tot.keys()];if(k!=='p')ks.sort((x,y)=>tot.get(y)-tot.get(x));return ks.map(x=>[x,fac.get(x)||0])}
function slicerRow(k,label){const F=S.filters,it=slicerItems(k);if(!it.length||(it.length===1&&it[0][0]===''))return'';
return`<div class="slic" role="group" aria-label="${label}"><span class="sl-l">${label}</span><button class="chip ${F[k].length?'':'on'}" data-action="slall" data-k="${k}">الكل</button>${it.map(([x,n])=>`<button class="chip ${F[k].includes(x)?'on':''} ${n?'':'z'}" aria-pressed="${F[k].includes(x)}" data-action="sl" data-k="${k}" data-v="${esc(x)}">${esc(fl(k,x))} <b>${n}</b></button>`).join('')}</div>`}
function renderSlicers(){const el=$('#slic'),ae=document.activeElement,ak=ae&&ae.dataset&&(ae.dataset.action==='sl'||ae.dataset.action==='slall')&&el.contains(ae)?[ae.dataset.action,ae.dataset.k,ae.dataset.v]:null;
el.innerHTML=slicerRow('p','الخطة')+slicerRow('t','نوع المرور');
if(ak){const n=[...el.querySelectorAll('button')].find(b=>b.dataset.action===ak[0]&&b.dataset.k===ak[1]&&b.dataset.v===ak[2]);if(n)n.focus()}}
const CPSEL='[data-tbl],[data-cp],[data-sec],.kpis,.mini,ul.find,.phl,.rs';
const NUMT=new Set(['int','dec','pct','days','date']);
const LRM='\u200E',RLM='\u200F';
S.cp={hdr:true,scope:false,date:'auto',all:true,dense:false,ps:0,fmt:'tsv'};
S.CH=[];
S.presets=[];
S.asT=new Set();
const SMB=()=>matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth';
const cpToday=()=>{const n=new Date();return Date.UTC(n.getFullYear(),n.getMonth(),n.getDate())};
const cpScope=()=>[periodTxt(),fsum(),fd(cpToday())].join(' · ');
const cpCell=v=>v==null||v===''||(typeof v==='number'&&!isFinite(v))?null:v;
const cpInfer=vs=>{const x=vs.find(v=>v!=null);return Array.isArray(x)?'list':typeof x==='number'?(Number.isInteger(x)?'int':'dec'):'text'};
const tblPs=o=>S.cp.ps>0?S.cp.ps:S.cp.ps<0?1e9:(S.cp.dense?Math.max(50,o.ps||25):(o.ps||25));
const psSel=()=>csel('ps','data-cpps',[[0,'تلقائي'],[25,'25'],[50,'50'],[100,'100'],[-1,'الكل']],S.cp.ps,{sm:1,al:'عدد الصفوف في الصفحة'});
const cpLbl=(l,t)=>t==='pct'&&!/%/.test(l)?l+' %':l;
function cpCols(cols){return cols.flatMap(c=>{if(c.copy===false||(!c.label&&!c.cp))return[];if(c.cp)return c.cp.map((x,i)=>({key:c.k+'#'+i,label:cpLbl(x.label,x.type),type:x.type,fmt:x.fmt,t:x.t}));return[{key:c.k,label:cpLbl(c.label,c.type),type:c.type,fmt:c.fmt,t:c.t||c.v||(r=>r[c.k])}]})}
function cpModel(title,cols,rows,x){const cc=cpCols(cols),data=rows.map(r=>cc.map(c=>cpCell(c.t(r))));return{title,columns:cc.map((c,i)=>({key:c.key,label:c.label,type:c.type||cpInfer(data.map(r=>r[i])),fmt:c.fmt})),rows:data,...x}}
function cpRaw(title,cols,rows,x){return{title,columns:cols.map((c,i)=>{const[l,t,f]=[].concat(c);return{key:'c'+i,label:l,type:t||'text',fmt:f}}),rows:rows.map(r=>r.map(cpCell)),...x}}
const cpHead=h=>{if(!h)return'';const c=h.cloneNode(true);c.querySelectorAll('.cps').forEach(x=>x.remove());return c.textContent.trim()};
function cpTitleOf(id){const q=String(id).replace(/["\\]/g,'\\$&'),n=document.querySelector(`[data-tbl="${q}"]`),h=n&&n.closest('.card')&&n.closest('.card').querySelector('.h');return cpHead(h)||S.T[id].o.title||id}
// The model behind an on-screen table with current sort/filters applied —
// the same model drives copy, CSV, XLSX and the report.
function modelOf(id,po){const T=S.T[id];if(!T)return null;const all=T.eff||T.rows,st=S.tbl[id],ps=tblPs(T.o),R=po&&st?all.slice(st.p*ps,st.p*ps+ps):all,x={};if(T.o.group!=null&&(!st||st.k==null||st.k===T.cols[T.o.group].k))x.group=T.o.group;return cpModel(cpTitleOf(id),T.cols,R,x)}
function cpReg(m,html){if(!m||html===EMP)return html;S.CH.push(m);return`<div class="cpw" data-cp="${S.CH.length-1}">${html}</div>`}
const cpSeries=(lbl,val,vt)=>({columns:[{key:'l',label:lbl||'البند',type:'text'},{key:'v',label:val||'القيمة',type:vt}],rows:[]});
function cpPairsModel(data,o){const m=cpSeries(o.lbl,o.val,o.type||(data.every(d=>Number.isInteger(d.v))?'int':'dec'));m.rows=data.map(d=>[d.name||d.label,cpCell(d.v)]);return m}
function cpDonutModel(parts){const tot=parts.reduce((s,p)=>s+p.v,0);return{columns:[{key:'l',label:'البند',type:'text'},{key:'v',label:'العدد',type:'int'},{key:'p',label:'النسبة %',type:'pct'}],rows:parts.map(p=>[p.label,p.v,Math.round(p.v/tot*100)])}}
function cpLineModel(s,p0){const names=s.map((q,i)=>q.name||(s.length>1?'السلسلة '+(i+1):'القيمة'));return{columns:[{key:'x',label:'الشهر',type:'date',fmt:'month'},...names.map((n,i)=>({key:'s'+i,label:n,type:'int'}))],rows:p0.map((p,i)=>[p.t??p.x,...s.map(q=>cpCell(q.pts[i]&&q.pts[i].y))])}}
function cpMatrixModel(rows,cols,V,corner){return{columns:[{key:'r',label:corner||'العضو',type:'text'},...cols.map((c,i)=>({key:'c'+i,label:c.label,type:'int'}))],rows:rows.map((r,i)=>[r.label,...V[i]])}}
function cpCovModel(a){return cpRaw('تغطية المناطق عبر الخطط',[['المنطقة'],['الجهات','int'],...a.plans.flatMap(P=>[[P.name+' %','pct'],[P.name+' مغطاة','int']])],a.regs.map(r=>[nm(r),a.regTot.get(r),...a.plans.flatMap(P=>{const g=P.reg.find(x=>x.r===r);return[g.tot?pct(g.cov/g.tot):0,g.cov]})]))}
function cpKV(l,t){t=String(t).replace(/\s+/g,' ').trim();let m;if(m=t.match(/^(-?\d[\d,]*(?:\.\d+)?)%$/))return[l+' %',+m[1].replace(/,/g,'')];if(m=t.match(/^(-?\d[\d,]*(?:\.\d+)?)$/))return[l,+m[1].replace(/,/g,'')];if(m=t.match(/^(-?\d[\d,]*(?:\.\d+)?) كم$/))return[l+' (كم)',+m[1].replace(/,/g,'')];return[l,t==='—'||t===''?null:t]}
const cpKvModel=rows=>({columns:[{key:'k',label:'البند',type:'text'},{key:'v',label:'القيمة',type:'text'}],rows:rows.map(([l,v])=>cpKV(l,v)),kv:true});
const cpListModel=(items,lbl)=>({columns:[{key:'t',label:lbl,type:'text'}],rows:items.map(x=>[x]),list:true});
function cpBlock(el,po){
if(el.dataset.tbl)return modelOf(el.dataset.tbl,po);
if(el.dataset.cp!=null){const m=S.CH[+el.dataset.cp];return m&&{...m}}
if(el.dataset.sec)return secModel(el.dataset.sec);
const tx=n=>n?n.textContent.replace(/\s+/g,' ').trim():'';
if(el.matches('.kpis'))return cpKvModel([...el.querySelectorAll('.kpi')].map(k=>[tx(k.querySelector('small')),tx(k.querySelector('strong'))]));
if(el.matches('.mini'))return cpKvModel([...el.children].map(k=>[tx(k.querySelector('small')),tx(k.querySelector('b'))]));
if(el.matches('ul.find'))return cpListModel([...el.children].map(li=>tx(li)),'البند');
if(el.matches('.rs'))return cpListModel([...el.querySelectorAll('.tg')].map(tx),'السبب');
if(el.matches('.phl'))return{columns:[{key:'p',label:'الخطة',type:'text'},{key:'d',label:'التواريخ',type:'text'},{key:'n',label:'الزيارات',type:'int'}],rows:[...el.querySelectorAll('.pr')].map(p=>{const e=tx(p.querySelector('em')),n=+e;return[tx(p.querySelector('b')),tx(p.querySelector('span')),e&&e!=='—'&&isFinite(n)?n:null]})};
return null}
const cpKind=el=>el.dataset.tbl?'جدول':el.dataset.cp!=null?'رسم':el.matches('.mini')?'ملخص':el.matches('.rs')?'الأسباب':el.matches('.phl')?'سجل الخطط':el.matches('ul.find')?'قائمة':'';
const cpTabName=()=>(TABS.find(t=>t[0]===S.tab)||['', 'التبويب'])[1];
function cpBlocks(root,po){
const els=root.matches(CPSEL)?[root]:[...root.querySelectorAll(CPSEL)],items=[];
els.forEach(el=>{if(el!==root){const p=el.parentElement.closest(CPSEL);if(p&&root.contains(p))return}
const m=cpBlock(el,po);if(!m)return;const card=el.closest('.card'),h=card&&card.querySelector('.h'),base=el.dataset.sec?m.title:(cpHead(h)||(el.matches('.kpis')?'المؤشرات':cpTabName()));
items.push({m,card,base,kind:cpKind(el)})});
const per=new Map();items.forEach(x=>per.set(x.card,(per.get(x.card)||0)+1));
const used=new Map();
return items.map(x=>{let t=x.base;if(x.card&&per.get(x.card)>1&&x.kind)t+=' · '+x.kind;const c=(used.get(t)||0)+1;used.set(t,c);if(c>1)t+=' ('+c+')';return{...x.m,title:t}})}
function cpDate(v,c,o,mode){const long=o.date==='long'||(o.date==='auto'&&mode==='text');return long?(c.fmt==='month'?ML.format(v):fd(v)):iso(v)}
function cpStr(v,c,o,mode){
if(v==null)return'';
if(c.type==='date')return cpDate(v,c,o,mode);
if(Array.isArray(v))return v.map(x=>c.fmt==='dates'&&typeof x==='number'?cpDate(x,{},o,mode):x).join('، ');
if(typeof v==='number')return String(c.type==='dec'||c.type==='pct'?+v.toFixed(2):v);
return String(v)}
const cpFlat=s=>String(s).replace(/[\t\r\n]+/g,' ');
const cpTsv=(s,num)=>{s=cpFlat(s);return!num&&/^[=+\-@]/.test(s)?"'"+s:s};
// Clipboard serialisers. One shared table model (columns with types, raw
// rows) backs the screen, every copy format and every export.
function cpTSV(ms,o){const out=[],multi=ms.length>1;
if(multi&&o.scope){if(o.rt)out.push(cpFlat(o.rt));out.push(cpFlat(cpScope()));out.push('')}
ms.forEach((m,i)=>{if(i)out.push('');if(multi||o.scope)out.push(cpFlat(m.title));if(!multi&&o.scope)out.push(cpFlat(cpScope()));
if(o.hdr||!m.columns.length)out.push(m.columns.map(c=>cpTsv(c.label)).join('\t'));
m.rows.forEach(r=>out.push(r.map((v,j)=>{const c=m.columns[j];return cpTsv(cpStr(v,c,o,'tsv'),typeof v==='number'||NUMT.has(c.type))}).join('\t')))});
return out.join('\n')}