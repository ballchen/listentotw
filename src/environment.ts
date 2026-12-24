const COMPACT_QUERY = '(max-width: 820px)'

/** Same breakpoint as the phone layout in styles.css. */
export const isCompact = () => window.matchMedia(COMPACT_QUERY).matches
export const prefersCalm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches
