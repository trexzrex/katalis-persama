import type { Metadata } from 'next'
import { cookies } from 'next/headers'
import { notFound } from 'next/navigation'
import { formatCalendarDate } from '../../../lib/calendar-date'
import {
  DEMO_APPLICATION_PATH, DEMO_GROUPS, DEMO_LOGIN, DEMO_REVIEW_PATH, demoApplication, demoConfig, demoCookie, isDemoGroup, isDemoSession,
} from '../../../lib/demo-application'
import { APPLICATION_OUTCOMES, APPLICATION_STAGE_REASONS } from '../../../lib/school-application'
import form from '../../school-schedule.module.css'
import site from '../../site.module.css'

export const metadata: Metadata = { title: 'Pengajuan demo', robots: { index: false, follow: false } }

const resultId = 'hasil-demo'

export default async function DemoApplicationPage({ searchParams }: {
  searchParams: Promise<{ pesan?: string | string[]; kelas?: string | string[] }>
}) {
  const config = demoConfig()
  if (!config) notFound()

  const query = await searchParams
  const cookieStore = await cookies()
  const session = cookieStore.get(demoCookie(config).name)?.value
  const result = isDemoSession(session)
    ? await demoApplication(config, { action: 'status', session })
    : { status: 'invalid' } as const
  const groupError = result.status === 'open' && query.pesan === 'group'
  const saveError = result.status === 'open' && query.pesan === 'unavailable'
  const previousGroup = query.pesan === 'unavailable' && isDemoGroup(query.kelas) ? query.kelas : ''

  return (
    <main id="konten" tabIndex={-1} className={`${site.main} ${site.container}`}>
      <article className={site.detail}>
        <a className={site.textLink} href={DEMO_LOGIN}>Kembali ke akun demo</a>
        <header className={site.intro}>
          <div className={site.tags}><span className={site.badge}>Demo publik</span></div>
          <h1>Pengajuan lewat sekolah</h1>
          <p className={site.lead}>Simulasi pengajuan dengan data fiktif.</p>
          <p>Semua akun, jadwal, dan hasil di halaman ini hanya untuk demo. Tidak ada data siswa nyata.</p>
        </header>

        <section className={form.section} aria-labelledby="judul-demo-pengajuan">
          {result.status === 'saved' ? (
            <>
              <div className={`${form.notice} ${form.receipt}`}>
                <h2 id="judul-demo-pengajuan"><span id={resultId} tabIndex={-1}>Pengajuan demo tersimpan</span></h2>
                <p>Pengajuan fiktif sudah tersimpan untuk <strong>{DEMO_GROUPS[result.group]}</strong>. Ini bukan pendaftaran ke penyelenggara.</p>
              </div>
              <section className={form.scheduleResult} aria-labelledby="judul-jadwal-demo">
                <h3 id="judul-jadwal-demo">Hasil cek jadwal demo</h3>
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
                <p className={form.note}>Peninjau demo dapat membaca hasil ini di <a href={DEMO_REVIEW_PATH}>panel demo</a>.</p>
              </section>
            </>
          ) : (
            <>
              <h2 id="judul-demo-pengajuan">
                <span id={groupError || saveError ? undefined : resultId} tabIndex={groupError || saveError ? undefined : -1}>
                  {result.status === 'invalid' ? 'Masuk untuk mengajukan' :
                    result.status === 'closed' ? 'Pengajuan demo sudah ditutup' :
                    result.status === 'unavailable' ? 'Status pengajuan demo belum bisa dimuat' : 'Pilih kelompok demo'}
                </span>
              </h2>
              {result.status === 'invalid' && (
                <>
                  <p>{session ? 'Sesi demo sudah berakhir. Masuk lagi untuk melanjutkan.' : 'Masuk dengan akun demo untuk melanjutkan.'}</p>
                  <a className={site.button} href={DEMO_LOGIN}>Masuk dengan akun demo</a>
                </>
              )}
              {result.status === 'unavailable' && (
                <>
                  <p>Pengajuan demo belum bisa dikonfirmasi. Muat ulang untuk memeriksa lagi.</p>
                  <form action={`${DEMO_APPLICATION_PATH}#${resultId}`} method="get" aria-labelledby="judul-demo-pengajuan">
                    {previousGroup && <><input type="hidden" name="pesan" value="unavailable" /><input type="hidden" name="kelas" value={previousGroup} /></>}
                    <button type="submit" className={form.submit}>Periksa lagi</button>
                  </form>
                </>
              )}
              {result.status === 'open' && (
                <>
                  <p>Tenggat pengajuan demo: <time dateTime={result.deadline}>{formatCalendarDate(result.deadline)}</time> (WITA)</p>
                  {saveError && <p id={resultId} tabIndex={-1} className={form.error}>Pengajuan demo belum bisa dikonfirmasi. Coba kirim lagi.</p>}
                  <form className={form.applicationForm} action={`${DEMO_APPLICATION_PATH}/kirim`} method="post" aria-labelledby="judul-demo-pengajuan">
                    <div className={form.field}>
                      <label htmlFor="kelas-demo">Kelompok demo (wajib)</label>
                      <p id="bantuan-kelas-demo" className={form.note}>Kelompok ini dipakai untuk mengecek semua tanggal wajib hadir.</p>
                      <select id="kelas-demo" name="kelas" required defaultValue={previousGroup}
                        aria-invalid={groupError || undefined} aria-describedby={`bantuan-kelas-demo${groupError ? ` ${resultId}` : ''}`}>
                        <option value="" disabled>Pilih kelompok demo</option>
                        {Object.entries(DEMO_GROUPS).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
                      </select>
                      {groupError && <p id={resultId} tabIndex={-1} className={form.error}>Kelompok demo tidak ditemukan. Pilih dari daftar.</p>}
                    </div>
                    <button type="submit" className={form.submit}>Ajukan lewat sekolah</button>
                  </form>
                  <p className={form.note}>Kelompok B sengaja bentrok di lab, kelompok C belum bisa dipastikan.</p>
                </>
              )}
            </>
          )}
        </section>
        {isDemoSession(session) && <a className={site.textLink} href={DEMO_LOGIN}>Kelola sesi demo</a>}
      </article>
    </main>
  )
}
