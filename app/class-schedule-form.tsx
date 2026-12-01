import { classGroups, type Semester } from '../lib/school-schedule'
import styles from './school-schedule.module.css'

type Props = {
  action: string
  group?: string
  semester?: Semester
  errorId?: string
  semesterErrorId?: string
  calendarPosition?: { month: string; date?: string }
  label: string
}

export function ClassScheduleForm({ action, group, semester, errorId, semesterErrorId, calendarPosition, label }: Props) {
  return (
    <form method="get" action={action} autoComplete="off" className={styles.form}>
      <div className={styles.field}>
        <label htmlFor="kelas">Kelompok kelas</label>
        <select
          id="kelas" name="kelas" defaultValue={group ?? ''} required={!semester}
          aria-invalid={errorId ? true : undefined}
          aria-describedby={[errorId, 'panduan-pilihan'].filter(Boolean).join(' ')}
        >
          <option value="" disabled={!semester}>{semester ? 'Tanpa kelompok' : 'Pilih kelompok kelas'}</option>
          {classGroups.map(({ grade, groups }) => (
            <optgroup key={grade} label={`Tingkat ${grade}`}>
              {groups.map(({ id, group }) => <option key={id} value={id}>{grade} {group}</option>)}
            </optgroup>
          ))}
        </select>
      </div>
      {semester && (
        <div className={styles.field}>
          <label htmlFor="semester">Semester</label>
          <select id="semester" name="semester" defaultValue={semester}
            aria-invalid={semesterErrorId ? true : undefined}
            aria-describedby={[semesterErrorId, 'panduan-pilihan'].filter(Boolean).join(' ')}>
            <option value="gasal">Gasal</option>
            <option value="genap">Genap</option>
          </select>
        </div>
      )}
      {calendarPosition && (
        <>
          <input type="hidden" name="semester-tampilan" value={semester} />
          <input type="hidden" name="bulan" value={calendarPosition.month} />
          {calendarPosition.date && <input type="hidden" name="tanggal" value={calendarPosition.date} />}
        </>
      )}
      <button className={styles.submit} type="submit">{label}</button>
      <p className={styles.pending}>Pilihan belum diterapkan. Tekan {label} untuk memperbarui hasil.</p>
    </form>
  )
}
