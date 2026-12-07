import { registrationDecisionLabel } from '../../lib/competition-registration'
import styles from './applications.module.css'

const symbol = {
  pending: 'M8 4.5v3.7l2.4 1.4',
  approved: 'm4.7 8 2.2 2.2 4.4-4.4',
  unavailable: 'M6.3 6.4a1.7 1.7 0 1 1 2.4 1.5c-.5.3-.7.7-.7 1.2m0 2h.01',
}

export function DecisionBadge({ decision }: { decision?: keyof typeof registrationDecisionLabel }) {
  const tone = decision ?? 'unavailable'

  return (
    <span className={styles.badge} data-tone={tone}>
      <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <circle cx="8" cy="8" r="6.5" />
        <path d={symbol[tone]} />
      </svg>
      {decision ? registrationDecisionLabel[decision] : 'Keputusan sekolah belum tersedia'}
    </span>
  )
}
