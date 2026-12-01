import Button from './Button.jsx';

export default function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
  actionTo,
  className = '',
  heading: Heading = 'h2',
}) {
  return (
    <div
      className={`rounded-xl border border-dashed border-slate-300 bg-paper px-5 py-8 text-center ${className}`}
    >
      <Heading className="text-base font-semibold text-slate-800">{title}</Heading>
      {description && (
        <p className="mt-1 text-sm text-slate-700 max-w-md mx-auto">
          {description}
        </p>
      )}
      {actionLabel && (onAction || actionTo) && (
        <div className="mt-4">
          <Button variant="secondary" size="sm" onClick={onAction} to={actionTo}>
            {actionLabel}
          </Button>
        </div>
      )}
    </div>
  );
}

