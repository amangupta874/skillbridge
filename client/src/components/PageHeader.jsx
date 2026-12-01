export default function PageHeader({ title, description, action, eyebrow, className = '', tabIndex, titleTestId }) {
  return (
    <header className={`flex flex-wrap items-start justify-between gap-4 border-b border-line pb-5 ${className}`}>
      <div className="min-w-0">
        {eyebrow && <p className="mb-1 text-xs font-medium uppercase tracking-wider text-ink-muted">{eyebrow}</p>}
        <h1 className="page-title" tabIndex={tabIndex} data-testid={titleTestId}>{title}</h1>
        {description && <p className="page-description mt-2 max-w-3xl text-sm sm:text-base">{description}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </header>
  );
}
