import { useId } from 'react';

export default function FilterTabs({ label, options, selected, onChange, action, children }) {
  const id = useId();

  function navigateTabs(event, index) {
    let nextIndex;
    if (event.key === 'ArrowRight') nextIndex = (index + 1) % options.length;
    if (event.key === 'ArrowLeft') nextIndex = (index - 1 + options.length) % options.length;
    if (event.key === 'Home') nextIndex = 0;
    if (event.key === 'End') nextIndex = options.length - 1;
    if (nextIndex === undefined) return;
    event.preventDefault();
    document.getElementById(`${id}-tab-${options[nextIndex].value}`)?.focus();
  }

  return (
    <>
      <div className="filter-toolbar">
        <div className="filter-tabs" role="tablist" aria-label={label}>
          {options.map(({ value, label: tabLabel }, index) => (
            <button
              key={value}
              type="button"
              role="tab"
              id={`${id}-tab-${value}`}
              aria-controls={`${id}-panel-${value}`}
              aria-selected={selected === value}
              tabIndex={selected === value ? 0 : -1}
              onClick={() => onChange(value)}
              onKeyDown={(event) => navigateTabs(event, index)}
            >
              {tabLabel}
            </button>
          ))}
        </div>
        {action}
      </div>
      {options.map(({ value }) => (
        <div
          key={value}
          id={`${id}-panel-${value}`}
          role="tabpanel"
          tabIndex={0}
          aria-labelledby={`${id}-tab-${value}`}
          hidden={selected !== value}
          className="space-y-4 rounded-lg focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-indigo-600"
        >
          {selected === value && children}
        </div>
      ))}
    </>
  );
}
