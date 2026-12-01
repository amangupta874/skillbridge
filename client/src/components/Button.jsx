import { Link } from 'react-router-dom';
import Spinner from './Spinner.jsx';

export default function Button({
  children,
  type = 'button',
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  className = '',
  onClick,
  to,
  ...props
}) {
  const variantClasses = {
    primary: 'bg-forest text-white hover:bg-indigo-800 focus-visible:outline-indigo-600 disabled:bg-indigo-100 disabled:text-slate-700',
    secondary: 'bg-paper text-ink border border-line hover:bg-slate-100 focus-visible:outline-slate-500 disabled:bg-slate-100 disabled:text-slate-700',
    highlight: 'bg-lime text-ink hover:bg-lime-bright focus-visible:outline-lime',
    inverse: 'border border-on-forest-line bg-on-forest text-white hover:bg-on-forest-hover focus-visible:outline-lime',
    danger: 'bg-red-600 text-white hover:bg-red-700 focus-visible:outline-red-600 disabled:bg-red-100 disabled:text-slate-700',
  };

  const sizeClasses = {
    sm: 'min-h-8 px-2.5 py-1.5 text-xs font-bold',
    md: 'min-h-10 px-4 py-2 text-sm font-bold',
    lg: 'min-h-12 px-5 py-2.5 text-base font-bold',
  };

  const isDisabled = disabled || loading;

  const buttonClass = `inline-flex items-center justify-center rounded-[.625rem] transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed ${variantClasses[variant] || variantClasses.primary} ${sizeClasses[size] || sizeClasses.md} ${className}`;

  if (to) return <Link to={to} className={buttonClass} onClick={onClick} {...props}>{children}</Link>;

  return (
    <button
      type={type}
      disabled={isDisabled}
      aria-busy={loading || undefined}
      onClick={(event) => {
        if (props['aria-haspopup'] === 'dialog') event.currentTarget.focus();
        onClick?.(event);
      }}
      className={buttonClass}
      {...props}
    >
      {loading && <Spinner size="sm" className="mr-2 text-current" />}
      {children}
    </button>
  );
}

