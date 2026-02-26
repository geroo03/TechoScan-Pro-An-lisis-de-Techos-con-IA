import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import Layout from './components/Layout';
import { 
  Dashboard, 
  Proyectos, 
  NuevoEscaneo, 
  DetalleProyecto, 
  Configuracion 
} from './pages';

function App() {
  return (
    <BrowserRouter>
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
    </BrowserRouter>
  );
}

export default App;
