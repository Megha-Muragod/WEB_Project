import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';

export default function Register() {
  const [f, setF] = useState({ name: '', email: '', password: '' });
  const [msg, setMsg] = useState('');
  const nav = useNavigate();
  const change = (e) => setF({ ...f, [e.target.name]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    try {
      await api.post('/auth/register', f);
      nav('/login');
    } catch (err) {
      setMsg(err.response?.data?.message || 'Registration failed');
    }
  };

  return (
    <form className="form-box" onSubmit={submit}>
      <h2>Student Registration</h2>
      {msg && <p className="error">{msg}</p>}
      <input name="name" placeholder="Full name" value={f.name} onChange={change} required />
      <input name="email" type="email" placeholder="Email" value={f.email} onChange={change} required />
      <input name="password" type="password" placeholder="Password (min 6 chars)" value={f.password} onChange={change} required />
      <button className="btn">Register</button>
    </form>
  );
}