import { useState } from 'react';

// Filter and sort controls. Values are applied on submit and cleared together,
// keeping the list query in one place (Dashboard).
export default function FilterBar({ initial, onApply }) {
  const [values, setValues] = useState(initial);

  function update(key, value) {
    setValues((v) => ({ ...v, [key]: value }));
  }

  function handleSubmit(event) {
    event.preventDefault();
    onApply(values);
  }

  function handleClear() {
    const empty = { city: '', department: '', marksGt: '', ageMin: '', ageMax: '', sort: '' };
    setValues(empty);
    onApply(empty);
  }

  return (
    <form className="filter-bar" onSubmit={handleSubmit}>
      <input
        aria-label="Filter by city"
        placeholder="City"
        value={values.city}
        onChange={(e) => update('city', e.target.value)}
      />
      <input
        aria-label="Filter by department"
        placeholder="Department"
        value={values.department}
        onChange={(e) => update('department', e.target.value)}
      />
      <input
        aria-label="Marks greater than"
        placeholder="Marks >"
        type="number"
        value={values.marksGt}
        onChange={(e) => update('marksGt', e.target.value)}
      />
      <input
        aria-label="Minimum age"
        placeholder="Age min"
        type="number"
        value={values.ageMin}
        onChange={(e) => update('ageMin', e.target.value)}
      />
      <input
        aria-label="Maximum age"
        placeholder="Age max"
        type="number"
        value={values.ageMax}
        onChange={(e) => update('ageMax', e.target.value)}
      />
      <select aria-label="Sort by marks" value={values.sort} onChange={(e) => update('sort', e.target.value)}>
        <option value="">Newest first</option>
        <option value="asc">Marks: low to high</option>
        <option value="desc">Marks: high to low</option>
      </select>
      <button type="submit">Apply</button>
      <button type="button" className="secondary" onClick={handleClear}>
        Clear
      </button>
    </form>
  );
}
