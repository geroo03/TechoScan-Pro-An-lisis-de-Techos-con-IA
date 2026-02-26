import React from 'react';

const Stepper = ({ steps, currentStep, onStepClick }) => {
  return (
    <div className="flex items-center justify-between w-full">
      {steps.map((step, index) => {
        const isCompleted = index < currentStep;
        const isCurrent = index === currentStep;
        const isClickable = index <= currentStep;
        
        return (
          <React.Fragment key={step.id || index}>
            {/* Step circle */}
            <div 
              className={`
                flex flex-col items-center gap-2
                ${isClickable ? 'cursor-pointer' : 'cursor-not-allowed'}
              `}
              onClick={() => isClickable && onStepClick?.(index)}
            >
              <div 
                className={`
                  step-circle w-10 h-10 rounded-full flex items-center justify-center
                  font-semibold text-sm border-2
                  ${isCompleted 
                    ? 'bg-primary-600 border-primary-600 text-white' 
                    : isCurrent 
                      ? 'bg-primary-100 border-primary-600 text-primary-600 dark:bg-primary-900/30 dark:border-primary-400 dark:text-primary-400' 
                      : 'bg-slate-100 border-slate-300 text-slate-400 dark:bg-slate-700 dark:border-slate-600'
                  }
                `}
              >
                {isCompleted ? (
                  <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                ) : (
                  index + 1
                )}
              </div>
              
              <div className="text-center">
                <p className={`
                  text-xs font-medium
                  ${isCurrent || isCompleted 
                    ? 'text-primary-600 dark:text-primary-400' 
                    : 'text-slate-400'
                  }
                `}>
                  {step.title}
                </p>
                {step.subtitle && (
                  <p className="text-xs text-slate-400 dark:text-slate-500 hidden sm:block">
                    {step.subtitle}
                  </p>
                )}
              </div>
            </div>
            
            {/* Connector line */}
            {index < steps.length - 1 && (
              <div 
                className={`
                  step-connector flex-1 mx-2
                  ${isCompleted 
                    ? 'bg-primary-600' 
                    : 'bg-slate-300 dark:bg-slate-600'
                  }
                `}
              />
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
};

export default Stepper;
