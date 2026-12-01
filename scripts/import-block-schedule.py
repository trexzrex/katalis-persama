"""Normalize the supplied 2026/2027 Gasal workbook. Run from the app root."""

import json
import re
from datetime import date
from pathlib import Path

from openpyxl import load_workbook


ROOT = Path(__file__).resolve().parents[1]
SOURCE = 'JADWAL KBM GASAL 2627 SISTEM BLOK ALL.xlsx'
MONTHS = {
    'juli': 7, 'agsts': 8, 'agustus': 8, 'sept': 9, 'sptmbr': 9,
    'september': 9, 'okt': 10, 'oktober': 10, 'nov': 11, 'november': 11,
    'desember': 12,
}
GROUP_COUNTS = {'X': 14, 'XI': 12, 'XII': 14, 'XIII': 10}


def normalize(value):
    return re.sub(r'\s*/\s*', '/', ' '.join(str(value).split()))


def week_dates(value):
    first, month, last, last_month = re.fullmatch(
        r'(\d{2})(?: ([a-z]+))?\s*-\s*(\d{2}) ([a-z]+)', normalize(value).lower()
    ).groups()
    start = date(2026, MONTHS[month or last_month], int(first))
    end = date(2026, MONTHS[last_month], int(last))
    if start.weekday() != 0 or (end - start).days != 4:
        raise ValueError(f'Expected Monday–Friday in header: {value}')
    return start.isoformat(), end.isoformat()


def snapshot():
    workbook = load_workbook(ROOT / SOURCE, data_only=True)
    sheet = workbook['PETA BLOK SISTEM']
    merged = {
        (row, col): area.start_cell
        for area in sheet.merged_cells.ranges
        if area.min_row <= 60 and area.max_row >= 6
        for row in range(max(6, area.min_row), min(60, area.max_row) + 1)
        for col in range(area.min_col, area.max_col + 1)
    }

    def cell(row, col):
        return merged.get((row, col)) or sheet.cell(row, col)

    weeks = {col: week_dates(sheet.cell(8, col).value) for col in range(3, 27)}
    groups = {grade: [] for grade in GROUP_COUNTS}
    for row in range(9, 61):
        group = sheet.cell(row, 2).value
        if not group or group == 'KLP':
            continue
        grade = cell(row, 1).value.removeprefix('KELAS ')
        if not re.fullmatch(r'[A-G][12]', group):
            raise ValueError(f'Unknown group at B{row}: {group}')
        periods = []
        for col, (start, end) in weeks.items():
            activity = cell(row, col)
            heading = cell(49 if grade == 'XIII' else 6, col)
            if not activity.value:
                raise ValueError(f'Missing activity at {activity.coordinate} for {grade} {group}')
            block = normalize(heading.value) if heading.value and str(heading.value).startswith('BLOK ') else None
            if periods and periods[-1]['cell'] == activity.coordinate and periods[-1]['block'] == block:
                periods[-1]['end'] = end
            else:
                periods.append(dict(start=start, end=end, label=normalize(activity.value), block=block, cell=activity.coordinate))
        groups[grade].append(dict(id=f'{grade}-{group}', grade=grade, group=group, periods=periods))

    for grade, roster in groups.items():
        if len({item['id'] for item in roster}) != len(roster) or len(roster) != GROUP_COUNTS[grade]:
            raise ValueError(f'Unexpected group roster for {grade}')
    return dict(source=SOURCE, sheet=sheet.title, year='2026/2027', grades=[
        dict(grade=grade, groups=roster) for grade, roster in groups.items()
    ])


if __name__ == '__main__':
    destination = ROOT / 'lib' / 'data' / 'blocks-gasal-2026.json'
    destination.parent.mkdir(parents=True, exist_ok=True)
    data = snapshot()
    with destination.open('w', encoding='utf-8', newline='\n') as output:
        output.write('{\n')
        for key in ('source', 'sheet', 'year'):
            output.write(f'  "{key}": {json.dumps(data[key], ensure_ascii=False)},\n')
        output.write('  "grades": [\n')
        for index, grade in enumerate(data['grades']):
            if index:
                output.write(',\n')
            output.write(f'    {{"grade": {json.dumps(grade["grade"])}, "groups": [\n')
            for group_index, group in enumerate(grade['groups']):
                if group_index:
                    output.write(',\n')
                details = {key: group[key] for key in ('id', 'grade', 'group')}
                output.write('      ' + json.dumps(details, ensure_ascii=False)[:-1] + ', "periods": [\n')
                output.write(',\n'.join('        ' + json.dumps(period, ensure_ascii=False) for period in group['periods']))
                output.write('\n      ]}')
            output.write('\n    ]}')
        output.write('\n  ]\n}\n')
    print(f'Imported {sum(len(grade["groups"]) for grade in data["grades"])} groups into {destination.name}')
