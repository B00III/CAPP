import React from 'react';
import { Loader2 } from 'lucide-react';

/**
 * Reusable Button component matching CapstoneSysClient aesthetics
 * Variants: primary, secondary, danger, outline, ghost
 */
export const Button = ({
  children,
  variant = 'primary',
  size = 'md',
  isLoading = false,
  isDisabled = false,
  icon: Icon,
  fullWidth = false,
  className = '',
  onClick,
  type = 'button',
  ...props
}) => {
  const baseStyles = 'inline-flex items-center justify-center font-bold rounded-xl transition-all duration-300 relative overflow-hidden focus:outline-none focus:ring-4 focus:ring-red-500/20 disabled:opacity-60 disabled:cursor-not-allowed disabled:transform-none';

  const variants = {
    primary: 'bg-gradient-to-r from-red-500 via-red-600 to-red-700 hover:from-red-600 hover:via-red-700 hover:to-red-800 text-white shadow-lg shadow-red-500/30 hover:shadow-xl hover:shadow-red-600/40 transform hover:-translate-y-0.5 active:translate-y-0',
    secondary: 'bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-200 shadow-sm transform hover:-translate-y-0.5',
    outline: 'border-2 border-red-500 text-red-600 hover:bg-red-50/50 hover:border-red-600 font-bold transform hover:-translate-y-0.5',
    danger: 'bg-gradient-to-r from-red-600 to-red-800 hover:from-red-700 hover:to-red-900 text-white shadow-lg shadow-red-700/30 transform hover:-translate-y-0.5',
    ghost: 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/70',
  };

  const sizes = {
    sm: 'py-2 px-3 text-xs gap-1.5',
    md: 'py-3 px-5 text-sm gap-2',
    lg: 'py-3.5 px-6 text-base gap-2.5',
  };

  const widthStyle = fullWidth ? 'w-full' : '';

  return (
    <button
      type={type}
      disabled={isDisabled || isLoading}
      onClick={onClick}
      className={`${baseStyles} ${variants[variant] || variants.primary} ${sizes[size] || sizes.md} ${widthStyle} ${className}`}
      {...props}
    >
      {/* Shimmer accent effect for primary button */}
      {variant === 'primary' && (
        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full hover:translate-x-full transition-transform duration-1000"></div>
      )}

      {isLoading ? (
        <>
          <Loader2 className="w-4 h-4 animate-spin" />
          <span>Processing...</span>
        </>
      ) : (
        <>
          {Icon && <Icon className="w-4 h-4" />}
          <span>{children}</span>
        </>
      )}
    </button>
  );
};

export default Button;
