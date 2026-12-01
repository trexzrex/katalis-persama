import { classGroups, type Semester } from '../lib/school-schedule'
import styles from './school-schedule.module.css'

type Props = {
  action: string
  group?: string
  semester?: Semester
  invalidGroup: boolean
  label: string
}

export function ClassScheduleForm({ action, group, semester, invalidGroup, label }: Props) {
  return (
    <form method="get" action={action} className={styles.form}>
      <div className={styles.field}>
        <label htmlFor="kelas">Kelompok kelas</label>
        <select
          id="kelas" name="kelas" defaultValue={group ?? ''} required={!semester}
          aria-invalid={invalidGroup || undefined}
          aria-describedby={invalidGroup ? 'kelas-error' : undefined}
        >
          <option value="" disabled={!semester}>{semester ? 'Agenda sekolah (tanpa kelas)' : 'Pilih kelompok kelas'}</option>
          {classGroups.map(({ grade, groups }) => (
            <optgroup key={grade} label={`Tingkat ${grade}`}>
              {groups.map(({ id, group }) => <option key={id} value={id}>{grade} {group}</option>)}
            </optgroup>
          ))}
        </select>
        {invalidGroup && <p id="kelas-error" className={styles.error}>Kelompok tidak ditemukan. Pilih dari daftar.</p>}
      </div>
      {semester && (
        <div className={styles.field}>
          <label htmlFor="semester">Semester</label>
          <select id="semester" name="semester" defaultValue={semester}>
            <option value="gasal">Gasal</option>
            <option value="genap">Genap</option>
          </select>
        </div>
      )}
      <button className={styles.submit} type="submit">{label}</button>
    </form>
  )
}
