const paths = {
  home: 'm2 11 10-9 10 9M5 9v12h5v-6h4v6h5V9',
  trophy: 'M7 3h10v5a5 5 0 0 1-10 0V3Zm-2 2H2v2a4 4 0 0 0 5 4m12-6h3v2a4 4 0 0 1-5 4m-5 2v8m-5 0h10',
  calendar: 'M3 5h18v16H3zM7 2v6m10-6v6M3 10h18M7 15h3m4 0h3',
  aspirasi: 'M5 3h14a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3h-8l-5 4v-4H5a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3Zm2 6h10M7 13h7',
  account: 'M2.5 21v-2a5 5 0 0 1 5-5h9a5 5 0 0 1 5 5v2M16 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0Z',
  arrow: 'M4 12h15m-5-5 5 5-5 5',
  back: 'M20 12H5m5 5-5-5 5-5',
  phone: 'M7 2.5h10v19H7zM11 18.5h2',
  lock: 'M6 10h12v10H6zM8 10V7a4 4 0 0 1 8 0v3m-4 4v2',
  chevronRight: 'm9 6 6 6-6 6',
} as const

export function PortalIcon({ name, className }: { name: keyof typeof paths; className?: string }) {
  return (
    <svg className={className} aria-hidden="true" focusable="false" width="24" height="24" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
      <path d={paths[name]} />
    </svg>
  )
}
