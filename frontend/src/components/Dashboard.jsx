import { useCallback, useEffect, useState } from 'react';
import { apiFetch } from '../api.js';

// Student list with pagination. CRUD forms and the filter bar land in the
// next milestone; this screen proves login + authenticated list end to end.
export default function Dashboard({ user, onLogout }) {
  const [students, setStudents] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, pages: 0 });
  const [page, setPage] = useState(1);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async (targetPage) => {
    setLoading(true);
    setError('');
    try {
      const data = await apiFetch(`/api/students?page=${targetPage}&limit=10`);
      setStudents(data.students);
      setPagination(data.pagination);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load(page);
  }, [page, load]);

  return (
    <div className="page">
      <header className="topbar">
        <h1>Student Management System</h1>
        <div className="who">
          <span>
            {user.name} <span className={`badge badge-${user.role}`}>{user.role}</span>
          </span>
          <button type="button" className="secondary" onClick={onLogout}>
            Log out
          </button>
        </div>
      </header>

      <section className="card">
        <div className="list-head">
          <h2>Students</h2>
          <span className="muted">{pagination.total} total</span>
        </div>
        {error && <p className="error" role="alert">{error}</p>}
        {loading ? (
          <p className="muted">Loading students...</p>
        ) : students.length === 0 ? (
          <p className="muted">No students yet.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Age</th>
                <th>Marks</th>
                <th>City</th>
                <th>Department</th>
              </tr>
            </thead>
            <tbody>
              {students.map((s) => (
                <tr key={s.id}>
                  <td>{s.name}</td>
                  <td>{s.email}</td>
                  <td>{s.age}</td>
                  <td>{s.marks}</td>
                  <td>{s.city}</td>
                  <td>{s.department}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <div className="pager">
          <button type="button" className="secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>
            Previous
          </button>
          <span className="muted">
            Page {pagination.page} of {Math.max(pagination.pages, 1)}
          </span>
          <button
            type="button"
            className="secondary"
            disabled={page >= pagination.pages}
            onClick={() => setPage(page + 1)}
          >
            Next
          </button>
        </div>
      </section>
    </div>
  );
}
