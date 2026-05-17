import Navbar from './components/Navbar'
import Home from './pages/Home'

export default function App() {
  return (
    <div className="min-h-screen" style={{ backgroundColor: '#0f0e17' }}>
      <Navbar />
      <Home />
    </div>
  )
}