import { Link } from 'react-router-dom';

export default function Brand({ className = '', onClick }) {
  return (
    <Link to="/" className={`brand ${className}`} onClick={onClick}>
      <img src={`${import.meta.env.BASE_URL}favicon.svg`} width="40" height="40" alt="" />
      <span>SkillBridge</span>
    </Link>
  );
}
