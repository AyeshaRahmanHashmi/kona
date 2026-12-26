import { NavLink } from 'react-router-dom';

export default function SubNav({ links }) {
  return (
    <nav className="sub-nav" aria-label="Section">
      {links.map((l) => <NavLink key={l.to} to={l.to} end={l.end}>{l.label}</NavLink>)}
    </nav>
  );
}
