"""Lê um .xlsx com openpyxl e imprime JSON: {"sheets": [nomes], "data": {aba: [[valores]]}, "merged": {aba: n}}."""
import json
import sys
import warnings

import openpyxl

with warnings.catch_warnings(record=True) as w:
    warnings.simplefilter("always")
    wb = openpyxl.load_workbook(sys.argv[1])
out = {
    "sheets": wb.sheetnames,
    "data": {ws.title: [list(r) for r in ws.iter_rows(values_only=True)] for ws in wb.worksheets},
    "merged": {ws.title: len(ws.merged_cells.ranges) for ws in wb.worksheets},
    "warnings": [str(x.message) for x in w],
}
print(json.dumps(out, ensure_ascii=False, default=str))
