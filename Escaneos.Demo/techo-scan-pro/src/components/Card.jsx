import React from 'react';

const Card = ({
  children,
  title,
  subtitle,
  icon: Icon,
  actions,
  className = '',
  padding = 'md',
  hover = false,
  onClick,
  ...props
}) => {
  const paddings = {
    none: '',
    sm: 'p-3',
    md: 'p-5',
    lg: 'p-6'
  };

  return (
    <div
      className={`
        bg-white dark:bg-slate-800 rounded-2xl border border-slate-200 dark:border-slate-700
        ${hover ? 'card-hover cursor-pointer' : ''}
        ${onClick ? 'cursor-pointer' : ''}
        ${className}
      `}
      onClick={onClick}
      {...props}
    >
      {(title || Icon || actions) && (
        <div className={`flex items-center justify-between ${paddings[padding]} border-b border-slate-100 dark:border-slate-700`}>
          <div className="flex items-center gap-3">
            {Icon && (
              <div className="p-2 bg-primary-100 dark:bg-primary-900/30 rounded-xl">
                <Icon className="w-5 h-5 text-primary-600 dark:text-primary-400" />
              </div>
            )}
            <div>
              {title && <h3 className="font-semibold text-slate-900 dark:text-white">{title}</h3>}
              {subtitle && <p className="text-sm text-slate-500 dark:text-slate-400">{subtitle}</p>}
            </div>
          </div>
          {actions && <div className="flex items-center gap-2">{actions}</div>}
        </div>
      )}
      
      <div className={paddings[padding]}>
        {children}
      </div>
    </div>
  );
};

export default Card;
