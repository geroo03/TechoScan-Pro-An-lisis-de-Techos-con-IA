import React from 'react';
import { HashRouter, Routes, Route } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import Layout from './components/Layout';
import { 
  Dashboard, 
  Proyectos, 
  NuevoEscaneo, 
  DetalleProyecto, 
  Configuracion 
} from './pages';

// HashRouter (/medidor/#/proyectos/3): las rutas no dependen del servidor, así anda dentro de la web
// de AquaTech (GitHub Pages no tiene reescrituras) y al recargar cualquier pantalla.
function App() {
  return (
    <HashRouter>
      <AppProvider>
        <Layout>
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/escaneo" element={<NuevoEscaneo />} />
            <Route path="/proyectos" element={<Proyectos />} />
            <Route path="/proyectos/:id" element={<DetalleProyecto />} />
            <Route path="/configuracion" element={<Configuracion />} />
          </Routes>
        </Layout>
      </AppProvider>
    </HashRouter>
  );
}

export default App;
