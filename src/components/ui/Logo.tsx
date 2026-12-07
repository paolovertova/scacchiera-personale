export function Logo({ dimensione = 30 }: { dimensione?: number }) {
  return (
    <svg width={dimensione} height={dimensione} viewBox="0 0 30 30" aria-hidden="true" className="shrink-0">
      <rect width="30" height="30" rx="8" fill="var(--acc)" />
      <path d="M8 8h7v7H8zM15 15h7v7h-7z" fill="var(--acc-ink)" />
      <circle cx="22" cy="8.5" r="3" fill="var(--c-blun)" />
    </svg>
  )
}
