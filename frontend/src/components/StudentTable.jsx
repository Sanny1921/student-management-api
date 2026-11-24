// Read-only table for every role; Edit/Delete buttons render for admins only.
export default function StudentTable({ students, isAdmin, onEdit, onDelete, deletingId }) {
  return (
    <div className="table-wrap">
    <table>
      <thead>
        <tr>
          <th>Name</th>
          <th>Email</th>
          <th>Age</th>
          <th>Marks</th>
          <th>City</th>
          <th>Department</th>
          {isAdmin && <th>Actions</th>}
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
            {isAdmin && (
              <td className="row-actions">
                <button type="button" className="secondary" onClick={() => onEdit(s)}>
                  Edit
                </button>
                <button
                  type="button"
                  className="danger"
                  disabled={deletingId === s.id}
                  onClick={() => onDelete(s)}
                >
                  {deletingId === s.id ? 'Deleting...' : 'Delete'}
                </button>
              </td>
            )}
          </tr>
        ))}
      </tbody>
    </table>
    </div>
  );
}
