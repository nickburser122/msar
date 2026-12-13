#!/usr/bin/env python3
"""Build the unified Masar app from the original v3.2 single file.

Pipeline (every step hard-asserted):
1. Split the original JS at section markers and prove the split is lossless
   (reassembled text == original, byte for byte).
2. Apply the security patches (XSS in dateField/readHash, CSV formula guards,
   CSS hardening) as exact-match replacements, each asserted to occur once.
3. Insert the RULES threshold object, the lite-app insight cards, the
   masar.v4 storage migration, and function-level comments at unique anchors.
4. Split the patched JS by the same markers, write modules with banners,
   index.html and css/style.css, then node --check every module.

Input : the pristine v3.2 single-file app (default below, or argv[1])
Output: the app folder (default below, or argv[2])
"""
import subprocess, sys, os, re

SRC = sys.argv[1] if len(sys.argv) > 1 else '/home/z/my-project/analysis/msar-b/msar-main/index.html'
OUT = sys.argv[2] if len(sys.argv) > 2 else '/home/z/my-project/download/masar'

with open(SRC, encoding='utf-8') as f:
    lines = f.read().split('\n')

head_lines = lines[0:7]                      # 1-7   head through fonts
css_lines = lines[8:223]                     # 9-223 style content
body_lines = lines[224:243]                  # 225-243 body markup
js_lines = lines[244:1246]                   # 245-1246 script content
assert lines[7].startswith('<style>'), 'style boundary moved'
assert lines[223].strip() == '</style></head>', 'head close moved'
assert lines[224] == '<body>', 'body boundary moved'
assert lines[242].strip() == '<div id="print-root"></div>', 'print-root moved'
assert lines[243].strip() == '<script>', 'script boundary moved'

# ------------------------------------------------------------------ markers
# Each module starts at the (unique) line that begins with its marker.
MODULES = [
 ('01-core.js', 'const LOGO=', 'Icons, SVG logo, built-in sample tables, default priority weights (W0/WL),\n   the RULES threshold object, the global state S, and shared helpers:\n   esc/norm/key/aliases, date formatting, Arabic plurals.'),
 ('02-parsers.js', 'function csvRows(txt,qOn=true){', 'Reading pasted or uploaded tables: CSV/TSV parsing with delimiter sniffing\n   and quote handling, header-row detection, column lookup, and the date\n   parser (ISO, d/m/y, "4 Sep 2024", Arabic months, Excel serials, loose).'),
 ('03-build.js', 'function build(){', 'The data model: build() parses the three fields into S.visits / S.dir /\n   S.cost and flags data-quality issues; match()/applyFilters() define the\n   scope (S.f, S.fNoM, S.prev); stats/gaps/monthly/pairs feed every view.'),
 ('04-charts.js', 'const tipA=', 'HTML building blocks (actions, tooltips, cards) and the hand-rolled SVG\n   charts: sparkline, bars, vertical bars, smooth line, GitHub-style calendar\n   heatmap, donut, matrices, grouped bars, timeline. No chart library.'),
 ('05-tables.js', 'S.T={};', 'The shared table model: every on-screen table registers in S.T (columns +\n   rows), with sorting, pagination and copy hooks. Weekday counts, the\n   top-level findings() list, and the KPI row.'),
 ('06-members.js', 'V.overview=', 'Overview / members / regions / locations views, the member detail and\n   member comparison panels, and the per-member stats (miniK).'),
 ('07-analysis.js', 'const med=a=>', 'The analysis core. uniMap() builds the site universe (directory + visited,\n   minus exclusions); AN() computes plans, per-site rows, trail/streak, gap\n   events, the weighted priority score with reason tags, tiers and ranking.\n   Memoized: recomputed only when data or filters change.'),
 ('08-plans.js', 'const prog=', 'Plans and coverage views: plan cards, coverage trees per region, the\n   coverage matrix, plan transitions, gap tables, and the site/priority/\n   gap/schedule cards.'),
 ('09-quality.js', 'const lev=', 'Data quality: Arabic-normalized Levenshtein similarity, near-duplicate\n   pairs, merge with cycle protection and undo, "not a duplicate" dismissals,\n   settings export/import (validated), scope notes, priority weights panel.'),
 ('10-schedule.js', 'const SH=', 'The proposed next-plan schedule: working days learned from history,\n   sites/day and team size from medians, priority order grouped by location,\n   load-balanced member rotation favoring familiarity, cost estimate.'),
 ('11-views.js', 'V.quality=', 'Quality / next-plan / sites views, site detail, and the glance cards.\n   Also the rule-based insight cards (member / site / region) adopted from\n   the Masar lite rebuild.'),
 ('12-copy-models.js', 'function copyTxt(', 'The copy system, part 1: clipboard writing with HTML+plain payloads, the\n   copy state (S.cp), the shared table models (cpModel/cpRaw), block models\n   for KPI rows, lists and charts, and modelOf() used by exports.'),
 ('13-copy-serial.js', 'const cpNums=', 'The copy system, part 2: serialisers (TSV with formula guard, readable\n   text with direction marks, Markdown, RTL HTML tables, guarded CSV),\n   copy menus/shortcuts, and the chart wrappers that register data models.'),
 ('14-columns.js', 'const logCols=', 'Column builders shared by tabs, report and exports (plans/prio/sites/\n   gaps/locations/pairs...), the report section models secModel(), and the\n   25-section list SECS.'),
 ('15-report.js', 'function fsum()', 'Report modal (sections, presets, options), print/PDF (A4 landscape,\n   running headers, page numbers, per-section pages), CSV and XLSX export\n   with real date/number cells, save()/writeHash().'),
 ('16-shell.js', 'function save(){', 'The shell: URL hash filter state (validated: only ISO dates are accepted\n   from the hash), the filters bar and slicers, the dock tab bar, the\n   render/refresh cycle, the custom dropdown and switch components.'),
 ('17-import.js', 'const ROLE=', 'The import pool: every XLSX sheet and side-by-side table is detected\n   (merged cells filled, hidden sheets deprioritised, windows-1256 fallback\n   for legacy CSV), classified (visits / per-member rows / directory / cost),\n   then resolved per field with per-purpose team merging and plan inference.'),
 ('18-dialogs.js', 'let dzCur=null;', 'Drag-and-drop targeting, the data drawer and report modal (focus traps),\n   setF/preset, themes, and the segmented date field (no native controls).'),
 ('19-events.js', 'let tmr;', 'All delegated events: the main data-action click switch, input/change\n   handlers with debounced re-render and focus restoration, and keyboard\n   support (menus, tabs, date segments, Escape).'),
 ('20-init.js', '(function init(){', 'Bootstrap: restore saved data from masar.v1 (or migrate the lite rebuild\'s\n   masar.v4 on first run), apply theme and hash, build and render.'),
]

