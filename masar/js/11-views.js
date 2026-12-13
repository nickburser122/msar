/* ==================================================================
 * Masar (unified) — views · Quality / next-plan / sites views, site detail, and the glance cards.
 * Also the rule-based insight cards (member / site / region) adopted from
 * the Masar lite rebuild.
 * ================================================================== */
V.quality=()=>{const q=dqData(),hasD=S.dir.size>0,sb='style="padding:3px 10px;font-size:12px"';
const pairT=(id,L,t)=>tbl(id,pairCols(t,sb),L,{sort:'s'});
const al=[...Object.entries(S.alias.s).map(x=>['s',...x]),...Object.entries(S.alias.m).map(x=>['m',...x])];
let h=`<div class="kpis">${kpiP('جهات متشابهة',q.ds.length)}${kpiP('أعضاء متشابهون',q.dm.length)}${hasD?kpiP('جهات خارج الدليل',q.nd.length):''}${kpiP('تواريخ غير صالحة',S.q.bad.length)}${kpiP('زيارات مكررة',S.q.dup.length,'الجهة نفسها في اليوم نفسه')}${kpiP('مناطق متعارضة',S.q.reg.length)}${kpiP('زيارات بلا أعضاء',S.q.nom.length,'خارج تحليل الأعضاء')}</div>`
+`<section class="card note"><div>${ic('check')}</div><div><b>لماذا يهم هذا</b><div class="mut" style="font-size:13px">الاسم المكتوب بطريقتين يُحسب جهتين: واحدة مزارة وأخرى «لم تُزر قط»، فتتضخم قائمة غير المغطاة وتتغير الأولويات. التوحيد لا يعدّل بياناتك الأصلية؛ يُطبَّق عند القراءة ويمكن التراجع عنه في أي وقت.</div></div></section>`;
if(q.ds.length)h+=card('جهات متشابهة الأسماء',ic('building'),pairT('dqs',q.ds,'s'));
if(q.dm.length)h+=card('أعضاء متشابهون في الاسم',ic('users'),pairT('dqm',q.dm,'m'));
if(q.nd.length)h+=card('جهات في الزيارات غير موجودة في الدليل',ic('pin'),tbl('dqn',[{k:'name',label:'الجهة في الزيارات',v:o=>nm(o.k),f:o=>lk('sites',o.k)},{k:'n',label:'الزيارات',type:'int'},{k:'best',label:'أقرب اسم في الدليل',v:o=>o.s,cp:[{label:'أقرب اسم في الدليل',t:o=>o.best?nm(o.best):null},{label:'درجة التشابه %',type:'pct',t:o=>o.best?pct(o.s):null}],f:o=>o.best?`${esc(nm(o.best))} <span class="mut">${pct(o.s)}%</span>`:'<span class="mut">لا يوجد اسم قريب</span>'},{k:'x',label:'',v:()=>0,f:o=>o.best?`<button class="btn" ${sb} data-action="merge" data-t="s" data-f="${esc(o.k)}" data-k="${esc(o.best)}">توحيد باسم «${esc(nm(o.best))}»</button>`:''}],q.nd,{sort:'n'}));
if(S.q.bad.length)h+=card('صفوف بتاريخ غير صالح',ic('calendar'),tbl('dqb',[{k:'row',label:'الصف',type:'int'},{k:'val',label:'القيمة',t:o=>o.val,f:o=>esc(o.val||'(فارغ)')},{k:'site',label:'الجهة'}],S.q.bad,{sort:'row',dir:1}),'c6');
if(S.q.dup.length)h+=card('زيارات مكررة في اليوم نفسه',ic('layers'),tbl('dqd',[{k:'s',label:'الجهة',v:o=>nm(o.s),f:o=>lk('sites',o.s)},{k:'d',label:'التاريخ',type:'date',f:o=>fd(o.d)},{k:'n',label:'مرات',type:'int'}],S.q.dup,{sort:'d'}),'c6');
if(S.q.nom.length)h+=card('زيارات بلا أسماء أعضاء',ic('users'),tbl('dqo',[{k:'s',label:'الجهة',v:o=>nm(o.s),f:o=>lk('sites',o.s)},{k:'d',label:'التاريخ',type:'date',f:o=>fd(o.d)}],S.q.nom,{sort:'d'}),'c6');
if(S.q.reg.length)h+=card('جهات بمناطق متعارضة',ic('layers'),tbl('dqr',[{k:'s',label:'الجهة',v:o=>nm(o.s),f:o=>lk('sites',o.s)},{k:'rs',label:'المناطق في الزيارات',type:'list',v:o=>o.rs.length,t:o=>o.rs.map(nm),f:o=>esc(o.rs.map(nm).join('، '))},{k:'dr',label:'منطقة الدليل',v:o=>nm(o.dr),t:o=>o.dr?nm(o.dr):null,f:o=>o.dr?esc(nm(o.dr)):'—'}],S.q.reg,{sort:'rs'}));
if(!q.n)h+=card('لا توجد ملاحظات',ic('check'),'<p class="mut">لم يُعثر على أسماء متشابهة أو تواريخ غير صالحة أو تكرار في البيانات الحالية.</p>');
if(al.length)h+=card('التوحيدات المطبقة',ic('check'),`<div style="display:flex;flex-wrap:wrap;gap:6px">${al.map(([t,f,to])=>`<span class="chip">${t==='m'?ic('users'):ic('building')}${esc(nm(f))} ← ${esc(nm(to))}<button class="lnk" data-action="unmerge" data-t="${t}" data-k="${esc(f)}">تراجع</button></span>`).join('')}</div>`);
if(S.dis.size)h+=card('أزواج مُعلَّمة كغير مكررة',ic('x'),`<div style="display:flex;flex-wrap:wrap;gap:6px">${[...S.dis].map(x=>{const[t,p]=x.split(':');return`<span class="chip">${esc(p.split('|').map(nm).join(' / '))}<button class="lnk" data-action="undis" data-k="${esc(x)}">إعادة الفحص</button></span>`}).join('')}</div>`);
return h+card('الإعدادات والنقل',ic('db'),`<p class="mut" style="font-size:13px;margin:0 0 10px">التوحيدات والاستبعادات والأوزان وإعدادات الجدول محفوظة في هذا المتصفح. صدّرها كملف لنقلها إلى جهاز آخر. للاستبعاد الدائم مع البيانات أضف عمود «استبعاد» في دليل الجهات بقيمة نعم أو TRUE.</p><div class="ctl"><button class="btn" data-action="cfgx">${ic('download')}تصدير الإعدادات</button><label class="btn">${ic('upload')}استيراد الإعدادات<input type="file" class="vh" accept=".json,application/json" data-cfg="1"></label></div>`)};
const rsT=r=>`<div class="rs">${r.re.map(x=>`<span class="tg ${x[0]}" ${x[2]!=null?tipA('+'+x[2]+' نقطة'):''}>${esc(x[1])}</span>`).join('')||'<span class="mut">—</span>'}</div>`;
V.priority=()=>{const a=AN(),sl=SLB(a),tier=S.sel.ptier||'all',q=norm(S.sel.pq||'');if(!a.rows.length)return card('الخطة القادمة',ic('flag'),EMP);
const sel=a.rank.filter(r=>r.rank<=sl),rows=a.rank.filter(r=>(tier==='all'||r.tier.id===tier)&&(!q||norm(r.name).includes(q))),ms=S.opt.ong;
const ra=a.regs.map(r=>({label:nm(r),v:a.rows.filter(x=>x.region===r&&(x.tier.id==='crit'||x.tier.id==='high')).length,a:aR(r)})).filter(x=>x.v).sort((x,y)=>y.v-x.v);
const og=[['auto','تلقائي'],['yes','جارية'],['no','مكتملة']].map(([k,l])=>`<button class="${ms===k?'on':''}" data-action="ong" data-k="${k}">${l}</button>`).join('');
const tf=[['all','الكل',a.rows.length],...TIERS.map(t=>[t.id,t.label,a.tc[t.id]])].map(([k,l,n])=>`<button class="chip ${tier===k?'on':''}" data-action="tier" data-k="${k}">${l} <b>${n}</b></button>`).join('');
const mx=Math.max(1,...a.rows.flatMap(r=>r.byP)),last6=a.plans.map((P,i)=>i).slice(-6);
return ctxNotes()+`<div class="kpis">${TIERS.map(t=>kpiP(t.label,a.tc[t.id])).join('')}${kpiP('لم تُزر قط',a.never)}${kpiP('غابت عن آخر خطة',a.carry)}</div>`
+card('الخطة القادمة',ic('flag'),`<div class="ctl"><label>عدد خانات الخطة القادمة<input class="inp" id="o-slots" data-opt="slots" inputmode="numeric" value="${sl}"></label><label>حد الفجوة (يوم)<input class="inp" id="o-gapT" data-opt="gapT" inputmode="numeric" value="${a.gapT}"></label><label>آخر خطة<span class="seg" style="margin:0;display:inline-flex">${og}</span></label><span class="sp"></span><button class="btn" data-action="pcopy">${ic('upload')}نسخ المقترح</button><button class="btn p" data-action="pcsv">${ic('download')}تنزيل CSV</button></div><p class="mut" style="font-size:12.5px;margin:10px 0 0">أعلى ${sl} جهة: ${sel.filter(r=>r.tier.id==='crit').length} حرجة · ${sel.filter(r=>r.tier.id==='high').length} مرتفعة · ${new Set(sel.map(r=>r.region)).size} منطقة · التغطية المتوقعة بعد التنفيذ ${(c=>`<b class="${covC(c)}">${pct(c)}%</b>`)(projCov(a,sel))}${a.ongoing?' · الخطة الأخيرة تُعامل كجارية فلا تُحسب غياباً، والتغطية المتوقعة تشمل ما زير فيها':''}</p>`)
+wPanel()+card('أولويات الخطة القادمة',ic('flag'),`<div class="ctl" style="margin-bottom:10px">${tf}<input class="inp" id="pq" data-search="pq" placeholder="بحث" value="${esc(S.sel.pq||'')}" style="max-width:220px"></div>`+tbl('prio',prioCols(a,sl,last6,mx),rows,{sort:'rank',dir:1,ps:30,card:r=>prioCard(r,a,sl,last6,mx)}))
+card('الحرجة والمرتفعة حسب المنطقة',ic('layers'),bars(cm(ra,'المنطقة','جهات حرجة ومرتفعة','int')),'c6')+card('الجهات المقترحة حسب المنطقة',ic('pin'),bars(cm(topK(cnt(sel,r=>r.region)).map(([k,v])=>({label:nm(k),v,a:aR(k)})),'المنطقة','الجهات المقترحة','int')),'c6')+overdueCard(a)+schedCards(a)};
const SST=[['all','الكل'],['vis','مزارة'],['nv','لم تُزر قط'],['last','غابت عن آخر خطة'],['gap','فجوة كبيرة']];
const stPass=(r,st,T)=>st==='all'||(st==='vis'&&r.n>0)||(st==='nv'&&!r.n)||(st==='last'&&r.carry)||(st==='gap'&&r.gl.some(e=>big(e,T)));
// --- Insight sentences (adopted from the Masar lite rebuild) ---------------
// One "ملاحظات" card per member / site / region: short rule-based sentences,
// most serious first. Thresholds live in RULES; every value is escaped.
const IN_CLS={bad:'bad',warn:'mid',info:'mut',good:'ok'};
const insCard=(t,ins)=>ins&&ins.length?card(t,ic('check'),`<ul class="find il">${ins.map(([lv,s])=>`<li class="${IN_CLS[lv]||'mut'}">${esc(s)}</li>`).join('')}</ul>`):'';
const top1=m=>[...m].sort((a,b)=>b[1]-a[1])[0];
function memInsights(k){
const st=A('mst',()=>memStats(S.fNoM)),me=st.get(k);if(!me)return[];
const all=[...st.values()],avg=all.reduce((s,x)=>s+x.n,0)/all.length,vs=me.vs,n=vs.length,o=[];
const r=n/avg;
if(r>=RULES.loadHigh)o.push(['warn',`حمل مرتفع: ${n} زيارة مقابل متوسط ${n1(avg)} للعضو`]);
else if(r<=RULES.loadLow)o.push(['warn',`حمل منخفض: ${n} زيارة مقابل متوسط ${n1(avg)} للعضو`]);
else o.push(['good',`حمل متوازن: ${n} زيارة مقابل متوسط ${n1(avg)} للعضو`]);
const ts=top1(cnt(vs,v=>v.site));if(n>=5&&ts&&ts[1]/n>=RULES.focusShare)o.push(['warn',`${pct(ts[1]/n)}% من زياراته في «${nm(ts[0])}»`]);
const univ=uniMap().size,mine=new Set(vs.map(v=>v.site)),missed=univ-mine.size;
if(missed)o.push([missed>univ/2?'warn':'info',`زار ${mine.size} من ${univ} جهة؛ لم يزر ${missed}`]);
const myR=new Set(vs.map(v=>v.region)),noR=[...new Set(S.f.map(v=>v.region))].filter(x=>!myR.has(x));
if(noR.length)o.push(['info','لم يعمل في: '+noR.map(nm).join('، ')]);
const p=partners(vs,k);if(p.length&&p[0].v/n>=RULES.fixedPair)o.push(['warn',`يعمل مع «${p[0].label}» في ${pct(p[0].v/n)}% من زياراته`]);
const idle=Math.round((refDate()-me.last)/DAY);if(idle>RULES.idleDays)o.push(['warn',`لم يشارك منذ ${idle} يوماً`]);
if(S.f.some(v=>/مفاج/.test(nm(v.type)))){const sn=vs.filter(v=>/مفاج/.test(nm(v.type))).length;o.push(sn?['info',`شارك في ${sn} مرور مفاجئ`]:['info','لم يشارك في أي مرور مفاجئ'])}
const ms2=mStats(vs);if(S.cost.size&&ms2.km)o.push(['info',`انتقالات: نحو ${n0(ms2.km)} كم${ms2.al?` منها ${ms2.al} ببدل سفر`:''}`]);
return o}
function siteInsights(r,a){
const o=[];
if(!r.n)o.push(['bad','لم تُزر قط']);
else{
if(r.since!=null&&r.since>=a.gapT)o.push(['bad',`متأخرة: آخر زيارة قبل ${r.since} يوماً وحد الفجوة ${a.gapT} يوماً`]);
else o.push(['good',`آخر زيارة قبل ${r.since} يوماً — ضمن الحد (${a.gapT} يوماً)`]);
const vis=a.rows.filter(x=>x.n),avgV=vis.length?vis.reduce((s,x)=>s+x.n,0)/vis.length:0;
if(avgV&&r.n>=3&&r.n>=2*avgV)o.push(['warn',`تُزار أكثر من غيرها: ${r.n} زيارات مقابل متوسط ${n1(avgV)} للجهة`]);
const w=top1(cnt(r.vs,v=>v.m));if(r.n>=3&&w&&w[1]/r.n>=RULES.samePerson)o.push(['warn',`«${nm(w[0])}» حاضر في ${pct(w[1]/r.n)}% من زياراتها — تدوير ضعيف`]);
const members=new Set(S.f.flatMap(v=>v.m)),went=new Set(r.vs.flatMap(v=>v.m)),never=[...members].filter(x=>!went.has(x));
if(never.length)o.push(['info',`زارها ${went.size} من ${members.size} عضو ولم يزرها ${never.length}`]);
if(S.f.some(v=>/مفاج/.test(nm(v.type)))&&!r.vs.some(v=>/مفاج/.test(nm(v.type))))o.push(['info','لم يُجرَ عليها أي مرور مفاجئ'])}
if(S.dir.size&&!S.dir.has(r.k))o.push(['warn','غير مدرجة في دليل الجهات — راجع كتابة الاسم']);
const c=S.cost.get(r.loc);if(c&&c.km)o.push(['info',`تبعد ${c.km} كم${c.allow?' وتستحق بدل سفر':''}`]);
return o}
function regInsights(sel){
const a=AN(),sites=a.rows.filter(x=>x.region===sel.k),n=sites.length,o=[];
if(!n)return o;
const never=sites.filter(x=>!x.n),late=sites.filter(x=>x.n&&x.since!=null&&x.since>=a.gapT);
if(never.length)o.push(['bad',`${never.length} من ${n} جهة لم تُزر: `+never.slice(0,4).map(x=>nm(x.k)).join('، ')+(never.length>4?' و'+(never.length-4)+' أخرى':'')]);
else o.push(['good',`كل الجهات (${n}) زيرت مرة على الأقل`]);
if(late.length)o.push(['warn',`${late.length} جهة متأخرة عن الحد (${a.gapT} يوماً)`]);
const regN=sites.reduce((s,x)=>s+x.n,0),avgPer=a.rows.reduce((s,x)=>s+x.n,0)/Math.max(1,a.rows.length),per=regN/n;
if(per<=avgPer*RULES.loadLow)o.push(['warn',`نصيبها أقل من المتوسط: ${n1(per)} زيارة للجهة مقابل ${n1(avgPer)} عموماً`]);
else if(per>=avgPer*RULES.loadHigh)o.push(['info',`تحظى بتركيز أعلى من المتوسط: ${n1(per)} زيارة للجهة مقابل ${n1(avgPer)} عموماً`]);
else o.push(['good',`نصيبها متوازن: ${n1(per)} زيارة للجهة`]);
const top=[...sites].sort((x,y)=>y.n-x.n)[0];if(n>=3&&regN>=5&&top.n/regN>=RULES.siteDom)o.push(['warn',`«${nm(top.k)}» تستحوذ على ${pct(top.n/regN)}% من زيارات المنطقة`]);
const w=top1(cnt(sel.vs,v=>v.m));if(sel.vs.length>=4&&w&&w[1]/sel.vs.length>=RULES.samePerson)o.push(['warn',`«${nm(w[0])}» حاضر في ${pct(w[1]/sel.vs.length)}% من زيارات المنطقة`]);
return o}
// One-page site report: stats, timeline, priority reasons, per-plan history,
// members, gaps and team formations.
function siteDetail(r,a){const mn=`<div class="mini" style="margin-bottom:12px"><div><small>زيارات</small><b>${r.n}</b></div><div><small>المنطقة</small><b style="font-size:14px">${esc(nm(r.region))}</b></div><div><small>الموقع</small><b style="font-size:14px">${esc(nm(r.loc))}</b></div><div><small>منذ</small><b>${r.since==null?'—':sinceC(r.since)}</b></div><div><small>متوسط الفاصل</small><b>${r.g.list.length?n1(r.avgGap):'—'}</b></div><div><small>أطول فاصل</small><b>${r.maxGap}</b></div><div><small>خطط مغطاة</small><b>${r.pcov}/${a.plans.length}</b></div><div><small>الأولوية</small><b style="font-size:14px">${tierTag(r.tier)}</b></div></div>`;
let h=card(r.name,ic('building'),mn+(r.n?timeline(r.ds,S.f.map(v=>v.d)):'<p class="mut">لم تُزر ضمن المرشحات الحالية.</p>')+`<div style="margin-top:12px">${rsT(r)}</div>`)+insCard('ملاحظات',siteInsights(r,a));
h+=card('سجل الخطط',ic('layers'),`<div class="phl">${a.plans.map((P,i)=>{const n=r.byP[i],d=P.siteD.get(r.k);return`<div class="pr ${n?'':P.cur?'cur':'miss'}"><b>${esc(P.name)}</b><span>${n?d.map(fs).join('، '):P.cur?'لم تُزر بعد':'غابت'}</span><em>${n||'—'}</em></div>`}).join('')}</div>`,r.n?'c6':'');
if(!r.n)return h;
const tc=topK(cnt(r.vs,v=>[...v.m].sort().join('|'))).map(([t,n])=>({t,n}));
return h+card('الأعضاء',ic('users'),bars(topK(cnt(r.vs,v=>v.m)).map(([k,v])=>({label:nm(k),v,a:aM(k)}))),'c6')+card('الفواصل بين الزيارات',ic('calendar'),bars(r.g.list.map((g,i)=>({label:fd(r.ds[i+1]),v:g,vs:g+' يوم'}))),'c6')
+card('تشكيل الفرق',ic('users'),tbl('team-'+r.k,[{k:'t',label:'الفريق',type:'list',t:x=>x.t.split('|').map(nm),f:x=>x.t.split('|').map(y=>lk('members',y)).join('، ')},{k:'n',label:'مرات',type:'int'}],tc,{sort:'n'}),'c6')}
V.sites=()=>{const a=AN(),q=norm(S.sel.sq||''),st=S.sel.fst||'all',T=a.gapT,types=[...new Set(a.rows.flatMap(r=>[...r.byT.keys()]))].filter(x=>x!==''),sel=a.rm.get(S.sel.site);
const rows=a.rows.filter(r=>(!q||norm(r.name).includes(q))&&stPass(r,st,T)),mx=Math.max(1,...a.rows.flatMap(r=>r.byP));
const chips=SST.map(([k,l])=>`<button class="chip ${st===k?'on':''}" data-action="fst" data-k="${k}">${l} <b>${a.rows.filter(r=>stPass(r,k,T)).length}</b></button>`).join('');
const cols=sitesCols(a,mx,types);

let h=ctxNotes();
if(sel)h+='<div class="dtl">'+siteDetail(sel,a)+'</div>';
h+=card('الجهات',ic('building'),`<div class="ctl" style="margin-bottom:10px">${chips}<input class="inp" id="sq" data-search="sq" placeholder="بحث" value="${esc(S.sel.sq||'')}" style="max-width:240px"></div>`+tbl('sites',cols,rows,{sort:'n',ps:30,card:r=>siteCard(r,a,mx)}));
if(S.excl.size||S.dexcl.size)h+=card('جهات مستبعدة',ic('x'),`<div style="display:flex;flex-wrap:wrap;gap:6px">${[...S.excl].map(k=>`<span class="chip">${esc(nm(k))}<button class="lnk" data-action="unexcl" data-k="${esc(k)}">استعادة</button></span>`).join('')}${[...S.dexcl].map(k=>`<span class="chip">${esc(nm(k))}<span class="mut">من الدليل</span></span>`).join('')}</div>`);
return h};
function glance(){const a=AN();if(!a.plans.length)return'';return card('تغطية الخطط (%)',ic('layers'),covBars(a)+`<div style="margin-top:8px"><button class="btn" data-action="tab" data-k="plans">شجرة التغطية</button></div>`,'c6')
+card('أولويات الخطة القادمة',ic('flag'),`<ul class="find">${a.rank.slice(0,8).map(r=>`<li ${act('go',{t:'sites',k:r.k})}>${tierTag(r.tier)} ${esc(r.name)} <em class="mut" style="font-style:normal;font-size:12px">${esc(r.re.slice(0,2).map(x=>x[1]).join(' · '))}</em></li>`).join('')}</ul><div style="margin-top:8px"><button class="btn" data-action="tab" data-k="priority">القائمة الكاملة</button></div>`,'c6')}