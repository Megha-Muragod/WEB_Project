import { useEffect, useState } from 'react';
import api from '../api';
import StatusBadge from '../components/StatusBadge';

function FeedbackForm({ id, onDone }) {
  const [rating, setRating] = useState(5);
  const [comments, setComments] = useState('');

  const send = async () => {
    try {
      await api.post('/feedback', { complaint_id: id, rating, comments });
      onDone();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed');
    }
  };

  return (
    <div className="feedback">
      <select value={rating} onChange={(e) => setRating(e.target.value)}>
        {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} ★</option>)}
      </select>
      <input placeholder="Your feedback" value={comments} onChange={(e) => setComments(e.target.value)} />
      <button className="btn-small" onClick={send}>Send</button>
    </div>
  );
}

export default function MyComplaints() {
  const [list, setList] = useState([]);
  const load = () => api.get('/complaints/my').then((r) => setList(r.data));
  useEffect(() => { load(); }, []);

  return (
    <div>
      <h2>My Complaints</h2>
      <div className="table-wrap">
        <table>
          <thead>
            <tr><th>ID</th><th>Title</th><th>Category</th><th>Location</th><th>Department</th><th>Status</th><th>Date</th><th>Feedback</th></tr>
          </thead>
          <tbody>
            {list.map((c) => (
              <tr key={c.id}>
                <td>{c.complaint_code}</td>
                <td>{c.title}</td>
                <td>{c.category}</td>
                <td>{c.location}</td>
                <td>{c.department || '-'}</td>
                <td><StatusBadge status={c.status} /></td>
                <td>{new Date(c.created_at).toLocaleDateString()}</td>
                <td>
                  {c.status === 'Resolved' && !c.has_feedback && <FeedbackForm id={c.id} onDone={load} />}
                  {c.has_feedback > 0 && 'Given ✔'}
                </td>
              </tr>
            ))}
            {!list.length && <tr><td colSpan="8">No complaints yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}