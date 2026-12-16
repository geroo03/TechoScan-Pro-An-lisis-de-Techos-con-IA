import React, { useId } from 'react';

const Input = ({
  label,
  type = 'text',
  placeholder,
  value,
  onChange,
  error,
  helperText,
  icon: Icon,
  disabled = false,
  required = false,
  className = '',
  inputClassName = '',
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
        {Icon && (
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <Icon className="h-5 w-5 text-slate-400" />
          </div>
        )}
        
        <input
          id={id}
          aria-describedby={ayudaId}
          aria-invalid={error ? true : undefined}
          type={type}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          disabled={disabled}
          required={required}
          className={`
            w-full rounded-xl border transition-all duration-200
            ${Icon ? 'pl-10' : 'pl-4'} pr-4 py-2.5
            ${error 
              ? 'border-red-500 focus:border-red-500 focus:ring-red-500/20' 
              : 'border-slate-300 dark:border-slate-600 focus:border-primary-500 focus:ring-primary-500/20'
            }
            bg-white dark:bg-slate-800
            text-slate-900 dark:text-white
            placeholder-slate-400 dark:placeholder-slate-500
            focus:outline-none focus:ring-4
            disabled:opacity-50 disabled:cursor-not-allowed
            ${inputClassName}
          `}
          {...props}
        />
      </div>
      
      {(error || helperText) && (
        <p id={ayudaId} className={`text-sm ${error ? 'text-red-500' : 'text-slate-500 dark:text-slate-400'}`}>
          {error || helperText}
        </p>
      )}
    </div>
  );
};

export default Input;
