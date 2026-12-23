import { Link } from 'react-router-dom';

export default function Home() {
  return (
    <div className="hero">
      <h1>Smart Campus Complaint Management System</h1>
      <p>Report campus problems online, track their progress and give feedback — all in one place.</p>
      <div className="hero-btns">
        <Link className="btn" to="/register">Student Register</Link>
        <Link className="btn outline" to="/login">Login</Link>
      </div>
      <div className="steps">
        <div className="card">1. Submit a complaint</div>
        <div className="card">2. Admin assigns department</div>
        <div className="card">3. Staff resolves it</div>
        <div className="card">4. Track status & give feedback</div>
      </div>
    </div>
  );
}