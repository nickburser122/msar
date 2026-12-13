/* ==================================================================
 * Masar (unified) — parsers · Reading pasted or uploaded tables: CSV/TSV parsing with delimiter sniffing
 * and quote handling, header-row detection, column lookup, and the date
 * parser (ISO, d/m/y, "4 Sep 2024", Arabic months, Excel serials, loose).
 * ================================================================== */
function csvRows(txt,qOn=true){txt=String(txt||'').replace(/^﻿/,'').replace(/\r\n?/g,'\n');
const head=txt.split('\n').slice(0,20).join('\n');let d=',';if(head.includes('\t'))d='\t';else{const sc=(head.match(/;/g)||[]).length,cc=(head.match(/,/g)||[]).length;if(sc>cc)d=';'}
const rows=[];let row=[],f='',q=false,fresh=true;
for(let i=0;i<txt.length;i++){const c=txt[i];
if(q){if(c==='"'){if(txt[i+1]==='"'){f+='"';i++}else q=false}else f+=c;continue}
if(c==='"'&&qOn&&fresh){q=true;fresh=false;continue}
if(c===d){row.push(f);f='';fresh=true;continue}
if(c==='\n'){row.push(f);rows.push(row);row=[];f='';fresh=true;continue}
f+=c;fresh=false}
if(q&&qOn)return csvRows(txt,false);
row.push(f);rows.push(row);
return rows.filter(r=>r.some(x=>String(x).trim()!==''))}
// Find the header row: the first row with the most recognized header roles
// (within RULES.headerScanRows rows), then return normalized head + rows.
function parseTable(txt){const R=csvRows(txt);if(!R.length)return null;let hi=0,bs=1;for(let i=0;i<Math.min(R.length,RULES.headerScanRows);i++){const s=hRoles(R[i].map(norm)).size;if(s>bs){bs=s;hi=i}}return{h:R[hi].map(norm),rows:R.slice(hi+1),hi}}
const colx=(h,n)=>h.indexOf(norm(n));
const col=(h,...n)=>{n=n.map(norm);for(const x of n){const i=h.indexOf(x);if(i>=0)return i}for(const x of n){const i=h.findIndex(y=>y.includes(x));if(i>=0)return i}return -1};
// Dates as UTC milliseconds. Accepts ISO, d/m/y (with month/day swap),
// "Wed 4 Sep 2024", Arabic month names, Excel serials, then parseLoose.
function parseDate(v){if(v==null)return null;if(v instanceof Date)return isNaN(v)?null:Date.UTC(v.getFullYear(),v.getMonth(),v.getDate());const s=latin(String(v)).trim();if(!s)return null;let m;
const mk=(y,mo,d)=>{if(y<1900||y>2100||mo<1||mo>12||d<1||d>31)return null;const t=Date.UTC(y,mo-1,d);return new Date(t).getUTCMonth()===mo-1?t:null};
if(/^\d+(\.\d+)?$/.test(s)){const n=+s;if(n>20000&&n<80000)return Date.UTC(1899,11,30)+Math.floor(n)*DAY;return s.length>=6?parseLoose(s):null}
if(m=s.match(/(?:^|\D)(\d{4})[-\/.](\d{1,2})[-\/.](\d{1,2})(?!\d)/))return mk(+m[1],+m[2],+m[3]);
if(m=s.match(/^(\d{1,2})[\/.-](\d{1,2})[\/.-](\d{2,4})(?!\d)/)){let a=+m[1],b=+m[2],y=+m[3];if(y<100)y+=2000;if(b>12&&a<=12)[a,b]=[b,a];return mk(y,b,a)}
if(m=s.match(/(\d{1,2})[\s-]+([A-Za-z]{3})[A-Za-z]*\.?[\s-]+(\d{4})/)){const k=MM[m[2].toLowerCase()];if(k!=null)return mk(+m[3],k+1,+m[1])}
const p=parseLoose(s);if(p!=null)return p;
if(/\d{4}/.test(s)&&/[A-Za-z]{3}/.test(s)){const t=Date.parse(s);if(!isNaN(t)){const d=new Date(t);return Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())}}return null}
// Parse the three pasted fields into the visit rows (site/region/loc/plan/
// type/date/team), the directory and the cost table; flag bad dates,
// same-day duplicates, conflicting regions and member-less visits.