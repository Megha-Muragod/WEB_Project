import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api';
import { useAuth } from '../AuthContext';

export default function StudentDashboard() {
  const { user } = useAuth();
  const [list, setList] = useState([]);

  useEffect(() => { api.get('/complaints/my').then((r) => setList(r.data)); }, []);

  const count = (s) => list.filter((c) => c.status === s).length;

  return (
    <div>
      <h2>Welcome, {user.name}</h2>
      <div className="stats">
        <div className="stat"><b>{list.length}</b>Total</div>
        <div className="stat"><b>{count('Submitted') + count('Assigned')}</b>Pending</div>
        <div className="stat"><b>{count('In Progress')}</b>In Progress</div>
        <div className="stat"><b>{count('Resolved')}</b>Resolved</div>
      </div>
      <div className="hero-btns">
        <Link className="btn" to="/submit">Submit New Complaint</Link>
        <Link className="btn outline" to="/my-complaints">View My Complaints</Link>
      </div>
    </div>
  );
}