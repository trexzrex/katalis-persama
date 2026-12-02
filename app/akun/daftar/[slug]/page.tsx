import type { Metadata } from 'next'
import { cookies } from 'next/headers'
import { notFound, redirect } from 'next/navigation'
import { formatCalendarDate } from '../../../../lib/calendar-date'
import {
  formatApplicationDeadline, formatWita, isUpcomingApplicationDeadline, REGISTRATION_RESULT, registrationConfig, registrationPath,
  registrationDecisionLabel, registrationRevision, requestRegistration, scheduleResultLabel,
} from '../../../../lib/competition-registration'
import { classGroups } from '../../../../lib/school-schedule'
import { ACCOUNT_RESULT_ID, isSession, studentCookie } from '../../../../lib/student-auth'
import { portalAccess } from '../../../../lib/student-portal'
import { getPublishedCompetition } from '../../../../lib/webpersama-catalog'
import form from '../../../school-schedule.module.css'
import site from '../../../site.module.css'

export const metadata: Metadata = { title: 'Pengajuan lomba', robots: { index: false, follow: false } }

const notices = {
  'invalid-fields': 'Pilih kelompok kelas dari daftar.',
  changed: 'Sesi atau informasi lomba berubah. Periksa kembali nama dan tahap lomba sebelum mengirim.',
  unavailable: 'Layanan pengajuan belum bisa dihubungi. Muat ulang untuk memeriksa status.',
} as const

