/* ==================================================================
 * Masar (unified) — copy-serial · The copy system, part 2: serialisers (TSV with formula guard, readable
 * text with direction marks, Markdown, RTL HTML tables, guarded CSV),
 * copy menus/shortcuts, and the chart wrappers that register data models.
 * ================================================================== */
const cpNums=s=>String(s).replace(/\d[\d.,:\/\-]*\d|\d/g,m=>LRM+m+LRM);
function cpLabel(c){return String(c.label||'').replace(/\s*\([^)]*\)/g,'').replace(/\s*%/g,'').trim()||String(c.label||'')}
function cpRowText(m,r,o,skip){const parts=[];let k=0;m.columns.forEach((c,j)=>{const v=r[j];if(v==null||skip.includes(j))return;const s=cpStr(v,c,o,'text');let p;
if(c.type==='days')p=cpLabel(c)+' '+cn(+v,U.day);
else if(c.type==='pct')p=cpLabel(c)+': '+s+'%';
else if(c.type==='int'||c.type==='dec'||c.type==='date')p=(k===0?'':c.label+': ')+s;
else p=k<2?s:c.label+': '+s;
parts.push(p);k++});return parts.join(' — ')}
function cpGroupHead(m,v,o){const c=m.columns[m.group];if(m.gh)return m.gh(v);if(c.type==='date')return WD[new Date(v).getUTCDay()]+' · '+cpStr(v,c,o,'text');return cpStr(v,c,o,'text')}
function cpText(ms,o){const out=[],multi=ms.length>1;
if(multi&&o.scope){if(o.rt)out.push(RLM+o.rt);out.push(RLM+cpScope());out.push('')}
ms.forEach((m,i)=>{if(i)out.push('');out.push(RLM+m.title);if(o.scope&&!multi)out.push(RLM+cpScope());out.push('');
if(!m.rows.length){out.push(RLM+'—');return}
if(m.kv){m.rows.forEach(r=>{if(r[1]!=null)out.push(RLM+cpNums(r[0]+': '+cpStr(r[1],m.columns[1],o,'text')))})}
else if(m.list){m.rows.forEach(r=>out.push(RLM+'• '+cpNums(r[0])))}
else if(m.para){m.rows.forEach(r=>{out.push(RLM+r[0]);out.push(RLM+cpNums(r[1]));out.push('')})}
else{const rk=m.columns[0]&&m.columns[0].label==='الترتيب'?0:-1,sk=[m.group,rk].filter(x=>x!=null&&x>=0);let g,n=0,first=true;m.rows.forEach(r=>{if(m.group!=null){const gv=r[m.group];if(first||gv!==g){g=gv;n=0;if(!first)out.push('');out.push(RLM+cpNums(cpGroupHead(m,gv,o)))}}first=false;n++;out.push(RLM+cpNums((rk>=0&&r[0]!=null?r[0]:n)+'. '+cpRowText(m,r,o,sk)))})}});
return out.join('\n').replace(/\n{3,}/g,'\n\n').replace(/\n+$/,'')}
const cpMd=s=>cpFlat(s).replace(/\|/g,'\\|');
function cpMD(ms,o){const out=[],multi=ms.length>1;
if(multi&&o.scope){if(o.rt)out.push('# '+o.rt);out.push('_'+cpScope()+'_');out.push('')}
ms.forEach((m,i)=>{if(i)out.push('');out.push('### '+cpFlat(m.title));if(o.scope&&!multi)out.push('_'+cpFlat(cpScope())+'_');out.push('');
out.push('| '+m.columns.map(c=>cpMd(c.label)).join(' | ')+' |');out.push('| '+m.columns.map(()=>'---').join(' | ')+' |');
m.rows.forEach(r=>out.push('| '+r.map((v,j)=>cpMd(cpStr(v,m.columns[j],o,'md'))).join(' | ')+' |'))});
return out.join('\n')}
const CPTD='style="border:1px solid #999;padding:4px 8px;text-align:right"',CPTX='style="border:1px solid #999;padding:4px 8px;text-align:right;mso-number-format:\'\\@\'"';
function cpHTML(ms,o){return'<div dir="rtl">'+ms.map(m=>`<p dir="rtl"><b>${esc(m.title)}</b></p>${o.scope?`<p dir="rtl">${esc(cpScope())}</p>`:''}<table dir="rtl" style="border-collapse:collapse">${o.hdr||!m.columns.length?`<thead><tr>${m.columns.map(c=>`<th ${CPTD}>${esc(c.label)}</th>`).join('')}</tr></thead>`:''}<tbody>${m.rows.map(r=>`<tr>${r.map((v,j)=>{const s=cpStr(v,m.columns[j],o,'html');return`<td ${typeof v!=='number'&&/^[=+\-@]/.test(s)?CPTX:CPTD}>${esc(s)}</td>`}).join('')}</tr>`).join('')}</tbody></table>`).join('<p></p>')+'</div>'}
const csvQ=(c,num)=>{c=String(c??'');return(!num&&/^[=+\-@]/.test(c)?"'":'')+(/[",\n\r]/.test(c)?'"'+c.replace(/"/g,'""')+'"':c)};// CSV cell: quote, and prefix ' to cells that could act as a formula (=+-@) unless numeric
function cpCSV(ms,o){const L=[];ms.forEach((m,i)=>{if(ms.length>1){if(i)L.push('');L.push(csvQ(m.title))}L.push(m.columns.map(c=>csvQ(c.label)).join(','));m.rows.forEach(r=>L.push(r.map((v,j)=>csvQ(cpStr(v,m.columns[j],o,'csv'),typeof v==='number'||NUMT.has(m.columns[j].type))).join(',')))});return'\uFEFF'+L.join('\r\n')}
function cpPayload(ms,fmt,o){const n=ms.reduce((s,m)=>s+m.rows.length,0);let plain,html;
if(fmt==='text'){plain=cpText(ms,o);html='<div dir="rtl">'+plain.split('\n').map(l=>`<p dir="rtl">${esc(l.replace(/[\u200E\u200F]/g,''))}</p>`).join('')+'</div>'}
else if(fmt==='md'){plain=cpMD(ms,o);html=cpHTML(ms,o)}
else{plain=cpTSV(ms,o);html=cpHTML(ms,o)}
return{plain,html,n}}
const cpOpts=()=>({hdr:S.cp.hdr,scope:S.cp.scope,date:S.cp.date});
function cpRun(ms,fmt,o){if(!ms.length||!ms.some(m=>m.rows.length)){toast('لا بيانات للنسخ');return}const p=cpPayload(ms,fmt,o||cpOpts());copyTxt(p.plain,'تم نسخ '+cn(p.n,U.row),p.html)}
function cpReport(){const ms=activeSecs().map(id=>{const m=secModel(id);m.title=secName(id);return m});cpRun(ms,S.cp.fmt,{...cpOpts(),rt:S.rep.title})}
function cpOutCell(v,c,D){if(v==null)return'';if(c.type==='date')return D(v);if(Array.isArray(v))return v.map(x=>c.fmt==='dates'&&typeof x==='number'?D(x):x).join('، ');if(typeof v==='number'&&(c.type==='dec'||c.type==='pct'))return+v.toFixed(2);return v}
function secData(id,D){const m=secModel(id);return{head:m.columns.map(c=>c.label),rows:m.rows.map(r=>r.map((v,i)=>cpOutCell(v,m.columns[i],D))),chart:m.chart,members:m.members,model:m}}
function cpSave(){save()}
function cpLoad(st){const c=st.cp;if(c&&typeof c==='object'){['hdr','scope','all','dense'].forEach(k=>{if(typeof c[k]==='boolean')S.cp[k]=c[k]});if([0,25,50,100,-1].includes(c.ps))S.cp.ps=c.ps;if(['tsv','text','md'].includes(c.fmt))S.cp.fmt=c.fmt;if(['auto','iso','long'].includes(c.date))S.cp.date=c.date}
if(Array.isArray(st.presets))S.presets=st.presets.filter(p=>p&&typeof p.name==='string'&&p.name&&Array.isArray(p.order)&&Array.isArray(p.on)).slice(0,RULES.maxPresets).map(p=>({name:p.name.slice(0,60),order:p.order.map(String),on:p.on.map(String),title:typeof p.title==='string'?p.title.slice(0,120):'',author:typeof p.author==='string'?p.author.slice(0,120):'',charts:p.charts!==false,pages:p.pages!==false,cp:p.cp&&typeof p.cp==='object'?{fmt:['tsv','text','md'].includes(p.cp.fmt)?p.cp.fmt:'tsv',hdr:p.cp.hdr!==false,scope:!!p.cp.scope,date:['auto','iso','long'].includes(p.cp.date)?p.cp.date:'auto'}:null}))}
function cpPresetNow(name){return{name,order:[...S.rep.order],on:[...S.rep.on],title:S.rep.title,author:S.rep.author,charts:S.rep.charts,pages:S.rep.pages,cp:{fmt:S.cp.fmt,hdr:S.cp.hdr,scope:S.cp.scope,date:S.cp.date}}}
function cpPresetApply(p){const ids=SECS.map(s=>s[0]),ord=p.order.filter(id=>ids.includes(id));S.rep.order=[...ord,...ids.filter(id=>!ord.includes(id))];S.rep.on=new Set(p.on.filter(id=>ids.includes(id)));S.rep.title=p.title||S.rep.title;S.rep.author=p.author||'';S.rep.charts=p.charts!==false;S.rep.pages=p.pages!==false;S.rep.mem=null;if(p.cp)Object.assign(S.cp,p.cp)}
function cpRepOpts(){return`<div style="display:grid;gap:8px;margin-bottom:12px"><div class="seg" style="margin:0">${[['tsv','TSV'],['text','نص مقروء'],['md','Markdown']].map(([f,l])=>`<button class="${S.cp.fmt===f?'on':''}" data-action="cpfmt" data-k="${f}">${l}</button>`).join('')}</div><div class="swg">${sw('data-cpo="hdr"','صف العناوين',S.cp.hdr)}${sw('data-cpo="scope"','سياق التقرير',S.cp.scope)}</div>${cpDateSeg()}</div>`}
const cpDateSeg=()=>`<div class="seg" style="margin:0" role="group" aria-label="نمط التاريخ">${[['auto','تاريخ تلقائي'],['iso','ISO'],['long','عربي']].map(([k,l])=>`<button class="${S.cp.date===k?'on':''}" data-action="cpdate" data-k="${k}">${l}</button>`).join('')}</div>`;
function cpPresetRow(){return`<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:0 0 12px"><div style="flex:1;min-width:140px">${csel('rp','data-rp="load"',[['','قوالب محفوظة…'],...S.presets.map((p,i)=>[String(i),p.name])],S.rpSel??'',{al:'القوالب المحفوظة'})}</div>${S.presets.length?'<button class="btn" data-action="rpdel" style="padding:4px 10px;font-size:12px">حذف</button>':''}</div><div style="display:flex;gap:8px;margin:0 0 12px"><input class="inp" data-rpn placeholder="اسم القالب" maxlength="60" style="flex:1"><button class="btn" data-action="rpsave" style="padding:4px 10px;font-size:12px">حفظ الأقسام الحالية كقالب</button></div>`}
function cpDecorate(){
document.documentElement.classList.toggle('dense',S.cp.dense);
const bc=$('#bcp');if(bc)bc.hidden=!S.visits.length;
const btns=(ch)=>`<span class="cps"><button class="btn cpb" data-action="cpone" title="نسخ كجدول" aria-label="نسخ كجدول">${ic('copy')}</button><button class="btn cpb" data-action="cpmenu" aria-haspopup="menu" title="خيارات النسخ" aria-label="خيارات النسخ">▾</button>${ch?`<button class="btn cpb" data-action="cpview" title="عرض كجدول أو رسم" aria-label="عرض كجدول أو رسم">${ic('table')}</button>`:''}</span>`;
document.querySelectorAll('#content .h').forEach(h=>{if(h.tagName==='SUMMARY'||h.querySelector('.cps'))return;const sc=h.parentElement;if(!sc.querySelector(CPSEL))return;h.insertAdjacentHTML('beforeend',btns(!!sc.querySelector('[data-cp]')))});
document.querySelectorAll('#content .kpis').forEach(k=>{if(!k.querySelector('.cps'))k.insertAdjacentHTML('beforeend',btns(false))});
document.querySelectorAll('#content [data-cp]').forEach(w=>{if(S.asT.has(cpViewKey(w)))cpView(w,true)})}
function cpRoot(b){const k=b.closest('.kpis');if(k)return k;const h=b.closest('.h');return h?h.parentElement:null}
function cpViewKey(w){const sc=w.closest('.card')||w.parentElement,h=sc.querySelector('.h');return cpHead(h)+':'+[...sc.querySelectorAll('[data-cp]')].indexOf(w)+':'+S.tab}
function cpTableHTML(m){const o={date:'long',hdr:true};return`<div class="tw"><table class="cpt"><thead><tr>${m.columns.map(c=>`<th>${esc(c.label)}</th>`).join('')}</tr></thead><tbody>${m.rows.map(r=>`<tr>${r.map((v,j)=>`<td>${esc(cpStr(v,m.columns[j],o,'html'))}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`}
function cpView(w,on){const m=S.CH[+w.dataset.cp];if(!m)return;if(on&&w.dataset.vt!=='1'){w._orig=w.innerHTML;w.innerHTML=cpTableHTML(m);w.dataset.vt='1';markScroll()}else if(!on&&w.dataset.vt==='1'){w.innerHTML=w._orig;delete w.dataset.vt;markScroll()}}
function cpToggleView(root){const ws=[...root.querySelectorAll('[data-cp]')];if(!ws.length)return;const on=ws.some(w=>w.dataset.vt!=='1');ws.forEach(w=>{cpView(w,on);const k=cpViewKey(w);on?S.asT.add(k):S.asT.delete(k)})}
function cpMenu(btn){const cm=$('#cmenu');if(cm.classList.contains('on')&&cm._b===btn){cm.classList.remove('on');return}
const root=cpRoot(btn);if(!root)return;S.cpEl=root;cm._b=btn;
const paged=[...root.querySelectorAll('[data-tbl]')].some(w=>{const T=S.T[w.dataset.tbl];return T&&(T.eff||T.rows).length>tblPs(T.o)});
const dtl=root.closest('.dtl');
cm.innerHTML=`<button class="tmi" role="menuitem" data-action="cpgo" data-f="tsv">${ic('copy')}<span>جدول (TSV)</span></button><button class="tmi" role="menuitem" data-action="cpgo" data-f="text">${ic('copy')}<span>نص مقروء</span></button><button class="tmi" role="menuitem" data-action="cpgo" data-f="md">${ic('copy')}<span>جدول Markdown</span></button>${paged&&S.cp.all?`<button class="tmi" role="menuitem" data-action="cpgo" data-f="tsv" data-p="1">${ic('copy')}<span>الصفحة الحالية فقط</span></button>`:''}${dtl?`<button class="tmi" role="menuitem" data-action="cpdtl">${ic('copy')}<span>كل لوحة التفاصيل</span></button>`:''}<div class="sep"></div>${sw('data-cpo="hdr"','صف العناوين',S.cp.hdr)}${sw('data-cpo="scope"','كتلة السياق',S.cp.scope)}${sw('data-cpo="all"','كل الصفوف (لا الصفحة فقط)',S.cp.all)}${cpDateSeg()}`;
const r=btn.getBoundingClientRect();cm.style.top=Math.min(r.bottom+6,innerHeight-330)+'px';cm.style.left=Math.max(8,Math.min(r.left,innerWidth-262))+'px';pop.classList.remove('on');tm.classList.remove('on');cm.classList.add('on');const f=cm.querySelector('.tmi');if(f)f.focus()}
function cpRefreshTables(){document.querySelectorAll('[data-tbl]').forEach(w=>{const id=w.dataset.tbl;if(S.tbl[id])S.tbl[id].p=0;if(S.T[id])w.innerHTML=tblH(id)});markScroll()}
function cpKeyCopy(e){if(!((e.ctrlKey||e.metaKey)&&e.shiftKey&&(e.key==='C'||e.key==='c')))return;const t=e.target&&e.target.closest?e.target:document.activeElement,root=t&&t.closest?(t.closest('.kpis')||t.closest('.card')):null;if(!root||!root.querySelector(CPSEL)&&!root.matches(CPSEL))return;e.preventDefault();cpRun(cpBlocks(root,!S.cp.all),'tsv')}
document.addEventListener('keydown',e=>{cpKeyCopy(e);const cm=$('#cmenu');if(!cm.classList.contains('on'))return;if(e.key==='Escape'){cm.classList.remove('on');if(cm._b&&cm._b.isConnected)cm._b.focus();e.stopPropagation()}else if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();const L=[...cm.querySelectorAll('.tmi')],i=L.indexOf(document.activeElement);if(L.length)L[(i+(e.key==='ArrowDown'?1:-1)+L.length)%L.length].focus()}},true);
document.addEventListener('click',e=>{const cm=$('#cmenu'),t=e.target.closest('[data-action]');if(!e.target.closest('#cmenu')&&!(t&&t.dataset.action==='cpmenu'))cm.classList.remove('on');if(!t)return;const a=t.dataset.action;
if(a==='cpone'){const r=cpRoot(t);if(r)cpRun(cpBlocks(r,!S.cp.all),'tsv')}
else if(a==='cpmenu'){e.stopPropagation();cpMenu(t)}
else if(a==='cpgo'){cm.classList.remove('on');if(S.cpEl)cpRun(cpBlocks(S.cpEl,t.dataset.p==='1'||!S.cp.all),t.dataset.f)}
else if(a==='cpdtl'){cm.classList.remove('on');const d=S.cpEl&&S.cpEl.closest('.dtl');if(d)cpRun(cpBlocks(d,!S.cp.all),'tsv')}
else if(a==='cpview'){const r=cpRoot(t);if(r)cpToggleView(r)}
else if(a==='cptab'){const c=$('#content');cpRun(cpBlocks(c,!S.cp.all),'tsv',{...cpOpts(),rt:cpTabName()})}
else if(a==='cpdate'){S.cp.date=t.dataset.k;cpSave();t.parentNode.querySelectorAll('button').forEach(b=>b.classList.toggle('on',b===t))}
else if(a==='cpfmt'){S.cp.fmt=t.dataset.k;cpSave();t.parentNode.querySelectorAll('button').forEach(b=>b.classList.toggle('on',b===t))}
else if(a==='dense'){S.cp.dense=!S.cp.dense;cpSave();t.classList.toggle('on',S.cp.dense);t.setAttribute('aria-checked',S.cp.dense);document.documentElement.classList.toggle('dense',S.cp.dense);cpRefreshTables()}
else if(a==='rpsave'){const inp=document.querySelector('#modal [data-rpn]'),n=inp?inp.value.trim():'';if(!n)toast('اكتب اسم القالب أولاً');else{const p=cpPresetNow(n.slice(0,60)),i=S.presets.findIndex(x=>x.name===p.name);i<0?S.presets.push(p):S.presets[i]=p;cpSave();openReport();toast('تم حفظ القالب')}}
else if(a==='rpdel'){const s=document.querySelector('#modal [data-rp="load"]'),i=s?+s.value:NaN;if(s&&s.value!==''&&S.presets[i]){S.presets.splice(i,1);S.rpSel='';cpSave();openReport();toast('تم حذف القالب')}else toast('اختر قالباً أولاً')}});
document.addEventListener('change',e=>{const t=e.target;
if(t.dataset.cpo){S.cp[t.dataset.cpo]=t.checked;cpSave()}
else if(t.dataset.cpps!=null){S.cp.ps=+t.value;cpSave();cpRefreshTables()}
else if(t.dataset.rp==='load'&&t.value!==''){const p=S.presets[+t.value];S.rpSel=t.value;if(p){cpPresetApply(p);openReport();toast('تم تحميل القالب')}}});
addEventListener('scroll',()=>$('#cmenu').classList.remove('on'),{passive:true});

const cmo=d=>({lbl:d.cm&&d.cm[0],val:d.cm&&d.cm[1],type:d.cm&&d.cm[2]});
const cm=(d,l,v,t)=>(d.cm=[l,v,t],d);
function bars(data,o={}){if(!data.length)return EMP;if(o.horizontal===false)return vbars(data);return cpReg(cpPairsModel(data,cmo(data)),bars0(data,o))}
function vbars(data,top){if(!data.length)return EMP;return cpReg(cpPairsModel(data,cmo(data)),vbars0(data,top))}
function line(series){if(!series.length)return EMP;const s=Array.isArray(series[0]?.pts)?series:[{pts:series}],p0=s[0].pts;if(!p0.length)return EMP;return cpReg(cpLineModel(s,p0),line0(series))}
function heatCalendar(ds,range){if(!ds.length)return EMP;return cpReg({columns:[{key:'d',label:'التاريخ',type:'date'},{key:'n',label:'الزيارات',type:'int'}],rows:[...cnt(ds,d=>d)].sort((a,b)=>a[0]-b[0])},heatCalendar0(ds,range))}
function donut(parts){if(!parts.length)return EMP;return cpReg(cpDonutModel(parts),donut0(parts))}
function matrix(rows,cols,val,o={}){if(!rows.length||!cols.length)return EMP;const V=rows.map(r=>cols.map(c=>val(r,c)||0));return cpReg(cpMatrixModel(rows,cols,V,o.corner),matrix0(rows,cols,val,o))}
function gbars(data,names){if(!data.length)return EMP;return cpReg({columns:[{key:'l',label:'البند',type:'text'},...names.map((n,i)=>({key:'v'+i,label:n,type:'int'}))],rows:data.map(d=>[d.label,...d.vals])},gbars0(data,names))}
function timeline(ds,range){if(!ds.length)return EMP;return cpReg({columns:[{key:'d',label:'تواريخ الزيارة',type:'date'}],rows:ds.map(d=>[d])},timeline0(ds,range))}
const covMatrix=a=>cpReg(cpCovModel(a),covMatrix0(a));
const mxCards=()=>{const m=mmonData(),g=mregData();return card('الأعضاء × الشهور',ic('users'),matrix(m.rows,m.cols,m.val))+card('الأعضاء × المناطق',ic('users'),matrix(g.rows,g.cols,g.val))};
const TMX=()=>`<div class="sep"></div><button class="tmi ${S.cp.dense?'on':''}" role="menuitemcheckbox" aria-checked="${S.cp.dense}" data-action="dense">${ic('table')}<span>جداول مضغوطة</span><span class="ck">${ic('check')}</span></button><label class="psl">عدد الصفوف في الصفحة${psSel()}</label>`;
