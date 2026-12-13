import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { SearchFilters } from './SearchFilters';

const onSearch = vi.fn();

beforeEach(() => {
  onSearch.mockReset();
});

function renderFilters() {
  render(<SearchFilters onSearch={onSearch} />);
  return userEvent.setup();
}

const search = () => screen.getByRole('button', { name: /^search$/i });

describe('SearchFilters', () => {
  it('renders every filter and the action buttons', () => {
    renderFilters();

    for (const label of [/^name$/i, /venue/i, /category/i, /^from$/i, /^to$/i, /min price/i, /max price/i]) {
      expect(screen.getByLabelText(label)).toBeInTheDocument();
    }
    expect(search()).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /^clear$/i })).toBeInTheDocument();
  });

  it('submits only the filled-in values, trimmed', async () => {
    const user = renderFilters();

    await user.type(screen.getByLabelText(/^name$/i), ' rock ');
    await user.type(screen.getByLabelText(/category/i), 'concert');
    fireEvent.change(screen.getByLabelText(/^from$/i), { target: { value: '2027-01-01' } });
    fireEvent.change(screen.getByLabelText(/^to$/i), { target: { value: '2027-03-01' } });
    await user.type(screen.getByLabelText(/min price/i), '100');
    await user.type(screen.getByLabelText(/max price/i), '2000');
    await user.click(search());

    expect(onSearch).toHaveBeenCalledWith({
      name: 'rock',
      category: 'concert',
      startDate: '2027-01-01',
      endDate: '2027-03-01',
      minPrice: '100',
      maxPrice: '2000',
    });
  });

  it('submits an empty filter set when nothing is entered', async () => {
    const user = renderFilters();

    await user.click(search());

    expect(onSearch).toHaveBeenCalledWith({});
  });

  it('rejects a min price above the max price', async () => {
    const user = renderFilters();

    await user.type(screen.getByLabelText(/min price/i), '500');
    await user.type(screen.getByLabelText(/max price/i), '100');
    await user.click(search());

    expect(screen.getByRole('alert')).toHaveTextContent(/min price cannot be greater than max price/i);
    expect(onSearch).not.toHaveBeenCalled();
  });

  it('rejects a From date after the To date', async () => {
    const user = renderFilters();

    fireEvent.change(screen.getByLabelText(/^from$/i), { target: { value: '2027-05-01' } });
    fireEvent.change(screen.getByLabelText(/^to$/i), { target: { value: '2027-04-01' } });
    await user.click(search());

    expect(screen.getByRole('alert')).toHaveTextContent(/from.*before.*to/i);
    expect(onSearch).not.toHaveBeenCalled();
  });

  it('clears every field and searches with no filters', async () => {
    const user = renderFilters();
    await user.type(screen.getByLabelText(/^name$/i), 'rock');

    await user.click(screen.getByRole('button', { name: /^clear$/i }));

    expect(screen.getByLabelText(/^name$/i)).toHaveValue('');
    expect(onSearch).toHaveBeenCalledWith({});
  });
});