def split_by_markers(js):
    """Return {filename: [lines]} splitting js at MODULES markers."""
    starts = []
    for name, marker, _ in MODULES:
        hits = [i for i, l in enumerate(js) if l.startswith(marker)]
        assert len(hits) == 1, f'marker not unique for {name}: {len(hits)} hits ({marker!r})'
        starts.append(hits[0])
    assert starts == sorted(starts), 'markers out of order'
    out = {}
    for idx, (name, marker, _) in enumerate(MODULES):
        a, b = starts[idx], starts[idx + 1] if idx + 1 < len(MODULES) else len(js)
        out[name] = js[a:b]
    return out

# --- Step 1: prove the mechanical split of the ORIGINAL is lossless -------
orig = js_lines
parts = split_by_markers(orig)
reassembled = [l for name, _, _ in MODULES for l in parts[name]]
assert reassembled == orig, 'DRY-RUN SPLIT IS LOSSY — aborting'
print(f'[ok] dry-run split lossless: {len(MODULES)} modules, {len(orig)} lines reassembled')

# ------------------------------------------------------------------ patches
# Each entry: (id, old, new). Asserted to occur exactly once in the text.
PATCHES = [
 # S1: readHash — validate hash dates as ISO, cap array lengths
 ('S1 readHash date validation',
  r"Object.keys(B).forEach(k=>{const v=o[k];if(v==null)return;f[k]=Array.isArray(B[k])?(Array.isArray(v)?v.map(String):[]):String(v)});",
  r"Object.keys(B).forEach(k=>{const v=o[k];if(v==null)return;f[k]=Array.isArray(B[k])?(Array.isArray(v)?v.map(String).slice(0,500):[]):(k==='from'||k==='to')?(ISO_RE.test(String(v))?String(v):''):String(v)});"),
 # S2: dateField — escape everything that reaches an attribute
 ('S2a dateField escape values',
  'spellcheck="false" placeholder="${ph}" aria-label="${ph}" value="${val}">',
  'spellcheck="false" placeholder="${esc(ph)}" aria-label="${esc(ph)}" value="${esc(val)}">'),
 ('S2b dateField escape data-v',
  'data-v="${v||\'\'}"',
  "data-v=\"${esc(v||'')}\""),
 ('S2c dateField escape label',
  '<span class="dl">${l}</span>',
  '<span class="dl">${esc(l)}</span>'),
 ('S2d dateField escape aria-label',
  'aria-label="${l} تاريخ"',
  'aria-label="${esc(l)} تاريخ"'),
 # S3: cpCSV — shared guarded cell writer
 ('S3 cpCSV formula guard',
  r'''PLACEHOLDER_REPLACED_BELOW''',
  None),  # old/new are built from the source line in the loop below
 # S4: doCSV — use the guarded writer too
 ('S4 doCSV formula guard', None, None),
 # S5/S6: CSS injection hardening in @page content strings
 ('S5 setPfoot CSS hardening',
  r'''s.textContent='@media print{@page{@bottom-right{content:"'+t.replace(/[\\"\r\n]/g,' ')+'";font-size:9px;color:#7D7180}}' '''.rstrip(),
  r'''s.textContent='@media print{@page{@bottom-right{content:"'+t.replace(/[\\"\r\n{};<>]/g,' ')+'";font-size:9px;color:#7D7180}}' '''.rstrip()),
 ('S6 pfx CSS hardening',
  r'''pfx=t=>String(t).replace(/[\\"\r\n]/g,' ')''',
  r'''pfx=t=>String(t).replace(/[\\"\r\n{};<>]/g,' ')'''),
 # BUGFIX (v3.2, documented intent): person-kind rows merged by site+date only,
 # so a different-purpose visit on the same day (e.g. a surprise inspection)
 # leaked into the plan visit's team. Merge per site+date+purpose instead.
 ('FIX person-merge per purpose',
  "if(t.kind==='person'){const g=gm.get(o.k);if(g){o.mem.forEach(x=>{if(!g.mem.includes(x))g.mem.push(x)});return}gm.set(o.k,o)}",
  "if(t.kind==='person'){const gk=o.k+'|'+norm(o.type);const g=gm.get(gk);if(g){o.mem.forEach(x=>{if(!g.mem.includes(x))g.mem.push(x)});return}gm.set(gk,o)}"),
 # W: wire the lite-style insight cards into the three detail views
 ('W1 memberDetail insight card',
  "function memberDetail({k,vs}){return card(nm(k),ic('users'),miniK(mStats(vs)))+card('حسب الجهة'",
  "function memberDetail({k,vs}){return card(nm(k),ic('users'),miniK(mStats(vs)))+insCard('ملاحظات',memInsights(k))+card('حسب الجهة'"),
 ('W2 siteDetail insight card',
  "+`<div style=\"margin-top:12px\">${rsT(r)}</div>`);",
  "+`<div style=\"margin-top:12px\">${rsT(r)}</div>`)+insCard('ملاحظات',siteInsights(r,a));"),
 ('W3 regions detail insight card',
  "h+='<div class=\"dtl\">'+card(sel.name,ic('layers'),miniK(mStats(sel.vs)))+card('جهات '+sel.name",
  "h+='<div class=\"dtl\">'+card(sel.name,ic('layers'),miniK(mStats(sel.vs)))+insCard('ملاحظات',regInsights(sel))+card('جهات '+sel.name"),
 # P2: adopt the lite rebuild's masar.v4 storage on first run
 ('P2 masar.v4 migration',
  "if(st&&st.raw){S.raw={a:'',b:'',c:'',...st.raw};applyCfg(st)}else S.raw={a:SA,b:SB,c:SC};",
  "if(st&&st.raw){S.raw={a:'',b:'',c:'',...st.raw};applyCfg(st)}else{let L4=null;try{L4=JSON.parse(localStorage.getItem('masar.v4'))}catch(e){}S.raw=L4&&typeof L4.a==='string'&&L4.a.trim()?{a:L4.a,b:L4.b||'',c:L4.c||''}:{a:SA,b:SB,c:SC}};"),
 # R: centralize fixed thresholds into RULES (behavior identical)
 ('R1 headerScanRows', 'for(let i=0;i<Math.min(R.length,15);i++)', 'for(let i=0;i<Math.min(R.length,RULES.headerScanRows);i++)'),
 ('R2 sheetHeaderScanRows', 'for(let i=0;i<Math.min(aoa.length,25);i++)', 'for(let i=0;i<Math.min(aoa.length,RULES.sheetHeaderScanRows);i++)'),
 ('R3 ongoingDays', '(ref-L.first)/DAY<75', '(ref-L.first)/DAY<RULES.ongoingDays'),
 ('R4 sn0Days', 'r.since>=90?w.sn0', 'r.since>=RULES.sn0Days?w.sn0'),
 ('R5 simDup', 'if(s<.8||S.dis.has(pkey(t,a,b)))continue', 'if(s<RULES.simDup||S.dis.has(pkey(t,a,b)))continue'),
 ('R6 simDirMin', 'best:s>=.55?best:\'\'' , 'best:s>=RULES.simDirMin?best:\'\''),
 ('R7 simContain', 'Math.min(a.length,b.length)>=4&&(a.includes(b)||b.includes(a))?.7:0', 'Math.min(a.length,b.length)>=RULES.simContainMin&&(a.includes(b)||b.includes(a))?RULES.simContainScore:0'),
 ('R8 weekdayFloor', 'x[1]>=wm*.25', 'x[1]>=wm*RULES.weekdayFloor'),
 ('R9 familiarityDays', 'a.ref-180*DAY', 'a.ref-RULES.familiarityDays*DAY'),
 ('R10 schedMaxIter', 'g++<3000', 'g++<RULES.schedMaxIter'),
 ('R11 dateParseRatio', 'if(dn>0&&dv/dn>=.5&&ok>=3)', 'if(dn>0&&dv/dn>=RULES.dateParseRatio&&ok>=3)'),
 ('R12 person heuristics', 'mm/mf<.1&&ok/Math.max(1,keys.size)>=1.4', 'mm/mf<RULES.personMultiRatio&&ok/Math.max(1,keys.size)>=RULES.personRowsPerKey'),
 ('R13 mergeCellCap', '(m.e.r-m.s.r+1)*(m.e.c-m.s.c+1)>4000', '(m.e.r-m.s.r+1)*(m.e.c-m.s.c+1)>RULES.mergeCellCap'),
 ('R14 sibling heuristics', '.filter(x=>x.ov>=.5&&x.ek.size>=3)', '.filter(x=>x.ov>=RULES.siblingOverlap&&x.ek.size>=RULES.siblingMinKeys)'),
 ('R15 planInferDays', 'bd<=15*DAY', 'bd<=RULES.planInferDays*DAY'),
 ('R16 lowVisitShare', 'r.n<=m*.5', 'r.n<=m*RULES.lowVisitShare'),
 ('R17 maxFindings', 'return o.slice(0,10)}', 'return o.slice(0,RULES.maxFindings)}'),
 ('R18 maxPresets', 'Array.isArray(p.on)).slice(0,30)', 'Array.isArray(p.on)).slice(0,RULES.maxPresets)'),
]

