import { NavLink, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { supabase } from './lib/supabase'
import { useSesion } from './lib/sesion'
import Login from './pages/Login'
import Inicio from './pages/Inicio'
import Configuracion from './pages/config/Configuracion'
import Formatos from './pages/Formatos'
import Ayuda from './pages/Ayuda'
import Cuenta from './pages/Cuenta'
// import Resumen from './pages/Resumen'  // Resumen anterior, deshabilitado de momento
import Presupuesto from './pages/Presupuesto'
import Ratios from './pages/Ratios'
import { VerComoAviso } from './components/VerComo'

export default function App() {
  const { cargando, session, perfil, esAdmin, salir } = useSesion()
  // Formatos usa todo el ancho de la pantalla para que la hoja muestre más meses
  const ruta = useLocation().pathname
  const ancho = ruta.startsWith('/formatos') || ruta.startsWith('/resumen') || ruta.startsWith('/ppto') || ruta.startsWith('/ratios')

  if (!supabase) return <SinConfiguracion />
  if (cargando) return <div className="centro"><p className="muted">Cargando…</p></div>
  if (!session) return <Login />
  if (!perfil) return (
    <div className="centro"><div className="card narrow">
      <h2>Tu usuario no tiene perfil</h2>
      <p className="muted">Entraste como {session.user.email}, pero no encontramos tu perfil. Pide a administración que revise tu invitación.</p>
      <button className="btn" onClick={() => void salir()}>Salir</button>
    </div></div>
  )
  if (!perfil.activo) return (
    <div className="centro"><div className="card narrow">
      <h2>Usuario desactivado</h2>
      <p className="muted">Tu acceso al presupuesto está desactivado. Consulta con administración.</p>
      <button className="btn" onClick={() => void salir()}>Salir</button>
    </div></div>
  )

  // Primer ingreso: quien entra con la contraseña inicial debe cambiarla antes de usar la app
  if (!esAdmin && !session.user.user_metadata?.clave_propia) return (
    <div className="app">
      <header className="top">
        <div className="marca"><b>Presupuesto 2027</b><span>Incamotors</span></div>
        <div className="quien"><span>{perfil.nombre || perfil.email}</span><button className="btn sm" onClick={() => void salir()}>Salir</button></div>
      </header>
      <main className="wrap"><Cuenta obligatorio /></main>
    </div>
  )

  return (
    <div className="app">
      <header className="top">
        <div className="marca"><b>Presupuesto 2027</b><span>Incamotors</span></div>
        <nav className="tabs" aria-label="Secciones">
          <NavLink to="/" end>Inicio</NavLink>
          <NavLink to="/ppto">Resumen</NavLink>
          <NavLink to="/ratios">Ratios</NavLink>
          <NavLink to="/formatos">Carga PPTO 2027</NavLink>
          <NavLink to="/ayuda">Manual de uso</NavLink>
          {esAdmin && <NavLink to="/configuracion">Configuración</NavLink>}
        </nav>
        <div className="quien">
          <NavLink to="/cuenta" className="quien-nombre" title="Cambiar mi contraseña">{perfil.nombre || perfil.email}</NavLink>
          <button className="btn sm" onClick={() => void salir()}>Salir</button>
        </div>
      </header>
      <VerComoAviso />
      <main className={'wrap' + (ancho ? ' ancho' : '')}>
        <Routes>
          <Route path="/" element={<Inicio />} />
          <Route path="/formatos" element={<Formatos />} />
          {/* el Resumen anterior queda deshabilitado de momento (se conserva el código) */}
          <Route path="/resumen" element={<Navigate to="/ppto" replace />} />
          <Route path="/ppto" element={<Presupuesto />} />
          <Route path="/ratios" element={<Ratios />} />
          <Route path="/ayuda" element={<Ayuda />} />
          <Route path="/cuenta" element={<Cuenta />} />
          <Route path="/configuracion/*" element={esAdmin ? <Configuracion /> : <Navigate to="/" replace />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  )
}

function SinConfiguracion() {
  return (
    <div className="centro"><div className="card narrow">
      <h2>Falta configurar Supabase</h2>
      <p className="muted">Crea el archivo <code>.env.local</code> a partir de <code>.env.example</code> con
        <code> VITE_SUPABASE_URL</code> y <code>VITE_SUPABASE_ANON_KEY</code>, y vuelve a iniciar la app.
        En GitHub, esos valores van en Settings › Secrets and variables › Actions.</p>
    </div></div>
  )
}
