import type { Metadata } from 'next'
import { cookies } from 'next/headers'
import { notFound } from 'next/navigation'
import { formatCalendarDate } from '../../../lib/calendar-date'
import {
  APPLICATION_GROUPS, APPLICATION_LOGIN, APPLICATION_OUTCOMES, APPLICATION_PATH, APPLICATION_SLUG, APPLICATION_STAGE_REASONS,
  applicationConfig, isApplicationGroup, requestApplication,
} from '../../../lib/school-application'
import { isSession, studentCookie } from '../../../lib/student-auth'
import { getPublishedCompetition } from '../../../lib/webpersama-catalog'
import form from '../../school-schedule.module.css'
import site from '../../site.module.css'

export const metadata: Metadata = { title: 'Pengajuan lomba uji', robots: { index: false, follow: false } }

const resultId = 'hasil-pengajuan'
const competitionPath = `/lomba/${APPLICATION_SLUG}`

export default async function ApplicationPage({ searchParams }: PageProps<'/akun/pengajuan'>) {
  const config = applicationConfig()
  if (!config) notFound()

  const [competition, { session, status }, query] = await Promise.all([
    getPublishedCompetition(APPLICATION_SLUG), cookies().then(async cookieStore => {
      const session = cookieStore.get(studentCookie(config.auth).name)?.value
      const status = isSession(session) ? await requestApplication(config, { action: 'status', session }) : { status: 'invalid' } as const
      return { session, status }
    }), searchParams,
  ])
  const fixture = competition.kind === 'ready' && competition.source === 'fixture' && competition.entry.registrationMode === 'sekolah'
    ? competition.entry : null
  if (status.status === 'invalid' && !fixture && competition.kind !== 'unavailable') notFound()
  // The production test contest is hidden from the public catalog, so the
  // status result must not depend on reading it back.
  const result = status.status === 'group' || status.status === 'unavailable'
    ? { status: 'unavailable' } as const : status
  const groupError = result.status === 'open' && query.pesan === 'group'
  const saveError = result.status === 'open' && query.pesan === 'unavailable'
  const previousGroup = query.pesan === 'unavailable' && isApplicationGroup(query.kelas) ? query.kelas : ''

  return (
    <main id="konten" tabIndex={-1} className={`${site.main} ${site.container}`}>
      <article className={site.detail}>
        <a className={site.textLink} href={competitionPath}>Kembali ke detail lomba uji</a>
        <header className={site.intro}>
          <div className={site.tags}><span className={site.badge}>Uji coba</span></div>
          <h1>Pengajuan lewat sekolah</h1>
          <p className={site.lead}>{fixture?.title ?? 'Uji Pengajuan Sekolah'}</p>
          <p>Gunakan akun dan kelompok fiktif yang disediakan untuk uji coba.</p>
        </header>

        <section className={form.section} aria-labelledby="judul-pengajuan">
          {result.status === 'saved' ? (
            <>
              <div className={`${form.notice} ${form.receipt}`}>
                <h2 id="judul-pengajuan"><span id={resultId} tabIndex={-1}>Pengajuan diterima KATALIS</span></h2>
                <p>Pengajuan uji sudah tersimpan untuk <strong>{APPLICATION_GROUPS[result.group]}</strong>. Kamu belum terdaftar di penyelenggara.</p>
              </div>
              <section className={form.scheduleResult} aria-labelledby="judul-jadwal-uji">
                <h3 id="judul-jadwal-uji">Hasil cek jadwal uji</h3>
                <p><strong>{APPLICATION_OUTCOMES[result.outcome]}</strong></p>
                {result.outcome === 'clear' && <p>Bukan izin resmi sekolah.</p>}
                <ul className={form.dayEvents}>
                  {result.stages.map(stage => (
                    <li key={stage.name}>
                      <strong>{stage.name}</strong>{' · '}
                      {stage.date && <><time dateTime={stage.date}>{formatCalendarDate(stage.date)}</time>{' · '}</>}
                      {APPLICATION_STAGE_REASONS[stage.reason]}
                    </li>
                  ))}
                </ul>
                <p className={form.note}>Peninjau uji dapat membaca hasil ini di Webpersama. Simulasi ini tidak mencakup keputusan sekolah.</p>
              </section>
            </>
          ) : (
            <>
              <h2 id="judul-pengajuan">
                <span id={groupError || saveError ? undefined : resultId} tabIndex={groupError || saveError ? undefined : -1}>
                  {result.status === 'invalid' ? 'Masuk untuk mengajukan' :
                    result.status === 'closed' ? 'Pengajuan uji sudah ditutup' :
                    result.status === 'unavailable' ? 'Status pengajuan belum bisa dimuat' : 'Pilih kelompok kelas'}
                </span>
              </h2>
              {result.status === 'invalid' && (
                <>
                  <p>{session || query.pesan === 'invalid' ? 'Sesi sudah berakhir. Masuk lagi untuk melanjutkan.' : 'Masuk dengan akun uji untuk melanjutkan.'}</p>
                  <a className={site.button} href={APPLICATION_LOGIN}>Masuk dengan akun uji</a>
                </>
              )}
              {result.status === 'unavailable' && (
                <>
                  <p>Pengajuan belum bisa dikonfirmasi. Muat ulang untuk memeriksa lagi.</p>
                  <form action={`${APPLICATION_PATH}#${resultId}`} method="get" aria-labelledby="judul-pengajuan">
                    {previousGroup && <><input type="hidden" name="pesan" value="unavailable" /><input type="hidden" name="kelas" value={previousGroup} /></>}
                    <button type="submit" className={form.submit}>Periksa lagi</button>
                  </form>
                </>
              )}
              {result.status === 'open' && (
                <>
                  <p>Tenggat pengajuan sekolah: <time dateTime={result.deadline}>{formatCalendarDate(result.deadline)}</time> (WITA)</p>
                  {saveError && <p id={resultId} tabIndex={-1} className={form.error}>Pengajuan belum bisa dikonfirmasi. Coba kirim lagi.</p>}
                  <form className={form.applicationForm} action={`${APPLICATION_PATH}/kirim`} method="post" aria-labelledby="judul-pengajuan">
                    <div className={form.field}>
                      <label htmlFor="kelas-pengajuan">Kelompok kelas (wajib)</label>
                      <p id="bantuan-kelas-pengajuan" className={form.note}>Kelompok ini dipakai untuk mengecek semua tanggal wajib hadir.</p>
                      <select id="kelas-pengajuan" name="kelas" required defaultValue={previousGroup}
                        aria-invalid={groupError || undefined} aria-describedby={`bantuan-kelas-pengajuan${groupError ? ` ${resultId}` : ''}`}>
                        <option value="" disabled>Pilih kelompok kelas</option>
                        {Object.entries(APPLICATION_GROUPS).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
                      </select>
                      {groupError && <p id={resultId} tabIndex={-1} className={form.error}>Kelompok kelas tidak ditemukan. Pilih dari daftar.</p>}
                    </div>
                    <button type="submit" className={form.submit}>Ajukan lewat sekolah</button>
                  </form>
                  <p className={form.note}>Petugas uji akan melihat pengajuan dan hasil cek jadwal di Webpersama. Izin tetap diputuskan sekolah.</p>
                </>
              )}
            </>
          )}
        </section>
        {isSession(session) && <a className={site.textLink} href="/akun">Kelola sesi akun uji</a>}
      </article>
    </main>
  )
}
