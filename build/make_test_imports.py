#!/usr/bin/env python3
"""Craft the import-pipeline test files for the unified Masar app.

- plan_visits.xlsx  : visits sheet WITHOUT a member column (with title rows),
                      plus a second sheet holding the directory and the cost
                      table side-by-side (two tables in one sheet).
- mamoriyat.xlsx    : per-member rows (one row per member per visit) for the
                      same site+day+purpose, plus a different-purpose row on
                      the same day (must NOT leak into the plan team) and an
                      extra site (must NOT be added).
- cost1256.csv      : a cost table in Arabic encoded windows-1256 (no BOM) to
                      exercise the legacy-encoding fallback.

Expected after uploading both XLSX files (in either order):
- field a = the 8 plan visits (plan file wins: 8 rows + plan/region/type
  bonuses outrank the person table's 6 keys)
- مستشفي النصر 2025-09-03 team = أحمد + سعاد + محمود (union of the three
  same-purpose person rows)
- مستشفي النصر 2025-09-03 مفاجئ (زياد) NOT merged into the plan visit
- مركز صحي الشرق gets plan '1' inferred from the date window
- field b = directory (7 sites), field c = cost from the XLSX side table
"""
import os
import sys
from openpyxl import Workbook

OUT = sys.argv[1] if len(sys.argv) > 1 else '/home/z/my-project/analysis/test-imports'
os.makedirs(OUT, exist_ok=True)

# ------------------------------------------------------------------ file 1
wb = Workbook()
ws = wb.active
ws.title = 'الزيارات'
ws.append(['تقرير خطة المرور للربع الأول'])          # title row 1
ws.append(['إدارة المتابعة'])                          # title row 2
ws.append(['جهة المرور', 'المنطقة', 'الخطة', 'المرور', 'التاريخ'])
rows = [
    ['مستشفي النصر', 'الوسطى', '1', 'خطة المرور', '2025-09-03'],
    ['مدرسة الحرية', 'الشرقية', '1', 'خطة المرور', '2025-09-10'],
    ['مركز صحي الشرق', 'الشرقية', None, 'خطة المرور', '2025-09-17'],   # plan inferred
    ['مستشفي النصر', 'الوسطى', '1', 'خطة المرور', '2025-09-24'],
    ['مستودع الأدوية', 'الغربية', '1', 'خطة المرور', '2025-09-30'],
    ['مدرسة الأمل', 'الوسطى', '1', 'خطة المرور', '2025-10-08'],       # no member records
    ['مخبز النور', 'الشرقية', '1', 'خطة المرور', '2025-10-15'],       # no member records
    ['مركز صحي الغرب', 'الغربية', '1', 'خطة المرور', '2025-10-22'],    # no member records
]
for r in rows:
    ws.append(r)

# second sheet: directory (A-C) and cost (E-H) side-by-side
ws2 = wb.create_sheet('الجهات')
ws2.append(['الجهة', 'المنطقة', 'الموقع', None, 'الموقع', 'بدل سفر', 'السعر', 'المسافة'])
dir_rows = [
    ['مستشفي النصر', 'الوسطى', 'دمنهور', None, 'دمنهور', 'FALSE', '0', '0'],
    ['مدرسة الحرية', 'الشرقية', 'كفر الدوار', None, 'كفر الدوار', 'FALSE', '20', '30'],
    ['مركز صحي الشرق', 'الشرقية', 'كفر الدوار', None, 'رشيد', 'TRUE', '30', '55'],
    ['مستودع الأدوية', 'الغربية', 'رشيد', None, '', '', '', ''],
    ['مدرسة الأمل', 'الوسطى', 'دمنهور', None, '', '', '', ''],
    ['مخبز النور', 'الشرقية', 'كفر الدوار', None, '', '', '', ''],
    ['مركز صحي الغرب', 'الغربية', 'رشيد', None, '', '', '', ''],
]
for r in dir_rows:
    ws2.append(r)
wb.save(f'{OUT}/plan_visits.xlsx')

# ------------------------------------------------------------------ file 2
wb2 = Workbook()
ws3 = wb2.active
ws3.title = 'المأموريات'
ws3.append(['جهة المرور', 'التاريخ', 'المرور', 'القائم بالمرور'])
mem_rows = [
    ['مستشفي النصر', '2025-09-03', 'خطة المرور', 'أحمد'],
    ['مستشفي النصر', '2025-09-03', 'خطة المرور', 'سعاد'],
    ['مستشفي النصر', '2025-09-03', 'خطة المرور', 'محمود'],
    ['مدرسة الحرية', '2025-09-10', 'خطة المرور', 'سعاد'],
    ['مدرسة الحرية', '2025-09-10', 'خطة المرور', 'محمود'],
    ['مركز صحي الشرق', '2025-09-17', 'خطة المرور', 'سعاد'],
    ['مستشفي النصر', '2025-09-24', 'خطة المرور', 'أحمد'],
    ['مستودع الأدوية', '2025-09-30', 'خطة المرور', 'محمود'],
    ['مستشفي النصر', '2025-09-03', 'مرور مفاجئ', 'زياد'],     # different purpose, same day
    ['مدرسة الزهور', '2025-09-12', 'خطة المرور', 'أحمد'],      # site not in the plan
]
for r in mem_rows:
    ws3.append(r)
wb2.save(f'{OUT}/mamoriyat.xlsx')

# ------------------------------------------------------------------ file 3
csv_txt = 'الموقع\tبدل سفر\tالسعر\tالمسافة\nدمنهور\tFALSE\t0\t0\nابو المطامير\tFALSE\t22\t38.2\nالرحمانية\tTRUE\t12\t18\n'
with open(f'{OUT}/cost1256.csv', 'wb') as f:
    f.write(csv_txt.encode('cp1256'))

print('test files written to', OUT)
for n in sorted(os.listdir(OUT)):
    print(' -', n, os.path.getsize(f'{OUT}/{n}'), 'bytes')
