import Icon from './Icon.jsx';

export default function PageHeader({ title, description, icon, action, back }) {
  return (
    <header className="page-header">
      {back && <div className="page-header-back">{back}</div>}
      <div className="page-header-content">
        <div className="page-header-title">
          {icon && (
            <span className="page-header-icon">
              <Icon name={icon} />
            </span>
          )}
          <div>
            <h1 className="page-heading" tabIndex={-1}>
              {title}
            </h1>
            {description && <p className="page-description">{description}</p>}
          </div>
        </div>
        {action}
      </div>
    </header>
  );
}
