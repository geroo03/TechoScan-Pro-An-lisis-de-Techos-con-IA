import React from 'react';

const estadoConfig = {
  pendiente: {
    label: 'Pendiente',
    color: 'bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400'
  },
  en_proceso: {
    label: 'En Proceso',
    color: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400'
  },
  completado: {
    label: 'Completado',
    color: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400'
  },
  cancelado: {
    label: 'Cancelado',
    color: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
  }
};

const StatusBadge = ({ estado, size = 'md', className = '' }) => {
  const config = estadoConfig[estado] || estadoConfig.pendiente;
  
  const sizes = {
    sm: 'px-2 py-0.5 text-xs',
    md: 'px-2.5 py-1 text-xs',
    lg: 'px-3 py-1.5 text-sm'
  };

  return (
    <span className={`
      inline-flex items-center rounded-full font-medium
      ${config.color} ${sizes[size]} ${className}
    `}>
      {config.label}
    </span>
  );
};

export default StatusBadge;
