import type { Metadata } from 'next'
import { cookies } from 'next/headers'
import { notFound } from 'next/navigation'
import {
  DEMO_LOGIN, DEMO_REVIEW_PATH, demoConfig, demoPanel, reviewAllowed, reviewCookie,
} from '../../../lib/demo-application'
import { APPLICATION_OUTCOMES, APPLICATION_STAGE_REASONS } from '../../../lib/school-application'
import form from '../../school-schedule.module.css'
import site from '../../site.module.css'
import { DemoScreen, DemoForm } from '../demo-ui'

export const metadata: Metadata = { title: 'Panel demo', robots: { index: false, follow: false } }

export default async function DemoPanelPage({ searchParams }: {
  searchParams: Promise<{ pesan?: string | string[] }>
}) {
  const config = demoConfig()
  if (!config) notFound()

  const { pesan } = await searchParams
  const cookieStore = await cookies()
  const allowed = reviewAllowed(cookieStore.get(reviewCookie().name)?.value)

  if (!allowed) {
    return (
      <DemoScreen title="Panel peninjau demo" lead="Masukkan kata sandi peninjau demo."
        notice={pesan === 'invalid' ? { tone: 'error', text: 'Kata sandi peninjau demo tidak cocok.' } : undefined}>
        <DemoForm action={`${DEMO_REVIEW_PATH}/masuk`} label="Buka panel" labelledBy="judul-demo">
          <p className={form.field}>
            <label htmlFor="sandi-peninjau">Kata sandi peninjau</label>
            <input id="sandi-peninjau" name="sandi" type="password" autoComplete="current-password" required />
          </p>
        </DemoForm>
        <a className={site.textLink} href={DEMO_LOGIN}>Kembali ke akun demo</a>
      </DemoScreen>
    )
  }

  const entries = await demoPanel(config)

  return (
    <main id="konten" tabIndex={-1} className={`${site.main} ${site.container}`}>
      <article className={site.detail}>
        <a className={site.textLink} href={DEMO_LOGIN}>Kembali ke akun demo</a>
        <header className={site.intro}>
          <div className={site.tags}><span className={site.badge}>Panel demo baca-saja</span></div>
          <h1>Pengajuan demo</h1>
          <p className={site.lead}>Daftar pengajuan fiktif dari akun demo.</p>
        </header>

        <section className={form.section} aria-labelledby="judul-panel-demo">
          <h2 id="judul-panel-demo">Hasil tersimpan</h2>
          {entries === null ? (
            <p className={form.error}>Panel demo belum bisa dimuat. Muat ulang halaman.</p>
          ) : entries.length === 0 ? (
            <p>Belum ada pengajuan demo yang tersimpan.</p>
          ) : (
            <ul className={form.rows}>
              {entries.map(entry => (
                <li key={entry.group} className={form.row}>
                  <div>
                    <p className={form.rowTitle}>{entry.label}</p>
                    <p className={site.demoNote}>Kelompok: {entry.group}</p>
                  </div>
                  <div>
                    <p><strong>{APPLICATION_OUTCOMES[entry.outcome]}</strong></p>
                    <ul className={form.dayEvents}>
                      {entry.stages.map(stage => (
                        <li key={stage.name}>
                          <strong>{stage.name}</strong>{' · '}
                          {stage.date && <><time dateTime={stage.date}>{stage.date}</time>{' · '}</>}
                          {APPLICATION_STAGE_REASONS[stage.reason]}
                        </li>
                      ))}
                    </ul>
                  </div>
                </li>
              ))}
            </ul>
          )}
          <p className={form.note}>Panel ini hanya membaca data demo. Tidak ada aksi menyetujui atau menolak.</p>
        </section>
        <DemoForm action={`${DEMO_REVIEW_PATH}/keluar`} label="Tutup panel" labelledBy="judul-panel-demo" secondary />
      </article>
    </main>
  )
}
