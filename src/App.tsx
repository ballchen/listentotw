import { Navigate, Route, Routes, useParams } from 'react-router'
import { Masthead } from './components/Masthead'
import { soundBySlug } from './data/sounds'
import { IslandPage } from './pages/IslandPage'
import { RecordPage } from './pages/RecordPage'
import { StageProvider } from './stage/StageProvider'

function RecordRoute() {
  const sound = soundBySlug(useParams().slug)
  return sound ? <RecordPage key={sound.slug} sound={sound} /> : <Navigate to="/" replace />
}

export function App() {
  return (
    <StageProvider>
      <Masthead />
      <Routes>
        <Route path="/" element={<IslandPage />} />
        <Route path="/sound/:slug" element={<RecordRoute />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </StageProvider>
  )
}
