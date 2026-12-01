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
    primary: 'bg-teal-soft text-white hover:bg-teal-hover focus-visible:outline-teal-soft disabled:bg-teal-pale disabled:text-ink-muted',
    secondary: 'bg-white text-ink border border-line hover:bg-paper-muted focus-visible:outline-ink-muted disabled:bg-paper-soft disabled:text-ink-muted',
    danger: 'bg-danger text-white hover:bg-red-800 focus-visible:outline-danger disabled:bg-red-100 disabled:text-ink-muted',
  };

  const sizeClasses = {
    sm: 'px-2.5 py-1.5 text-xs font-medium',
    md: 'px-4 py-2 text-sm font-medium',
    lg: 'px-5 py-2.5 text-base font-medium',
  };

  const isDisabled = disabled || loading;

  const buttonClass = `inline-flex min-h-10 items-center justify-center rounded-lg transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed ${variantClasses[variant] || variantClasses.primary} ${sizeClasses[size] || sizeClasses.md} ${className}`;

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

