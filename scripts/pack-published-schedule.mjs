import { readFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'

function readScheduleFile(filename) {
  return JSON.parse(readFileSync(new URL(`../lib/data/${filename}`, import.meta.url), 'utf8'))
}

const blocks = readScheduleFile('blocks-gasal-2026.json')
const agenda = readScheduleFile('academic-agenda-2026.json')
const gasal = agenda.semesters.gasal

function isWithinGasal({ start, end }) {
  return gasal.start <= start && start <= end && end <= gasal.end
}

const gasalEvents = agenda.events.filter(({ start, end }) => start <= gasal.end && gasal.start <= end)
if (gasalEvents.some(event => !isWithinGasal(event))) {
  throw new Error('Periksa agenda yang melewati batas semester gasal sebelum publikasi.')
}

// Send only information used by the calendar and conflict checks. Leave the
// original files, workbook cell references, and genap agenda on disk.
const publicBlocks = {
  source: 'Peta blok sekolah', sheet: blocks.sheet, year: blocks.year,
  grades: blocks.grades.map(({ grade, groups }) => ({
    grade,
    groups: groups.map(({ id, grade, group, periods }) => ({
      id, grade, group,
      periods: periods.map(({ start, end, label, block }) => {
        if (!isWithinGasal({ start, end })) {
          throw new Error('Periksa peta blok yang melewati batas semester gasal sebelum publikasi.')
        }
        return { start, end, label, block }
      }),
    })),
  })),
}

const publicAgenda = {
  source: 'Kalender pendidikan sekolah',
  blockVersion: agenda.blockVersion,
  semesters: agenda.semesters,
  missingBlockSchedule: agenda.missingBlockSchedule,
  labLabels: agenda.labLabels,
  events: gasalEvents.map(({ start, end, label, exams, grades, classLetters }) => ({ start, end, label, exams, grades, classLetters })),
}

const data = JSON.stringify({ blocks: publicBlocks, agenda: publicAgenda })
const encoded = gzipSync(data).toString('base64')
if (encoded.length > 24 * 1024) throw new Error('Paket jadwal melebihi batas ukuran rilis KATALIS.')
process.stdout.write(encoded)
