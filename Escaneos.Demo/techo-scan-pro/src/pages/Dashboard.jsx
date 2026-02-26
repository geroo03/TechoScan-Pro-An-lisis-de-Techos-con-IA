import React from 'react';
import { Link } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { Card, Button, StatusBadge, Loading } from '../components';
import { formatearMoneda, formatearSuperficie } from '../services/calculations';

// Iconos
const PlusIcon = ({ className }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
  </svg>
);

const ChartIcon = ({ className }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
  </svg>
);

const FolderIcon = ({ className }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
  </svg>
);

const AreaIcon = ({ className }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 5a1 1 0 011-1h14a1 1 0 011 1v2a1 1 0 01-1 1H5a1 1 0 01-1-1V5zM4 13a1 1 0 011-1h6a1 1 0 011 1v6a1 1 0 01-1 1H5a1 1 0 01-1-1v-6zM16 13a1 1 0 011-1h2a1 1 0 011 1v6a1 1 0 01-1 1h-2a1 1 0 01-1-1v-6z" />
  </svg>
);

const MoneyIcon = ({ className }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
  </svg>
);

const ClockIcon = ({ className }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
  </svg>
);

const CheckIcon = ({ className }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
  </svg>
);

const ArrowRightIcon = ({ className }) => (
  <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 8l4 4m0 0l-4 4m4-4H3" />
  </svg>
);