# S3/S4 exact texts (regex-quoted CSV literals are transcription traps: build
# them from the source lines instead of typing them).
def find_line(start):
    hits = [i for i, l in enumerate(orig) if l.startswith(start)]
    assert len(hits) == 1, f'patch source line not unique: {start!r}'
    return hits[0]

src_cp = orig[find_line('function cpCSV(ms,o){')]
src_do = orig[find_line('function doCSV(){')]
for i, (pid, old, new) in enumerate(PATCHES):
    if pid == 'S3 cpCSV formula guard':
        old = src_cp
        # Build the guarded writer programmatically from the source line:
        q_def = src_cp[src_cp.index('const q=c=>'):src_cp.index(',L=[];') + len(',L=[];')]
        new_csv_q = ("const csvQ=(c,num)=>{c=String(c??'');return(!num&&/^[=+\\-@]/.test(c)?\"'\":'')"
                    "+(/[\",\\n\\r]/.test(c)?'\"'+c.replace(/\"/g,'\"\"')+'\"':c)};"
                    "// CSV cell: quote, and prefix ' to cells that could act as a formula (=+-@) unless numeric")
        new = src_cp.replace('function cpCSV(ms,o){' + q_def, new_csv_q + '\nfunction cpCSV(ms,o){const L=[];')
        new = new.replace("L.push(q(m.title))", "L.push(csvQ(m.title))")
        new = new.replace("m.columns.map(c=>q(c.label))", "m.columns.map(c=>csvQ(c.label))")
        new = new.replace("r.map((v,j)=>q(cpStr(v,m.columns[j],o,'csv')))",
                          "r.map((v,j)=>csvQ(cpStr(v,m.columns[j],o,'csv'),typeof v==='number'||NUMT.has(m.columns[j].type)))")
        PATCHES[i] = (pid, old, new)
    if pid == 'S4 doCSV formula guard':
        old = src_do
        new = ("function doCSV(){const ids=activeSecs(),L=[];ids.forEach((id,i)=>{const d=secData(id,iso);"
               "if(ids.length>1){if(i)L.push('');L.push(csvQ(secName(id)))}"
               "L.push(d.head.map(h=>csvQ(h)).join(','));"
               "d.rows.forEach(r=>L.push(r.map((v,j)=>csvQ(v,typeof v==='number'||"
               "NUMT.has(d.model.columns[j]&&d.model.columns[j].type))).join(',')))});"
               "dl(new Blob(['\\uFEFF'+L.join('\\r\\n')],{type:'text/csv;charset=utf-8'}),fname('csv'))}")
        PATCHES[i] = (pid, old, new)

