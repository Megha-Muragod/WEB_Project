import { useEffect, useState } from 'react';
import api from '../api';
import StatusBadge from '../components/StatusBadge';

function Row({ c, departments, reload }) {
  const [dept, setDept] = useState(c.department_id || '');

  const assign = async () => {
    try {
      await api.put(`/complaints/${c.id}/assign`, { department_id: dept });
      reload();
    } catch (err) { alert(err.response?.data?.message || 'Failed'); }
  };
  const setStatus = async (status) => {
    await api.put(`/complaints/${c.id}/status`, { status });
    reload();
  };

  return (
    <tr>
      <td>{c.complaint_code}</td>
      <td>{c.student_name}</td>
      <td>{c.title}<br /><small>{c.description}</small></td>
      <td>{c.category}</td>
      <td>{c.location}</td>
      <td><StatusBadge status={c.status} /></td>
      <td>
        <select value={dept} onChange={(e) => setDept(e.target.value)}>
          <option value="">Select</option>
          {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
        </select>
        <button className="btn-small" onClick={assign}>Assign</button>
      </td>
      <td>
        <select value={c.status} onChange={(e) => setStatus(e.target.value)}>
          {['Submitted', 'Assigned', 'In Progress', 'Resolved'].map((s) => <option key={s}>{s}</option>)}
        </select>
      </td>
    </tr>
  );
}

export default function AdminDashboard() {
  const [list, setList] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [stats, setStats] = useState(null);
  const [filter, setFilter] = useState('All');

  const load = () => {
    api.get('/complaints').then((r) => setList(r.data));
    api.get('/stats').then((r) => setStats(r.data));
  };
  useEffect(() => {
    load();
    api.get('/departments').then((r) => setDepartments(r.data));
  }, []);

  const shown = filter === 'All' ? list : list.filter((c) => c.status === filter);

  return (
    <div>
      <h2>Admin Dashboard</h2>
      {stats && (
        <div className="stats">
          <div className="stat"><b>{stats.total}</b>Total</div>
          <div className="stat"><b>{stats.pending}</b>Pending</div>
          <div className="stat"><b>{stats.in_progress}</b>In Progress</div>
          <div className="stat"><b>{stats.resolved}</b>Resolved</div>
          <div className="stat"><b>{stats.avg_rating}</b>Avg Rating</div>
        </div>
      )}
      <div className="filter">
        Filter:&nbsp;
        <select value={filter} onChange={(e) => setFilter(e.target.value)}>
          {['All', 'Submitted', 'Assigned', 'In Progress', 'Resolved'].map((s) => <option key={s}>{s}</option>)}
        </select>
      </div>
      <div className="table-wrap">
        <table>
          <thead>
            <tr><th>ID</th><th>Student</th><th>Complaint</th><th>Category</th><th>Location</th><th>Status</th><th>Assign Department</th><th>Update Status</th></tr>
          </thead>
          <tbody>
            {shown.map((c) => <Row key={c.id} c={c} departments={departments} reload={load} />)}
            {!shown.length && <tr><td colSpan="8">No complaints.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}