import { createContext, use } from 'react'
import type { Stage } from './Stage'

export const StageContext = createContext<Stage | null>(null)

/** Null when WebGL is unavailable; pages must stay usable without it. */
export const useStage = () => use(StageContext)
