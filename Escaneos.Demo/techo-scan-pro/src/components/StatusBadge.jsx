import React from 'react';

// Estados del presupuesto (services/estados.js)
const estadoConfig = {
  borrador: {
    label: 'Borrador',
    color: 'bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-200'
  },
  enviado: {
    label: 'Enviado',
    color: 'bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400'
  },
  aceptado: {
    label: 'Aceptado',
    color: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400'
  },
  rechazado: {
    label: 'Rechazado',
    color: 'bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400'
  }
};

const StatusBadge = ({ estado, size = 'md', className = '' }) => {
  const config = estadoConfig[estado] || estadoConfig.borrador;
  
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
