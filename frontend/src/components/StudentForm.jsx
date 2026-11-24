import { useState } from 'react';
import { apiFetch } from '../api.js';

const EMPTY = { name: '', email: '', age: '', marks: '', city: '', department: '' };

// Add/edit form for one student. Admin only (the button to open it is hidden
// for students). On success it calls back so the list can reload.
export default function StudentForm({ student, onDone, onCancel }) {
  const isEdit = !!student;
  const [values, setValues] = useState(
    isEdit
      ? { name: student.name, email: student.email, age: String(student.age), marks: String(student.marks), city: student.city, department: student.department }
      : EMPTY
  );
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  function update(key, value) {
    setValues((v) => ({ ...v, [key]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError('');
    setBusy(true);
    const body = {
      name: values.name,
      email: values.email,
      age: values.age === '' ? undefined : Number(values.age),
      marks: values.marks === '' ? undefined : Number(values.marks),
      city: values.city,
      department: values.department,
    };
    try {
      if (isEdit) {
        await apiFetch(`/api/students/${student.id}`, { method: 'PUT', body });
      } else {
        await apiFetch('/api/students', { method: 'POST', body });
      }
      onDone();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="card student-form" onSubmit={handleSubmit}>
      <h2>{isEdit ? `Edit ${student.name}` : 'Add student'}</h2>
      <div className="form-grid">
        <label>
          Name
          <input aria-label="Student name" value={values.name} onChange={(e) => update('name', e.target.value)} required />
        </label>
        <label>
          Email
          <input aria-label="Student email" type="email" value={values.email} onChange={(e) => update('email', e.target.value)} required />
        </label>
        <label>
          Age
          <input aria-label="Student age" type="number" min="1" max="120" value={values.age} onChange={(e) => update('age', e.target.value)} required />
        </label>
        <label>
          Marks
          <input aria-label="Student marks" type="number" min="0" max="100" value={values.marks} onChange={(e) => update('marks', e.target.value)} required />
        </label>
        <label>
          City
          <input aria-label="Student city" value={values.city} onChange={(e) => update('city', e.target.value)} required />
        </label>
        <label>
          Department
          <input aria-label="Student department" value={values.department} onChange={(e) => update('department', e.target.value)} required />
        </label>
      </div>
      {error && <p className="error" role="alert">{error}</p>}
      <div className="form-actions">
        <button type="submit" disabled={busy}>
          {busy ? 'Saving...' : isEdit ? 'Save changes' : 'Add student'}
        </button>
        <button type="button" className="secondary" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </form>
  );
}
