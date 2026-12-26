import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { PUBLIC_LINKS } from '@/lib/constants';
import logo from '@/assets/images/logo.png';
import ThemeToggle from './ThemeToggle';

export default function Header() {
  const { user, isAdmin, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  useEffect(() => setOpen(false), [pathname]);

  return (
    <header className="site-header">
      <div className="container inner">
        <Link to="/" className="brand"><img src={logo} alt="kona" width="50" height="50" /> </Link>
        <nav className={`main-nav${open ? ' open' : ''}`} aria-label="Main">
          {PUBLIC_LINKS.map((l) => <NavLink key={l.to} to={l.to}>{l.label}</NavLink>)}
          {user && <NavLink to="/dashboard">Member</NavLink>}
          {isAdmin && <NavLink to="/admin">Admin</NavLink>}
        </nav>
        <ThemeToggle />
        {user ? <button className="btn sm" onClick={logout}>Log out</button> : <Link className="btn sm" to="/login">Log in</Link>}
        <button className="btn ghost sm burger" aria-label="Menu" aria-expanded={open} onClick={() => setOpen(!open)}>☰</button>
      </div>
    </header>
  );
}