patched = list(orig)
for pid, old, new in PATCHES:
    n = sum(1 for l in patched if old in l)
    assert n == 1, f'patch {pid}: expected 1 occurrence, found {n}'
    patched = [l.replace(old, new) for l in patched]
# replacements may embed newlines inside a list element — renormalize to lines
patched = '\n'.join(patched).split('\n')
print(f'[ok] {len(PATCHES)} patches applied (asserted exactly-once each)')

# ------------------------------------------------------------------ inserts
# (anchor line-prefix, text lines to insert BEFORE the anchor)
RULES_BLOCK = r"""// Analysis thresholds in one place (lesson from the Masar lite rebuild).
// The user-editable priority weights live in W0 above; RULES holds the fixed
// heuristics used by scoring, similarity, import classification and schedule.
const RULES={
loadHigh:1.3,loadLow:.7,        // member workload vs team average (insight cards)
focusShare:.3,                  // one site >= 30% of a member's visits
fixedPair:.6,                   // same partner in >= 60% of a member's visits
samePerson:.75,                 // same member in >= 75% of a site's visits
idleDays:30,                    // member idle for this many days
siteDom:.5,                     // one site absorbs >= 50% of a region's visits
lowVisitShare:.5,               // site visits <= 50% of its region median (weight lw)
maxFindings:10,                 // findings() output cap
ongoingDays:75,                 // a plan started within N days of "today" is ongoing
sn0Days:90,                     // "+sn0" reason: since >= 90 days even under gapT
simDup:.8,                      // near-duplicate name similarity threshold
simDirMin:.55,                  // closest directory match threshold
simContainScore:.7,             // containment score for the closest match
simContainMin:4,                // min chars for the containment heuristic
weekdayFloor:.25,               // weekday counts >= 25% of max are working days
familiarityDays:180,            // rotation favors members who visited recently
schedMaxIter:3000,              // schedule generator iteration cap
headerScanRows:15,              // header detection scans the first N rows (text)
sheetHeaderScanRows:25,         // header detection scans the first N rows (XLSX)
mergeCellCap:4000,              // XLSX merged regions larger than this are skipped
dateParseRatio:.5,              // >= 50% parseable dates => visit table candidate
personMultiRatio:.1,            // multi-name ratio under this => per-member rows
personRowsPerKey:1.4,           // rows per site+date key => per-member table
siblingOverlap:.5,              // sibling table shares >= 50% of site+date keys
siblingMinKeys:3,               // ... and has at least 3 keys
planInferDays:15,               // infer a row's plan from a window within N days
maxPresets:30                   // saved report presets cap
};""".split('\n')

