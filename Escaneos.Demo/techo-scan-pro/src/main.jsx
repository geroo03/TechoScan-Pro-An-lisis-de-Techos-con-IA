import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';
import { pedirAlmacenamientoPersistente, registrarServiceWorker } from './services/pwa';

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);

// App instalable: solo en el build (en desarrollo el service worker taparía los cambios)
if (import.meta.env.PROD) {
  window.addEventListener('load', () => {
    registrarServiceWorker();
    pedirAlmacenamientoPersistente();
  });
}
