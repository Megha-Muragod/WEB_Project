import { useEffect, useState } from 'react';
import api from '../api';
import StatusBadge from '../components/StatusBadge';

export default function StaffDashboard() {
  const [list, setList] = useState([]);
  const load = () => api.get('/complaints/assigned').then((r) => setList(r.data));
  useEffect(() => { load(); }, []);

  const setStatus = async (id, status) => {
    await api.put(`/complaints/${id}/status`, { status });
    load();
  };

  return (
    <div>
      <h2>Staff Dashboard – Assigned Complaints</h2>
      <div className="table-wrap">
        <table>
          <thead>
            <tr><th>ID</th><th>Student</th><th>Complaint</th><th>Location</th><th>Status</th><th>Update</th></tr>
          </thead>
          <tbody>
            {list.map((c) => (
              <tr key={c.id}>
                <td>{c.complaint_code}</td>
                <td>{c.student_name}</td>
                <td>{c.title}<br /><small>{c.description}</small></td>
                <td>{c.location}</td>
                <td><StatusBadge status={c.status} /></td>
                <td>
                  <select value={c.status} onChange={(e) => setStatus(c.id, e.target.value)}>
                    {['Assigned', 'In Progress', 'Resolved'].map((s) => <option key={s}>{s}</option>)}
                  </select>
                </td>
              </tr>
            ))}
            {!list.length && <tr><td colSpan="6">No complaints assigned to your department.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}