INSIGHTS_BLOCK = r"""// --- Insight sentences (adopted from the Masar lite rebuild) ---------------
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
return o}""".split('\n')

ISO_RE_BLOCK = [
 "// Only ISO dates are accepted from the URL hash (they used to reach",
 "// dateField() as arbitrary strings — see the security notes in README).",
 r"const ISO_RE=/^\d{4}-\d{2}-\d{2}$/;",
]

COMMENTS = [
 ('const S={raw:', ['// Global state: raw table text, the parsed model (visits/dir/cost),',
                    '// filters, options, memoization cache, import pool, and UI selections.']),
 ('function csvRows(txt,qOn=true){', ['// Parse pasted CSV/TSV: delimiter sniffing over the first 20 lines, full',
                                       '// quote handling, and a no-quotes retry if quoting turns out broken.']),
 ('function parseTable(txt){', ['// Find the header row: the first row with the most recognized header roles',
                                 '// (within RULES.headerScanRows rows), then return normalized head + rows.']),
 ('function parseDate(v){', ['// Dates as UTC milliseconds. Accepts ISO, d/m/y (with month/day swap),',
                              '// "Wed 4 Sep 2024", Arabic month names, Excel serials, then parseLoose.']),
 ('function build(){', ['// Parse the three pasted fields into the visit rows (site/region/loc/plan/',
                        '// type/date/team), the directory and the cost table; flag bad dates,',
                        '// same-day duplicates, conflicting regions and member-less visits.']),
 ('function applyFilters(){', ['// Scope: every number on screen and in reports respects these filters.',
                                '// S.prev holds the previous period of the same length for KPI deltas.']),
 ('function findings(){', ['// Up to RULES.maxFindings findings across the whole data set, each',
                            '// carrying a clickable filter payload.']),
 ('function uniMap(){', ['// The site universe: directory entries plus visited sites, minus exclusions',
                          '// and out-of-scope filters. Uncovered sites still count against coverage.']),
 ('function AN(){return A(\'an\',()=>{', ['// The analysis core: plans (with ongoing detection), per-site rows',
                                          '// (visits per plan, trail/streak, gap events), the weighted priority',
                                          '// score with reason tags, tiers and ranking. Memoized under "an".']),
 ('const lev=(a,b)=>', ['// Levenshtein edit distance (two-row DP) over Arabic-normalized names.']),
 ('function dqData(){', ['// Data quality: near-duplicate site/member pairs (similarity >= RULES.simDup),',
                          '// and visit sites missing from the directory with their closest match.']),
 ('function sched(a){', ['// Proposed schedule: working days learned from history, sites/day and team',
                          '// size from medians, priority order grouped by location, and a rotation that',
                          '// balances assigned days then favors familiarity with the exact sites.']),
 ('function sheetTables(file,sheet,aoa,hidden,off,X){', ['// Detect every side-by-side table inside one sheet: find the best header',
                                                          '// row, split it into contiguous text blocks, keep blocks with >= 2 roles.']),
 ('function tabInfo(t){', ['// Classify one table (visits / per-member rows / directory / cost) and score',
                            '// it as a candidate for each import field.']),
 ('async function impAnalyze(files){', ['// Read every uploaded file: every XLSX sheet (merged cells filled, hidden',
                                        '// sheets deprioritised) or CSV/TSV (UTF-8 with windows-1256 fallback).']),
 ('function impPlan(){', ['// Resolve the import pool: pick each field\'s table, fill member names per',
                           '// visit purpose from sibling tables, fill region/location gaps, infer plans',
                           '// from date windows, then re-serialize the three fields as TSV.']),
 ('function doPDF(){', ['// Print/PDF: A4 landscape, 12mm margins, running section titles and page',
                         '// numbers; each section starts on its own page when the option is on.']),
 ('const dateField=', ['// Segmented date field (d/m/y) with keyboard stepping, paste parsing and',
                        '// validation. All interpolated values are escaped. No native controls.']),
 ('function heatCalendar0(ds,range){', ['// GitHub-style calendar heatmap; month labels thin out automatically.']),
 ('function modelOf(id,po){', ['// The model behind an on-screen table with current sort/filters applied —',
                                '// the same model drives copy, CSV, XLSX and the report.']),
 ('function cpTSV(ms,o){', ['// Clipboard serialisers. One shared table model (columns with types, raw',
                             '// rows) backs the screen, every copy format and every export.']),
 ('function memberDetail({k,vs}){', ['// One-page member report: stats, insight sentences, sites, regions,',
                                      '// locations, partners, trend, calendar and the visit log.']),
 ('function siteDetail(r,a){', ['// One-page site report: stats, timeline, priority reasons, per-plan history,',
                                 '// members, gaps and team formations.']),
 ('function save(){', ['// Persist raw tables + settings under the same "masar.v1" key the original',
                        '// app used, so existing users\' data loads unchanged.']),
 ("document.addEventListener('click',e=>{const t=e.target.closest('[data-action]');if(!pop.contains(e.target)", ['// The main delegated click handler: one switch for every data-action.']),
]

