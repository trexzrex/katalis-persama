import type { Metadata } from 'next'
import { cookies } from 'next/headers'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import {
  DEMO_APPLICATION_PATH, demoConfig, demoCookie, demoSession, isDemoSession,
} from '../../lib/demo-application'
import site from '../site.module.css'
import { DemoScreen, DemoForm, NisField, PasswordField } from './demo-ui'

export const metadata: Metadata = { title: 'Demo pengajuan', robots: { index: false, follow: false } }

const messages = {
  invalid: { tone: 'error', text: 'Tidak bisa masuk. Pakai NIS demo yang terdaftar dan kata sandi yang sama dengan NIS.' },
  logout: { tone: 'success', text: 'Kamu sudah keluar dari demo.' },
  ended: { text: 'Sesi demo sudah berakhir. Silakan masuk lagi.' },
} as const

export default async function DemoPage({ searchParams }: { searchParams: Promise<{ pesan?: string | string[] }> }) {
  const config = demoConfig()
  if (!config) notFound()

  const { pesan } = await searchParams
  const notice = typeof pesan === 'string' && Object.hasOwn(messages, pesan) ? messages[pesan as keyof typeof messages] : undefined
  const cookieStore = await cookies()
  const session = cookieStore.get(demoCookie(config).name)?.value
  const status = isDemoSession(session) ? await demoSession(config, session) : null

  if (status?.status === 'ok') {
    return (
      <DemoScreen title="Demo pengajuan" lead="Kamu sudah masuk ke demo KATALIS.">
        <Link className={site.button} href={DEMO_APPLICATION_PATH}>Lanjut ke pengajuan demo</Link>
        <p className={site.demoNote}>Data di sini fiktif dan terpisah dari data siswa.</p>
        <DemoForm action="/demo/tindakan/keluar" label="Keluar dari demo" labelledBy="judul-demo" secondary />
      </DemoScreen>
    )
  }

  if (status?.status === 'unavailable') {
    return (
      <DemoScreen title="Demo pengajuan" lead="Status sesi demo belum bisa diperiksa."
        notice={{ tone: 'error', text: 'Layanan demo sedang tidak tersedia. Coba lagi nanti.' }}>
        <DemoForm action="/demo/tindakan/keluar" label="Keluar dari demo" labelledBy="judul-demo" secondary />
      </DemoScreen>
    )
  }

  return (
    <DemoScreen title="Masuk demo pengajuan" lead="Isi kedua kolom dengan NIS yang sama."
      notice={notice ?? (status?.status === 'invalid' ? messages.ended : undefined)}>
      <p className={site.demoNote}>
        Demo memakai akun fiktif <strong>00017001</strong> sampai <strong>00017004</strong>.
        Kata sandinya sama dengan NIS.
      </p>
      <DemoForm action="/demo/tindakan/masuk" label="Masuk demo" labelledBy="judul-demo">
        <NisField />
        <PasswordField />
      </DemoForm>
      <Link className={site.textLink} href="/" prefetch={false}>Kembali ke beranda</Link>
    </DemoScreen>
  )
}
