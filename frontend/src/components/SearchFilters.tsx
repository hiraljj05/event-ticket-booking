import { useState, type ChangeEvent, type FormEvent } from 'react';
import type { EventFilters } from '../api/events';
import { CATEGORIES } from '../constants';
import { TextField } from './TextField';

const EMPTY = { name: '', venue: '', category: '', startDate: '', endDate: '', minPrice: '', maxPrice: '' };
type FormValues = typeof EMPTY;

/** Returns a message for the first invalid range, or null when the values are fine. */
function findProblem(values: FormValues): string | null {
  if (values.minPrice && values.maxPrice && Number(values.minPrice) > Number(values.maxPrice)) {
    return 'Min price cannot be greater than max price';
  }
  if (values.startDate && values.endDate && values.startDate > values.endDate) {
    return 'The "From" date must be on or before the "To" date';
  }
  return null;
}

/** Trims every value and drops the blank ones. */
function toFilters(values: FormValues): EventFilters {
  const filled = Object.entries(values)
    .map(([key, value]) => [key, value.trim()] as const)
    .filter(([, value]) => value !== '');
  return Object.fromEntries(filled);
}

export function SearchFilters({ onSearch }: { onSearch: (filters: EventFilters) => void }) {
  const [values, setValues] = useState<FormValues>(EMPTY);
  const [problem, setProblem] = useState<string | null>(null);

  const bind = (field: keyof FormValues) => ({
    value: values[field],
    onChange: (event: ChangeEvent<HTMLInputElement>) =>
      setValues((current) => ({ ...current, [field]: event.target.value })),
  });

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const found = findProblem(values);
    setProblem(found);
    if (!found) onSearch(toFilters(values));
  }

  function handleClear() {
    setValues(EMPTY);
    setProblem(null);
    onSearch({});
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <TextField label="Name" placeholder="Event name" {...bind('name')} />
        <TextField label="Venue" placeholder="Venue" {...bind('venue')} />
        <TextField label="Category" list="category-options" placeholder="Any category" {...bind('category')} />
        <TextField label="Min price" type="number" min="0" {...bind('minPrice')} />
        <TextField label="Max price" type="number" min="0" {...bind('maxPrice')} />
        <TextField label="From" type="date" {...bind('startDate')} />
        <TextField label="To" type="date" {...bind('endDate')} />
      </div>
      <datalist id="category-options">
        {CATEGORIES.map((category) => (
          <option key={category} value={category} />
        ))}
      </datalist>

      {problem && (
        <p role="alert" className="mt-3 text-sm text-red-600">
          {problem}
        </p>
      )}

      <div className="mt-4 flex gap-2">
        <button
          type="submit"
          className="rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500"
        >
          Search
        </button>
        <button
          type="button"
          onClick={handleClear}
          className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
        >
          Clear
        </button>
      </div>
    </form>
  );
}