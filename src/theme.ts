import type { Sound } from './data/sounds'

export const HOME_THEME = { ground: '#1b3f9c', ink: '#ffffff', accent: '#ffffff' }

export function applyTheme({ ground, ink, accent }: Pick<Sound, 'ground' | 'ink' | 'accent'>) {
  const { style } = document.documentElement
  style.setProperty('--ground', ground)
  style.setProperty('--ink', ink)
  style.setProperty('--accent', accent)
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', ground)
}
