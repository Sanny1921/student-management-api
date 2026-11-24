import { useCallback, useEffect, useState } from 'react';
import { apiFetch } from '../api.js';
import FilterBar from './FilterBar.jsx';
import StudentForm from './StudentForm.jsx';
import StudentTable from './StudentTable.jsx';

const EMPTY_FILTERS = { city: '', department: '', marksGt: '', ageMin: '', ageMax: '', sort: '' };

// Student list with filters, sorting, pagination, and (for admins) full CRUD.
export default function Dashboard({ user, onLogout }) {
  const isAdmin = user.role === 'admin';
  const [students, setStudents] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, limit: 10, total: 0, pages: 0 });
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [showAdd, setShowAdd] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const load = useCallback(async (targetPage, activeFilters) => {
    setLoading(true);
    setError('');
    const params = new URLSearchParams({ page: String(targetPage), limit: '10' });
    for (const [key, value] of Object.entries(activeFilters)) {
      if (value !== '' && value !== undefined) params.set(key, value);
    }
    try {
      const data = await apiFetch(`/api/students?${params}`);
      setStudents(data.students);
      setPagination(data.pagination);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load(page, filters);
  }, [page, filters, load]);

  function applyFilters(next) {
    setPage(1);
    setFilters(next);
  }

  async function handleDelete(student) {
    if (!window.confirm(`Delete ${student.name}? This cannot be undone.`)) return;
    setDeletingId(student.id);
    setError('');
    try {
      await apiFetch(`/api/students/${student.id}`, { method: 'DELETE' });
      load(page, filters);
    } catch (err) {
      setError(err.message);
    } finally {
      setDeletingId(null);
    }
  }

  function closeForm() {
    setShowAdd(false);
    setEditing(null);
    load(page, filters);
  }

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
          <div className="list-head-right">
            <span className="muted">{pagination.total} total</span>
            {isAdmin && !showAdd && !editing && (
              <button type="button" onClick={() => setShowAdd(true)}>
                Add student
              </button>
            )}
          </div>
        </div>

        <FilterBar initial={filters} onApply={applyFilters} />

        {error && <p className="error" role="alert">{error}</p>}

        {showAdd && <StudentForm onDone={closeForm} onCancel={() => setShowAdd(false)} />}
        {editing && <StudentForm student={editing} onDone={closeForm} onCancel={() => setEditing(null)} />}

        {loading ? (
          <p className="muted">Loading students...</p>
        ) : students.length === 0 ? (
          <p className="muted">No students match.</p>
        ) : (
          <StudentTable
            students={students}
            isAdmin={isAdmin}
            onEdit={(s) => { setShowAdd(false); setEditing(s); }}
            onDelete={handleDelete}
            deletingId={deletingId}
          />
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