INSERTS = [  # (anchor prefix, lines to insert before it)
 ('const W0={nv:60', RULES_BLOCK),
 ('function siteDetail(r,a){', INSIGHTS_BLOCK),
 ('function readHash(){try{', ISO_RE_BLOCK),
] + [(a, c) for a, c in COMMENTS]

def apply_inserts(text):
    for anchor, ins_lines in INSERTS:
        hits = [i for i, l in enumerate(text) if l.startswith(anchor)]
        assert len(hits) == 1, f'insert anchor not unique: {anchor!r} ({len(hits)} hits)'
        text[hits[0]:hits[0]] = ins_lines
    return text

patched = apply_inserts(patched)
print(f'[ok] {len(INSERTS)} insertions applied (RULES, insight cards, ISO_RE, comments)')

# --- Step 4: split the patched text and write the app ----------------------
os.makedirs(f'{OUT}/js', exist_ok=True)
os.makedirs(f'{OUT}/css', exist_ok=True)

parts = split_by_markers(patched)
written = []
for name, marker, desc in MODULES:
    banner = ('/* ' + '=' * 66 + '\n'
              + f' * Masar (unified) — {name.split("-", 1)[1].replace(".js", "")} · '
              + desc.split('\n')[0].strip() + '\n'
              + ''.join(' * ' + l.strip() + '\n' for l in desc.split('\n')[1:])
              + ' * ' + '=' * 66 + ' */\n')
    # write the module body exactly as the slice (join/split round-trip is the
    # identity), so the reassembly proof below stays byte-exact
    code = '\n'.join(parts[name])
    with open(f'{OUT}/js/{name}', 'w', encoding='utf-8') as f:
        f.write(banner + code)
    written.append(name)

