import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';

const CATEGORIES = ['Electrical', 'Water', 'Wi-Fi / Network', 'Washroom / Cleanliness', 'Furniture', 'Other'];

export default function SubmitComplaint() {
  const [f, setF] = useState({ title: '', category: CATEGORIES[0], location: '', description: '' });
  const [msg, setMsg] = useState('');
  const [done, setDone] = useState('');
  const nav = useNavigate();
  const change = (e) => setF({ ...f, [e.target.name]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    try {
      const { data } = await api.post('/complaints', f);
      setDone(data.complaint_code);
      setMsg('');
    } catch (err) {
      setMsg(err.response?.data?.message || 'Failed to submit');
    }
  };

  if (done)
    return (
      <div className="form-box">
        <h2>✅ Complaint Submitted</h2>
        <p>Your Complaint ID is:</p>
        <h1>{done}</h1>
        <button className="btn" onClick={() => nav('/my-complaints')}>Track My Complaints</button>
      </div>
    );

  return (
    <form className="form-box" onSubmit={submit}>
      <h2>Submit Complaint</h2>
      {msg && <p className="error">{msg}</p>}
      <input name="title" placeholder="Complaint title" value={f.title} onChange={change} required />
      <select name="category" value={f.category} onChange={change}>
        {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
      </select>
      <input name="location" placeholder="Location (e.g. Block A - Classroom 205)" value={f.location} onChange={change} required />
      <textarea name="description" rows="4" placeholder="Describe the problem" value={f.description} onChange={change} required />
      <button className="btn">Submit</button>
    </form>
  );
}