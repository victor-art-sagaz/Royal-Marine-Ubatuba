import { Navigate, Route, Routes } from 'react-router-dom'
import AppShell from './app/AppShell'
import AppTide from './app/AppTide'
import AppWeather from './app/AppWeather'
import AppFeed from './app/AppFeed'
import Layout from './components/Layout'
import { isStandalone } from './lib/standalone'
import About from './pages/About'
import AboutUbatuba from './pages/AboutUbatuba'
import Coming from './pages/Coming'
import Contact from './pages/Contact'
import Home from './pages/Home'
import News from './pages/News'
import NewsPost from './pages/NewsPost'
import Privacy from './pages/Privacy'
import Referral from './pages/Referral'
import Review from './pages/Review'
import Terms from './pages/Terms'
import Tide from './pages/Tide'
import BoatCare from './pages/BoatCare'
import Weather from './pages/Weather'

/** No app instalado, só existem Maré e Tempo: qualquer página do site leva para a Maré */
function SiteLayout() {
  // Botão "Visitar o site" do perfil do app: abre o site completo mesmo dentro do app instalado
  try {
    if (new URLSearchParams(window.location.search).has('site')) {
      sessionStorage.setItem('rm-ver-site', '1')
    }
  } catch {
    // Se o navegador bloquear o armazenamento, o site segue o comportamento normal
  }
  let verSite = false
  try {
    verSite = sessionStorage.getItem('rm-ver-site') === '1'
  } catch {
    verSite = false
  }
  return isStandalone() && !verSite ? <Navigate to="/app/mare" replace /> : <Layout />
}

export default function App() {
  return (
    <Routes>
      {/* App instalável: interface própria, só Tábua de Maré e Previsão do Tempo */}
      <Route path="/app" element={<AppShell />}>
        <Route index element={<Navigate to="/app/mare" replace />} />
        <Route path="mare" element={<AppTide />} />
        <Route path="tempo" element={<AppWeather />} />
        <Route path="mural" element={<AppFeed />} />
        <Route path="*" element={<Navigate to="/app/mare" replace />} />
      </Route>

      {/* Site */}
      <Route element={<SiteLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/newpage" element={<Weather />} />
        <Route path="/tabua-de-mare" element={<Tide />} />
        <Route path="/cuidados-a-bordo" element={<BoatCare />} />
        <Route path="/about-us" element={<About />} />
        <Route path="/news" element={<News />} />
        <Route path="/news/:id" element={<NewsPost />} />
        <Route path="/contact" element={<Contact />} />
        <Route path="/newpage1" element={<AboutUbatuba />} />
        <Route path="/indique" element={<Referral />} />
        <Route path="/avaliar" element={<Review />} />
        <Route path="/privacidade" element={<Privacy />} />
        <Route path="/termos-de-uso" element={<Terms />} />
        <Route path="*" element={<Coming title="PÁGINA NÃO ENCONTRADA" />} />
      </Route>
    </Routes>
  )
}
