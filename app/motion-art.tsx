import styles from './motion-art.module.css'

type Kind = 'Piala' | 'Tanggal' | 'Aspirasi' | 'Pengajuan' | 'Izin' | 'Sandi' | 'Simpan' | 'Hapus' | 'Koneksi'

export function MotionArt({kind, date, maskedPhone}: {kind: Kind; date?: string; maskedPhone?: string}) {
  const [day, month] = date?.split(' ') ?? []
  const letter = kind === 'Aspirasi' || kind === 'Pengajuan'
  const seal = kind === 'Sandi' || kind === 'Simpan' || kind === 'Izin'
  return <svg className={styles.art} data-art={kind} viewBox="0 0 270 224" aria-hidden="true" fill="#144647" strokeLinecap="round">
    <circle cx="135" cy="111" r="84" fill="#c5ebdf"/>
    <path d="M0 141C50 129 74 86 122 86S202 188 270 110" fill="none" stroke="white" strokeWidth="2"/>
    <rect x="66" y="193" width="138" height="7" rx="4" fill="#b4dcce"/>
    {kind === 'Piala' && <>
      <rect x="91" y="166" width="88" height="28" rx="8"/><rect x="101" y="153" width="68" height="16" rx="6" fill="#107568"/>
      <g className={styles.lift}>
        <path d="M63 57H207C207 125 63 125 63 57Z" fill="none" stroke="#ee982b" strokeWidth="8"/>
        <path d="M85 46h100q-1 77-43 82v16h19v10h-52v-10h19v-16Q86 123 85 46" fill="#ffc354"/>
        <rect x="80" y="41" width="110" height="10" rx="5" fill="#ee982b"/>
        <path className={styles.stamp} d="M135 63l6 13 15 2-11 11 3 15-13-7-13 7 3-15-10-11 14-2Z" fill="white"/>
      </g>
    </>}
    {letter && <>
      <path className={styles.open} d="M47 105l80-62q8-7 16 0l80 62Z" fill="#107568"/>
      <rect x="47" y="104" width="176" height="89" rx="9"/>
      <g className={styles.letter}>
        <rect x="72" y="23" width="126" height="150" rx="10" fill="white"/>
        <path d="M86 37h32" stroke="#ffc354" strokeWidth="4"/>
        <text x="135" y="62" fontSize="16">{kind}</text>
        <path d="M86 80h93M86 92h65" stroke="#a7e2ce" strokeWidth="5"/>
        <path className={styles.check} d="M119 119l10 10 22-18" fill="none" stroke="#107568" strokeWidth="5"/>
      </g>
      <path d="M47 104l88 52 88-52v80q0 10-10 10H57q-10 0-10-10Z" fill="#ee982b"/>
      <path d="M47 188l85-47q3-2 6 0l85 47q0 6-9 6H56q-9 0-9-6" stroke="white" fill="#ffc354"/>
      <path className={styles.flap} d="M47 104h176l-82 55q-6 4-12 0Z" fill="#ffd373"/>
    </>}
    {kind === 'Tanggal' && <>
      <rect x="62" y="50" width="152" height="138" rx="16"/><rect x="56" y="44" width="152" height="138" rx="16" fill="white"/>
      <path d="M56 86V55q0-12 12-12h128q12 0 12 12v31Z" fill="#107568"/>
      <text x="132" y="73" fontSize="16" fill="white">{month?.toUpperCase()}</text>
      <text x="132" y="144" fontSize="54">{day}</text>
      <rect className={styles.flip} x="56" y="86" width="152" height="96" rx="12" fill="#eff8f6"/>
      <path d="M81 37v16M183 37v16" stroke="#144647" strokeWidth="10"/>
      <path className={styles.check} d="M99 163q32-9 69-4" stroke="#ee982b" fill="none" strokeWidth="5"/>
    </>}
    {kind === 'Sandi' && <>
      <path className={styles.lock} d="M99 110V72c0-45 72-45 72 0v38" fill="none" stroke="#144647" strokeWidth="13"/>
      <rect x="72" y="89" width="126" height="100" rx="18"/><rect x="72" y="85" width="126" height="96" rx="18" fill="#ffc354"/>
      <circle cx="135" cy="123" r="12"/><rect x="130" y="127" width="10" height="25" rx="5"/>
    </>}
    {kind === 'Izin' && <g className={styles.lift}>
      <rect x="75" y="30" width="126" height="160" rx="10"/><rect x="69" y="24" width="126" height="160" rx="10" fill="white"/>
      <rect x="93" y="15" width="76" height="21" rx="6"/><text x="132" y="73" fontSize="16">Izin sekolah</text>
      <path d="M84 93h89M84 107h70" stroke="#a7e2ce" strokeWidth="6"/><path d="M84 144h38" stroke="#ffc354" strokeWidth="6"/>
    </g>}
    {(kind === 'Simpan' || kind === 'Hapus') && <>
      <rect x="84" y="21" width="102" height="174" rx="19"/><rect x="91" y="28" width="88" height="160" rx="13" fill="white"/>
      <path d="M116 37h38" stroke="#144647" strokeWidth="5"/><circle cx="135" cy="74" r="20" fill="#a7e2ce"/>
      <circle cx="135" cy="68" r="7"/><rect x="122" y="77" width="26" height="12" rx="6"/>
      <rect x="117" y="174" width="36" height="4" rx="2" fill="#a7e2ce"/>
      {kind === 'Hapus' && <path d="M103 116h64M112 128h46" stroke="#d2e9e4" strokeWidth="5"/>}
      <g className={kind === 'Hapus' ? styles.remove : styles.save}>
        <rect x="63" y="107" width="144" height="42" rx="12" fill="#107568"/><text x="135" y="134" fill="white" fontSize="19">{maskedPhone ?? '••••  ••••'}</text>
      </g>
      {kind === 'Hapus' && <g className={styles.stamp}><rect x="189" y="139" width="36" height="42" rx="7"/><path d="M188 134h38M202 128h10" stroke="#144647" strokeWidth="6"/><path d="M201 150v19M212 150v19" stroke="white" strokeWidth="4"/></g>}
    </>}
    {seal && <g className={styles.stamp}>
      <circle cx="191" cy="161" r={kind === 'Izin' ? 37 : 25} fill="#107568" stroke="white" strokeWidth="5"/>
      <path className={styles.check} d="M175 160l10 10 22-18" stroke="white" fill="none" strokeWidth="5"/>
    </g>}
    {kind === 'Koneksi' && <>
      <path d="M65 74q70-60 140 0M87 100q48-40 96 0M109 126q26-22 52 0" stroke="#144647" fill="none" strokeWidth="10"/><circle cx="135" cy="156" r="9"/>
      <path className={styles.check} d="M74 40l122 132" stroke="#b43540" strokeWidth="10"/>
    </>}
    <g className={styles.spark}><path d="M43 65l2 7 6 2-6 2-2 7-2-7-6-2 6-2Z" fill="#ee982b"/><path d="M228 45l3 8 8 3-8 3-3 8-3-8-7-3 7-3Z" fill="#107568"/></g>
  </svg>
}
