import { BrowserRouter, MemoryRouter, Route, Routes } from 'react-router-dom'
import { Layout } from './components/Layout'
import { Home } from './pages/Home'
import { Learn, LessonPage, TopicPage } from './pages/Learn'
import { Play, Skills } from './pages/Skills'
import { Cards } from './pages/Cards'
import { Mock } from './pages/Mock'
import { Mistakes } from './pages/Mistakes'
import { Friends } from './pages/Friends'
import { Login, Settings } from './pages/Settings'

// the artifact preview can't change the page URL, so it keeps routes in memory
const Router = import.meta.env.MODE === 'artifact' ? MemoryRouter : BrowserRouter

export default function App() {
  return (
    <Router>
      <Routes>
        <Route path="/play" element={<div className="focus-page"><Play /></div>} />
        <Route element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="learn" element={<Learn />} />
          <Route path="lesson/:id" element={<LessonPage />} />
          <Route path="topic/:id" element={<TopicPage />} />
          <Route path="skills" element={<Skills />} />
          <Route path="cards" element={<Cards />} />
          <Route path="mock" element={<Mock />} />
          <Route path="mistakes" element={<Mistakes />} />
          <Route path="friends" element={<Friends />} />
          <Route path="settings" element={<Settings />} />
          <Route path="login" element={<Login />} />
          <Route path="*" element={<Home />} />
        </Route>
      </Routes>
    </Router>
  )
}
