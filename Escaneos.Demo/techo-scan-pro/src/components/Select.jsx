import React, { useId } from 'react';

const Select = ({
  label,
  options = [],
  value,
  onChange,
  placeholder = 'Seleccionar...',
  error,
  helperText,
  disabled = false,
  required = false,
  className = '',
  ...props
}) => {
  // La etiqueta y la ayuda quedan vinculadas al campo (lectores de pantalla y toque en la etiqueta)
  const autoId = useId();
  const id = props.id || autoId;
  const ayudaId = error || helperText ? `${id}-ayuda` : undefined;
  return (
    <div className={`space-y-1 ${className}`}>
      {label && (
        <label htmlFor={id} className="block text-sm font-medium text-slate-700 dark:text-slate-300">
          {label}
          {required && <span className="text-red-500 ml-1">*</span>}
        </label>
      )}
      
      <div className="relative">
        <select
          id={id}
          aria-describedby={ayudaId}
          aria-invalid={error ? true : undefined}
          value={value}
          onChange={onChange}
          disabled={disabled}
          required={required}
          className={`
            w-full rounded-xl border transition-all duration-200
            pl-4 pr-10 py-2.5 appearance-none cursor-pointer
            ${error 
              ? 'border-red-500 focus:border-red-500 focus:ring-red-500/20' 
              : 'border-slate-300 dark:border-slate-600 focus:border-primary-500 focus:ring-primary-500/20'
            }
            bg-white dark:bg-slate-800
            text-slate-900 dark:text-white
            focus:outline-none focus:ring-4
            disabled:opacity-50 disabled:cursor-not-allowed
          `}
          {...props}
        >
          {/* Si una opción ya usa el valor vacío (ej.: "Todos los estados"), no se agrega el placeholder */}
          {placeholder && !options.some((o) => o.value === '') && <option value="" disabled>{placeholder}</option>}
          {options.map((option) => (
            <option key={option.value || option.id} value={option.value || option.id}>
              {option.label || option.nombre}
            </option>
          ))}
        </select>
        
        <div className="absolute inset-y-0 right-0 flex items-center pr-3 pointer-events-none">
          <svg className="h-5 w-5 text-slate-400" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
          </svg>
        </div>
      </div>
      
      {(error || helperText) && (
        <p id={ayudaId} className={`text-sm ${error ? 'text-red-500' : 'text-slate-500 dark:text-slate-400'}`}>
          {error || helperText}
        </p>
      )}
    </div>
  );
};

export default Select;
