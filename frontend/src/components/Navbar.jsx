import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  const out = () => { logout(); nav('/login'); };

  return (
    <nav className="navbar">
      <Link to="/" className="brand">🏫 Smart Campus</Link>
      <div className="links">
        {!user && <><Link to="/login">Login</Link><Link to="/register">Register</Link></>}
        {user?.role === 'student' && <>
          <Link to="/student">Dashboard</Link>
          <Link to="/submit">New Complaint</Link>
          <Link to="/my-complaints">My Complaints</Link>
        </>}
        {user?.role === 'admin' && <Link to="/admin">Admin Dashboard</Link>}
        {user?.role === 'staff' && <Link to="/staff">Staff Dashboard</Link>}
        {user && <button className="btn-small" onClick={out}>Logout ({user.name})</button>}
      </div>
    </nav>
  );
}