# verify: module bodies (without banners) reassemble to the patched text
reassembled = []
for name in written:
    with open(f'{OUT}/js/{name}', encoding='utf-8') as f:
        body = f.read().split('\n')
    # strip the banner: everything up to and including the first line ending in */
    end = next(i for i, l in enumerate(body[:12]) if l.rstrip().endswith('*/'))
    reassembled += body[end + 1:]
# normalize trailing blanks
while reassembled and reassembled[-1] == '':
    reassembled.pop()
expect = list(patched)
while expect and expect[-1] == '':
    expect.pop()
if reassembled != expect:
    for i, (a, b) in enumerate(zip(reassembled, expect)):
        if a != b:
            print(f'MISMATCH at {i}:\n  written: {a[:160]!r}\n  expect : {b[:160]!r}')
            break
    else:
        print(f'length differs: reassembled={len(reassembled)} expect={len(expect)}')
        if len(reassembled) > len(expect):
            print('extra in reassembled:', reassembled[len(expect)][:160])
        else:
            print('missing tail of expect:', expect[len(reassembled):len(reassembled)+3])
    raise SystemExit('module bodies do not reassemble to the patched source')
print(f'[ok] {len(written)} modules written; reassembly matches patched source')

# index.html
html = ('\n'.join(head_lines) + '\n'
         + '<link rel="stylesheet" href="css/style.css">\n'
         + '</head>\n'
         + '\n'.join(body_lines) + '\n'
         + '\n'.join(f'<script src="js/{n}"></script>' for n in written) + '\n'
         + '</body></html>\n')
with open(f'{OUT}/index.html', 'w', encoding='utf-8') as f:
    f.write(html)

# css
css = '\n'.join(css_lines).rstrip('\n') + '\n\n'
css += '/* unified: non-clickable finding lists inside the "ملاحظات" insight cards */\n'
css += '.find.il li{cursor:default}.find.il li:hover{color:inherit}\n'
with open(f'{OUT}/css/style.css', 'w', encoding='utf-8') as f:
    f.write(css)
print('[ok] index.html + css/style.css written')

# node --check every module
for name in written:
    r = subprocess.run(['node', '--check', f'{OUT}/js/{name}'], capture_output=True, text=True)
    assert r.returncode == 0, f'syntax error in {name}:\n{r.stderr}'
print(f'[ok] node --check passed for all {len(written)} modules')
print('BUILD COMPLETE ->', OUT)
