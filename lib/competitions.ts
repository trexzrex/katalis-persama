type Competition = {
  slug: string
  title: string
  category: string
  summary: string
  description: string
  registrationDeadline: string
  attendanceStages: readonly { name: string; date: string | null }[]
}

// Katalog lokal ini sengaja hanya berisi data fiktif berlabel Contoh.
export const competitions: readonly Competition[] = [
  {
    slug: 'tantangan-inovasi-kimia',
    title: 'Tantangan Inovasi Kimia',
    category: 'Sains & Inovasi',
    summary: 'Rancang ide sederhana untuk masalah sehari-hari dengan prinsip kimia.',
    description:
      'Dalam contoh ini, siswa mengusulkan ide secara berkelompok pada tahap penyisihan. Tim yang lolos mempresentasikan idenya di final.',
    registrationDeadline: '2026-12-05',
    attendanceStages: [
      { name: 'Penyisihan', date: '2026-12-10' },
      { name: 'Final', date: '2027-01-14' },
    ],
  },
  {
    slug: 'tantangan-poster-sains',
    title: 'Tantangan Poster Sains',
    category: 'Sains & Komunikasi',
    summary: 'Jelaskan satu fenomena sains sehari-hari lewat poster yang mudah dipahami.',
    description:
      'Dalam contoh ini, peserta membuat poster dan mempresentasikannya langsung di hadapan juri pada satu hari.',
    registrationDeadline: '2026-11-20',
    attendanceStages: [
      { name: 'Presentasi poster', date: '2026-11-25' },
    ],
  },
]
