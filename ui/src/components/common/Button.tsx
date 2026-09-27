import React from 'react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'danger' | 'ghost';
  size?: 'sm' | 'md' | 'lg';
  icon?: React.ReactNode;
  isLoading?: boolean;
}

export const Button: React.FC<ButtonProps> = ({
  children,
  variant = 'primary',
  size = 'md',
  icon,
  isLoading = false,
  className = '',
  disabled,
  ...props
}) => {
  let variantStyles = 'bg-emerald-600 text-white hover:bg-emerald-700 active:bg-emerald-800 shadow-sm border border-transparent';
  if (variant === 'secondary') {
    variantStyles = 'bg-gray-100 text-gray-800 hover:bg-gray-200 border border-gray-200';
  } else if (variant === 'outline') {
    variantStyles = 'bg-white text-gray-700 hover:bg-gray-50 border border-gray-300';
  } else if (variant === 'danger') {
    variantStyles = 'bg-red-600 text-white hover:bg-red-700 border border-transparent shadow-sm';
  } else if (variant === 'ghost') {
    variantStyles = 'bg-transparent text-gray-600 hover:bg-gray-100 hover:text-gray-900 border border-transparent';
  }

  let sizeStyles = 'px-4 py-2 text-sm rounded-xl gap-2 font-medium';
  if (size === 'sm') {
    sizeStyles = 'px-3 py-1.5 text-xs rounded-lg gap-1.5 font-medium';
  } else if (size === 'lg') {
    sizeStyles = 'px-5 py-2.5 text-base rounded-xl gap-2.5 font-semibold';
  }

  return (
    <button
      className={`inline-flex items-center justify-center transition-colors focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:ring-offset-1 disabled:opacity-50 disabled:cursor-not-allowed ${variantStyles} ${sizeStyles} ${className}`}
      disabled={disabled || isLoading}
      {...props}
    >
      {isLoading ? (
        <svg className="animate-spin h-4 w-4 text-current" viewBox="0 0 24 24" fill="none">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
          <path
            className="opacity-75"
            fill="currentColor"
            d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
          />
        </svg>
      ) : (
        icon
      )}
      <span>{children}</span>
    </button>
  );
};
