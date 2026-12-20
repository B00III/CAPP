import React, { useState } from 'react';
import { AlertCircle, Eye, EyeOff } from 'lucide-react';

/**
 * Reusable Form Input component matching Capstone focus rings & error styling
 */
export const Input = ({
  label,
  type = 'text',
  id,
  name,
  value,
  onChange,
  placeholder,
  error,
  icon: Icon,
  required = false,
  isDisabled = false,
  className = '',
  ...props
}) => {
  const [showPassword, setShowPassword] = useState(false);
  const [capsLockOn, setCapsLockOn] = useState(false);

  const isPassword = type === 'password';
  const inputType = isPassword ? (showPassword ? 'text' : 'password') : type;

  const handleKeyDown = (e) => {
    if (isPassword && e.getModifierState) {
      setCapsLockOn(e.getModifierState('CapsLock'));
    }
  };

  return (
    <div className={`space-y-1.5 ${className}`}>
      {label && (
        <label htmlFor={id || name} className="block text-sm font-bold text-slate-800 tracking-wide">
          {label} {required && <span className="text-red-500">*</span>}
        </label>
      )}

      <div className="relative group">
        {Icon && (
          <Icon className="absolute left-4 top-1/2 transform -translate-y-1/2 w-5 h-5 text-slate-400 group-focus-within:text-red-500 transition-colors duration-200 z-10" />
        )}

        <input
          type={inputType}
          id={id || name}
          name={name}
          value={value}
          onChange={onChange}
          onKeyDown={handleKeyDown}
          onKeyUp={handleKeyDown}
          placeholder={placeholder}
          disabled={isDisabled}
          required={required}
          className={`w-full ${Icon ? 'pl-12' : 'pl-4'} ${isPassword ? 'pr-12' : 'pr-4'} py-3.5 bg-slate-50/50 border-2 ${
            error ? 'border-red-400 focus:border-red-600' : 'border-slate-200 focus:border-red-500'
          } rounded-xl focus:outline-none focus:ring-4 focus:ring-red-500/10 focus:bg-white transition-all duration-300 text-slate-900 placeholder-slate-400 font-medium shadow-sm hover:border-slate-300 disabled:opacity-50`}
          {...props}
        />

        {isPassword && (
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="absolute right-4 top-1/2 transform -translate-y-1/2 text-slate-400 hover:text-red-500 transition-all duration-200 p-1 rounded-lg hover:bg-red-50 z-10"
          >
            {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        )}
      </div>

      {capsLockOn && isPassword && (
        <p className="text-xs font-semibold text-amber-600 flex items-center gap-1 mt-1">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-500"></span> Caps Lock is ON
        </p>
      )}

      {error && (
        <p className="text-xs font-semibold text-red-600 flex items-center gap-1 mt-1">
          <AlertCircle className="w-3.5 h-3.5" />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
};

export default Input;
