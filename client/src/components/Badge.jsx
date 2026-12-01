export default function Badge({
  children,
  variant,
  size = 'md',
  className = '',
}) {
  // Normalize string for case-insensitive lookup
  const normalized = (variant || children || '').toString().toUpperCase();

  const colorStyles = {
    // Status colours
    PENDING: 'bg-warning-bg text-warning border-amber-200',
    ACCEPTED: 'bg-success-bg text-success border-emerald-200',
    OPEN: 'bg-success-bg text-success border-emerald-200',
    REJECTED: 'bg-danger-bg text-danger border-red-200',
    WITHDRAWN: 'bg-paper-soft text-ink-muted border-line',
    CANCELLED: 'bg-paper-soft text-ink-muted border-line',
    DRAFT: 'bg-paper-soft text-ink-muted border-line',
    ARCHIVED: 'bg-paper-soft text-ink-muted border-line',
    IN_PROGRESS: 'bg-info-bg text-info border-blue-200',
    COMPLETED: 'bg-teal-pale text-teal-strong border-teal-300',

    // Skill level colours
    BEGINNER: 'bg-paper-soft text-ink-muted border-line',
    INTERMEDIATE: 'bg-info-bg text-info border-blue-200',
    ADVANCED: 'bg-teal-pale text-teal-strong border-teal-300',
    EXPERT: 'bg-success-bg text-success border-emerald-200 font-semibold',

    // Generic defaults
    INFO: 'bg-info-bg text-info border-blue-200',
    DEFAULT: 'bg-paper-soft text-ink-muted border-line',
  };

  const sizeStyles = {
    sm: 'px-1.5 py-0.5 text-xs',
    md: 'px-2.5 py-0.5 text-xs',
    lg: 'px-3 py-1 text-sm',
  };

  const style = colorStyles[normalized] || colorStyles.DEFAULT;
  const sizeStyle = sizeStyles[size] || sizeStyles.md;

  return (
    <span
      className={`inline-flex items-center rounded border font-medium ${style} ${sizeStyle} ${className}`}
    >
      {children}
    </span>
  );
}

