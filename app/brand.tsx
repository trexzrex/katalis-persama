export function ReactionMark({ className, loginAccent = false }: { className?: string; loginAccent?: boolean }) {
  return (
    <svg className={className} aria-hidden="true" focusable="false" viewBox="0 0 460 268" fill="none" strokeLinecap="round">
      <path d="M22 193C122 193 98 16 218 16C311 16 302 241 438 241" stroke="var(--reaction-upper, #4d8f83)" strokeWidth="16" />
      <path data-reaction-accent={loginAccent ? '' : undefined} d="M22 193C111 193 133 127 218 127C312 127 338 241 438 241" stroke="var(--reaction-lower, #16796d)" strokeWidth="36" />
    </svg>
  )
}
