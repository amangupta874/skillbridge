export default function Avatar({ name = '', className = '' }) {
  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0])
    .join('')
    .toUpperCase();
  return (
    <span className={`avatar ${className}`} aria-hidden="true">
      {initials || 'U'}
    </span>
  );
}