const Dashboard = () => {
  const { proyectos, loading, obtenerEstadisticas, exportarCSV } = useApp();

  if (loading) {
    return <Loading text="Cargando dashboard..." />;
  }

  const stats = obtenerEstadisticas();
  const proyectosRecientes = proyectos.slice(0, 5);

  const statsCards = [
    {
      title: 'Total Proyectos',
      value: stats.totalProyectos,
      icon: FolderIcon,
      color: 'bg-primary-500',
      textColor: 'text-primary-600 dark:text-primary-400'
    },
    {
      title: 'Superficie Total',
      value: formatearSuperficie(stats.superficieTotal),
      icon: AreaIcon,
      color: 'bg-emerald-500',
      textColor: 'text-emerald-600 dark:text-emerald-400'
    },
    {
      title: 'Presupuesto Total',
      value: formatearMoneda(stats.presupuestoTotal),
      icon: MoneyIcon,
      color: 'bg-amber-500',
      textColor: 'text-amber-600 dark:text-amber-400'
    },
    {
      title: 'Completados',
      value: stats.proyectosCompletados,
      icon: CheckIcon,
      color: 'bg-violet-500',
      textColor: 'text-violet-600 dark:text-violet-400'
    }
  ];

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl lg:text-3xl font-bold text-slate-900 dark:text-white">
            Dashboard
          </h1>
          <p className="text-slate-500 dark:text-slate-400 mt-1">
            Bienvenido a TechoScan Pro - Sistema de Impermeabilización
          </p>
        </div>
        
        <div className="flex gap-3">
          <Button variant="secondary" onClick={exportarCSV}>
            Exportar CSV
          </Button>
          <Link to="/escaneo">
            <Button icon={PlusIcon}>
              Nuevo Escaneo
            </Button>
          </Link>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6">
        {statsCards.map((stat, index) => (
          <Card key={index} padding="lg" hover className="animate-slide-up" style={{ animationDelay: `${index * 100}ms` }}>
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
                  {stat.title}
                </p>
                <p className={`text-2xl font-bold mt-1 ${stat.textColor}`}>
                  {stat.value}
                </p>
              </div>
              <div className={`p-3 rounded-xl ${stat.color}`}>
                <stat.icon className="w-6 h-6 text-white" />
              </div>
            </div>
          </Card>
        ))}
      </div>

      {/* Estado de proyectos */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card title="Estado de Proyectos" icon={ChartIcon} className="lg:col-span-1">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-amber-500" />
                <span className="text-sm text-slate-600 dark:text-slate-300">Pendientes</span>
              </div>
              <span className="font-semibold text-slate-900 dark:text-white">
                {stats.proyectosPendientes}
              </span>
            </div>
            
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-blue-500" />
                <span className="text-sm text-slate-600 dark:text-slate-300">En Proceso</span>
              </div>
              <span className="font-semibold text-slate-900 dark:text-white">
                {stats.proyectosEnProceso}
              </span>
            </div>
            
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-emerald-500" />
                <span className="text-sm text-slate-600 dark:text-slate-300">Completados</span>
              </div>
              <span className="font-semibold text-slate-900 dark:text-white">
                {stats.proyectosCompletados}
              </span>
            </div>

            {/* Progress bar visual */}
            {stats.totalProyectos > 0 && (
              <div className="mt-4 pt-4 border-t border-slate-100 dark:border-slate-700">
                <div className="h-3 rounded-full bg-slate-100 dark:bg-slate-700 overflow-hidden flex">
                  <div 
                    className="h-full bg-emerald-500" 
                    style={{ width: `${(stats.proyectosCompletados / stats.totalProyectos) * 100}%` }}
                  />
                  <div 
                    className="h-full bg-blue-500" 
                    style={{ width: `${(stats.proyectosEnProceso / stats.totalProyectos) * 100}%` }}
                  />
                  <div 
                    className="h-full bg-amber-500" 
                    style={{ width: `${(stats.proyectosPendientes / stats.totalProyectos) * 100}%` }}
                  />
                </div>
              </div>
            )}
          </div>
        </Card>

        {/* Proyectos recientes */}
        <Card 
          title="Proyectos Recientes" 
          icon={ClockIcon}
          className="lg:col-span-2"
          actions={
            proyectos.length > 0 && (
              <Link to="/proyectos">
                <Button variant="ghost" size="sm" icon={ArrowRightIcon} iconPosition="right">
                  Ver todos
                </Button>
              </Link>
            )
          }
        >
          {proyectosRecientes.length === 0 ? (
            <div className="text-center py-8">
              <div className="w-16 h-16 mx-auto bg-slate-100 dark:bg-slate-700 rounded-full flex items-center justify-center mb-4">
                <FolderIcon className="w-8 h-8 text-slate-400" />
              </div>
              <p className="text-slate-500 dark:text-slate-400 mb-4">
                No hay proyectos todavía
              </p>
              <Link to="/escaneo">
                <Button size="sm" icon={PlusIcon}>
                  Crear primer escaneo
                </Button>
              </Link>
            </div>
          ) : (
            <div className="space-y-3">
              {proyectosRecientes.map((proyecto) => (
                <Link 
                  key={proyecto.id}
                  to={`/proyectos/${proyecto.id}`}
                  className="flex items-center justify-between p-3 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors group"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-lg bg-primary-100 dark:bg-primary-900/30 flex items-center justify-center">
                      <AreaIcon className="w-5 h-5 text-primary-600 dark:text-primary-400" />
                    </div>
                    <div>
                      <p className="font-medium text-slate-900 dark:text-white group-hover:text-primary-600 dark:group-hover:text-primary-400 transition-colors">
                        {proyecto.cliente?.nombre || 'Sin cliente'}
                      </p>
                      <p className="text-sm text-slate-500 dark:text-slate-400">
                        {proyecto.ubicacion?.direccion || 'Sin dirección'} • {formatearSuperficie(proyecto.superficie || 0)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <StatusBadge estado={proyecto.estado} />
                    <ArrowRightIcon className="w-4 h-4 text-slate-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </Card>
      </div>

      {/* CTA para nuevo escaneo */}
      <Card padding="lg" className="bg-gradient-to-r from-primary-600 to-primary-800 border-0">
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div className="text-white">
            <h3 className="text-xl font-bold">¿Listo para escanear un techo?</h3>
            <p className="text-primary-100 mt-1">
              Utiliza nuestra IA para analizar, calcular y generar presupuestos automáticos.
            </p>
          </div>
          <Link to="/escaneo">
            <Button 
              variant="secondary" 
              size="lg"
              className="bg-white text-primary-600 hover:bg-primary-50"
            >
              Iniciar Escaneo
            </Button>
          </Link>
        </div>
      </Card>
    </div>
  );
};

export default Dashboard;