export default async function RegistrationPage({ params, searchParams }: PageProps<'/akun/daftar/[slug]'>) {
  const [{ slug }, { pesan }] = await Promise.all([params, searchParams])
  const path = registrationPath(slug)
  const config = registrationConfig()
  if (!config || !path) notFound()

  const access = await portalAccess()
  const login = `/akun?daftar=${slug}`
  if (access !== 'ok') {
    const notice = access === 'invalid' ? '&pesan=sessionEnded' : ''
    redirect(`${login}${notice}#${ACCOUNT_RESULT_ID}`)
  }
  const session = (await cookies()).get(studentCookie(config).name)?.value
  if (!isSession(session)) redirect(`${login}#${ACCOUNT_RESULT_ID}`)
  const competition = await getPublishedCompetition(slug)
  const entry = competition.kind === 'ready' && competition.source === 'production' ? competition.entry : null

  const result = await requestRegistration(config, { action: 'status', slug, session })
  if (result.status === 'invalid') redirect(`/akun?daftar=${slug}&pesan=sessionEnded#${ACCOUNT_RESULT_ID}`)
  const receipt = result.status === 'received' ? result.receipt : null
  const decision = result.status === 'received' ? result.decision : undefined
  if (entry?.registrationMode === 'mandiri' && !receipt) notFound()
  if (!entry && !receipt && competition.kind !== 'unavailable' && result.status === 'closed') notFound()
  const accepted = receipt !== null
  const canApply = result.status === 'open' && isUpcomingApplicationDeadline(result.deadline) && entry?.registrationMode === 'sekolah' &&
    entry.applicationDeadline === result.deadline && classGroups.length > 0
  const notice = typeof pesan === 'string' && Object.hasOwn(notices, pesan) ? notices[pesan as keyof typeof notices] : null
  const invalidFields = pesan === 'invalid-fields'
  const unavailable = !accepted && (result.status === 'unavailable' || competition.kind === 'unavailable' ||
    (result.status === 'open' && isUpcomingApplicationDeadline(result.deadline) && !canApply))

  return (
    <main id="konten" tabIndex={-1} className={`${site.container} ${site.main} ${form.page}`}>
      <header className={site.intro}>
        <a className={site.textLink} href={entry ? `/lomba/${slug}` : '/lomba'}>{entry ? 'Kembali ke detail lomba' : 'Kembali ke katalog'}</a>
        <span className={site.badge}>Jalur sekolah</span>
        <h1 id={!accepted && !notice ? REGISTRATION_RESULT : undefined} tabIndex={-1}>{entry?.title ?? 'Pengajuan lomba'}</h1>
        <p>Pengajuan diteruskan ke petugas sekolah untuk ditinjau.</p>
      </header>

      {receipt ? (
        <section className={`${form.section} ${form.receipt}`} aria-labelledby={REGISTRATION_RESULT}>
          <h2 id={REGISTRATION_RESULT} tabIndex={-1}>{decision ? registrationDecisionLabel[decision] : 'Pengajuan diterima'}</h2>
          <p>{receipt.group.replace('-', ' ')} · <time dateTime={receipt.receivedAt}>{formatWita(receipt.receivedAt)}</time></p>
          {decision === 'approved'
            ? <p>Peninjau akan menghubungimu secara pribadi untuk langkah berikutnya. Izin ini belum mendaftarkanmu ke penyelenggara.</p>
            : <p>Izin diputuskan oleh sekolah. Bukti ini belum mendaftarkanmu ke penyelenggara.</p>}
          <div className={`${form.notice} ${form.scheduleResult}`} data-status={receipt.result.status}>
            <h3>Hasil cek saat dikirim</h3>
            <p><strong>{scheduleResultLabel[receipt.result.status]}</strong></p>
            <ul className={form.dayEvents}>
              {receipt.result.dates.map((stage, index) => (
                <li key={index}>
                  <strong>{stage.name}</strong>{' · '}
                  {stage.date ? <time dateTime={stage.date}>{formatCalendarDate(stage.date)}</time> : 'Tanggal belum diumumkan'}
                  <br />{scheduleResultLabel[stage.status]}. {stage.reason}
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : canApply && entry && result.status === 'open' ? (
        <section className={form.section} aria-labelledby="judul-formulir">
          <h2 id="judul-formulir">Isi pengajuan</h2>
          <p>Tenggat sekolah: <strong><time dateTime={`${result.deadline}:00+08:00`}>{formatApplicationDeadline(result.deadline)}</time></strong></p>
          <details>
            <summary>Tanggal wajib hadir</summary>
            <ul className={form.dayEvents}>
              {entry.attendanceStages.map(({ name, date }, index) => (
                <li key={index}>{name}: {date ? <time dateTime={date}>{formatCalendarDate(date)}</time> : 'Belum diumumkan'}</li>
              ))}
            </ul>
          </details>
          <p><strong>Nama sesuai daftar sekolah:</strong> {result.officialName}</p>
          <p className={form.note} id="panduan-pengajuan">Petugas yang ditunjuk menerima nama dan kelompok kelasmu. Hubungi sekolah jika nama ini keliru. Satu pengajuan per akun untuk lomba ini.</p>
          {notice && <p id={REGISTRATION_RESULT} tabIndex={-1} className={form.error}>{notice}</p>}
          <form action={`${path}/kirim`} method="post" aria-labelledby="judul-formulir" aria-describedby="panduan-pengajuan" className={form.applicationForm}>
            <input type="hidden" name="revisi" value={registrationRevision(session, slug, result.deadline, entry.attendanceStages)} />
            <div className={form.field}>
              <label htmlFor="kelas">Kelompok kelas</label>
              <select id="kelas" name="kelas" defaultValue="" required
                aria-describedby={invalidFields ? REGISTRATION_RESULT : undefined} aria-invalid={invalidFields || undefined}>
                <option value="" disabled>Pilih kelompok kelas</option>
                {classGroups.map(({ grade, groups }) => (
                  <optgroup key={grade} label={`Tingkat ${grade}`}>
                    {groups.map(({ id, group }) => <option key={id} value={id}>{grade} {group}</option>)}
                  </optgroup>
                ))}
              </select>
            </div>
            <button type="submit" className={`${site.button} ${form.applicationSubmit}`}>Kirim pengajuan</button>
          </form>
        </section>
      ) : entry && result.status === 'name-missing' ? (
        <section className={form.section} aria-labelledby="judul-status">
          <h2 id="judul-status">Nama belum tercatat di akun ini</h2>
          <p>Hubungi sekolah untuk mencocokkan namamu dengan daftar NIS sebelum mengajukan lomba.</p>
        </section>
      ) : (
        <section className={form.section} aria-labelledby="judul-status">
          <h2 id="judul-status">{unavailable ? 'Pengajuan belum bisa dimuat' : 'Pengajuan ditutup'}</h2>
          <p id={notice ? REGISTRATION_RESULT : undefined} tabIndex={-1}>
            {unavailable ? 'Muat ulang untuk memeriksa status pengajuan.' : 'Sekolah tidak sedang menerima pengajuan untuk lomba ini.'}
          </p>
        </section>
      )}
      <a className={site.textLink} href="/akun">Akun siswa</a>
    </main>
  )
}
