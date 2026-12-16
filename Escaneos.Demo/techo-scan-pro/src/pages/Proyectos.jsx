import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { Card, Button, Input, Select, StatusBadge, Modal, Loading } from '../components';
import { formatearMoneda, formatearSuperficie, TIPOS_TECHO } from '../services/calculations';
import { ESTADOS } from '../services/estados';

// Iconos
const SearchIcon = ({ className }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
  </svg>
);

const PlusIcon = ({ className }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
  </svg>
);

const TrashIcon = ({ className }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
  </svg>
);

const EyeIcon = ({ className }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
  </svg>
);

const FolderIcon = ({ className }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
  </svg>
);

const GridIcon = ({ className }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
  </svg>
);

const ListIcon = ({ className }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 10h16M4 14h16M4 18h16" />
  </svg>
);

const Proyectos = () => {
  const { proyectos, eliminarProyecto, loading } = useApp();
  const [search, setSearch] = useState('');
  const [filtroEstado, setFiltroEstado] = useState('');
  const [vista, setVista] = useState('grid');
  const [modalEliminar, setModalEliminar] = useState(null);

  if (loading) {
    return <Loading text="Cargando proyectos..." />;
  }

  // Filtrar proyectos
  const proyectosFiltrados = proyectos.filter(p => {
    const matchSearch = !search || 
      (p.cliente?.nombre?.toLowerCase().includes(search.toLowerCase())) ||
      (p.ubicacion?.direccion?.toLowerCase().includes(search.toLowerCase()));
    const matchEstado = !filtroEstado || p.estado === filtroEstado;
    return matchSearch && matchEstado;
  });

  const handleEliminar = () => {
    if (modalEliminar) {
      eliminarProyecto(modalEliminar.id);
      setModalEliminar(null);
    }
  };

  const getTipoTechoNombre = (tipoId) => {
    const tipo = TIPOS_TECHO.find(t => t.id === tipoId);
    return tipo ? `${tipo.icono} ${tipo.nombre}` : tipoId;
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold text-slate-900 dark:text-white">
            Proyectos
          </h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">
            {proyectos.length} {proyectos.length === 1 ? 'proyecto' : 'proyectos'} en total
          </p>
        </div>
        
        <Link to="/escaneo">
          <Button icon={PlusIcon}>
            Nuevo Escaneo
          </Button>
        </Link>
      </div>

      {/* Filtros y búsqueda */}
      <Card padding="md">
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="flex-1">
            <Input
              placeholder="Buscar por cliente o dirección..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              icon={SearchIcon}
            />
          </div>
          
          <div className="flex gap-3">
            <Select
              value={filtroEstado}
              onChange={(e) => setFiltroEstado(e.target.value)}
              options={[
                { value: '', label: 'Todos los estados' },
                ...ESTADOS.map(e => ({ value: e.id, label: e.nombre }))
              ]}
              className="w-48"
            />
            
            {/* Vista toggle */}
            <div className="flex border border-slate-200 dark:border-slate-600 rounded-xl overflow-hidden">
              <button
                onClick={() => setVista('grid')}
                aria-label="Ver en tarjetas"
                aria-pressed={vista === 'grid'}
                className={`p-2.5 transition-colors ${
                  vista === 'grid' 
                    ? 'bg-primary-100 text-primary-600 dark:bg-primary-900/30 dark:text-primary-400' 
                    : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-300'
                }`}
              >
                <GridIcon className="w-5 h-5" />
              </button>
              <button
                onClick={() => setVista('list')}
                aria-label="Ver en lista"
                aria-pressed={vista === 'list'}
                className={`p-2.5 transition-colors ${
                  vista === 'list' 
                    ? 'bg-primary-100 text-primary-600 dark:bg-primary-900/30 dark:text-primary-400' 
                    : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-300'
                }`}
              >
                <ListIcon className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      </Card>

      {/* Lista de proyectos */}
      {proyectosFiltrados.length === 0 ? (
        <Card padding="lg">
          <div className="text-center py-12">
            <div className="w-20 h-20 mx-auto bg-slate-100 dark:bg-slate-700 rounded-full flex items-center justify-center mb-4">
              <FolderIcon className="w-10 h-10 text-slate-400" />
            </div>
            <h3 className="text-lg font-semibold text-slate-900 dark:text-white mb-2">
              {search || filtroEstado ? 'No se encontraron proyectos' : 'No hay proyectos'}
            </h3>
            <p className="text-slate-500 dark:text-slate-400 mb-6">
              {search || filtroEstado 
                ? 'Intenta con otros términos de búsqueda o filtros'
                : 'Crea tu primer escaneo para comenzar'
              }
            </p>
            {!search && !filtroEstado && (
              <Link to="/escaneo">
                <Button icon={PlusIcon}>
                  Crear primer escaneo
                </Button>
              </Link>
            )}
          </div>
        </Card>
      ) : vista === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
          {proyectosFiltrados.map((proyecto, index) => (
            <Card 
              key={proyecto.id} 
              padding="none" 
              hover 
              className="animate-slide-up overflow-hidden"
              style={{ animationDelay: `${index * 50}ms` }}
            >
              {/* Header con color según tipo */}
              <div className="h-2 bg-gradient-to-r from-primary-500 to-primary-700" />
              
              <div className="p-5">
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h3 className="font-semibold text-slate-900 dark:text-white">
                      {proyecto.cliente?.nombre || 'Sin cliente'}
                    </h3>
                    <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
                      {proyecto.ubicacion?.direccion || 'Sin dirección'}
                    </p>
                  </div>
                  <StatusBadge estado={proyecto.estado} />
                </div>
                
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-slate-500 dark:text-slate-400">Tipo de techo:</span>
                    <span className="text-slate-900 dark:text-white">
                      {getTipoTechoNombre(proyecto.techo?.tipo)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500 dark:text-slate-400">Superficie:</span>
                    <span className="text-slate-900 dark:text-white font-medium">
                      {formatearSuperficie(proyecto.superficie || 0)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500 dark:text-slate-400">Presupuesto:</span>
                    <span className="text-primary-600 dark:text-primary-400 font-semibold">
                      {formatearMoneda(proyecto.presupuesto?.total || 0)}
                    </span>
                  </div>
                </div>
                
                <div className="flex gap-2 mt-5 pt-4 border-t border-slate-100 dark:border-slate-700">
                  <Link to={`/proyectos/${proyecto.id}`} className="flex-1">
                    <Button variant="secondary" size="sm" fullWidth icon={EyeIcon}>
                      Ver detalles
                    </Button>
                  </Link>
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    onClick={() => setModalEliminar(proyecto)}
                    aria-label={`Eliminar el proyecto de ${proyecto.cliente?.nombre || 'cliente sin nombre'}`}
                    className="text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20"
                  >
                    <TrashIcon className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      ) : (
        <Card padding="none">
          <div className="divide-y divide-slate-100 dark:divide-slate-700">
            {proyectosFiltrados.map((proyecto, index) => (
              <div 
                key={proyecto.id}
                className="flex items-center justify-between p-4 hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors animate-slide-up"
                style={{ animationDelay: `${index * 30}ms` }}
              >
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-primary-100 dark:bg-primary-900/30 flex items-center justify-center">
                    <FolderIcon className="w-6 h-6 text-primary-600 dark:text-primary-400" />
                  </div>
                  <div>
                    <p className="font-medium text-slate-900 dark:text-white">
                      {proyecto.cliente?.nombre || 'Sin cliente'}
                    </p>
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                      {proyecto.ubicacion?.direccion || 'Sin dirección'}
                    </p>
                  </div>
                </div>
                
                <div className="hidden md:flex items-center gap-8">
                  <div className="text-right">
                    <p className="text-sm text-slate-500 dark:text-slate-400">Superficie</p>
                    <p className="font-medium text-slate-900 dark:text-white">
                      {formatearSuperficie(proyecto.superficie || 0)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm text-slate-500 dark:text-slate-400">Presupuesto</p>
                    <p className="font-medium text-primary-600 dark:text-primary-400">
                      {formatearMoneda(proyecto.presupuesto?.total || 0)}
                    </p>
                  </div>
                </div>
                
                <div className="flex items-center gap-3">
                  <StatusBadge estado={proyecto.estado} />
                  <Link to={`/proyectos/${proyecto.id}`}>
                    <Button variant="ghost" size="sm">
                      <EyeIcon className="w-4 h-4" />
                    </Button>
                  </Link>
                  <Button 
                    variant="ghost" 
                    size="sm"
                    onClick={() => setModalEliminar(proyecto)}
                    aria-label={`Eliminar el proyecto de ${proyecto.cliente?.nombre || 'cliente sin nombre'}`}
                    className="text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20"
                  >
                    <TrashIcon className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Modal eliminar */}
      <Modal
        isOpen={!!modalEliminar}
        onClose={() => setModalEliminar(null)}
        title="Eliminar Proyecto"
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalEliminar(null)}>
              Cancelar
            </Button>
            <Button variant="danger" onClick={handleEliminar}>
              Eliminar
            </Button>
          </>
        }
      >
        <div className="text-center py-4">
          <div className="w-16 h-16 mx-auto bg-red-100 dark:bg-red-900/30 rounded-full flex items-center justify-center mb-4">
            <TrashIcon className="w-8 h-8 text-red-500" />
          </div>
          <p className="text-slate-600 dark:text-slate-300">
            ¿Estás seguro de eliminar el proyecto de{' '}
            <strong>{modalEliminar?.cliente?.nombre || 'este cliente'}</strong>?
          </p>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-2">
            Esta acción no se puede deshacer.
          </p>
        </div>
      </Modal>
    </div>
  );
};

export default Proyectos;
