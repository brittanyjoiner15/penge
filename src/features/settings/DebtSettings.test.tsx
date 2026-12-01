import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DebtSettings } from './DebtSettings';

const debt = {
  id: 'debt-1',
  user_id: 'user-1',
  name: 'Student loans',
  original_balance: 150000,
  current_balance: 139000,
  interest_rate: 6.5,
  minimum_payment: 1200,
  strategy: 'standard',
  started_at: '2026-01-01',
  created_at: '2026-01-01T00:00:00Z',
};

const setDebt = vi.fn();
vi.mock('@/app/DebtContext', () => ({
  useDebt: () => ({ debt, loading: false, setDebt }),
}));

const updateDebt = vi.fn();
const deleteDebt = vi.fn();
vi.mock('@/lib/debts', () => ({
  updateDebt: (...a: unknown[]) => updateDebt(...a),
  deleteDebt: (...a: unknown[]) => deleteDebt(...a),
}));

const navigate = vi.fn();
vi.mock('react-router-dom', async (orig) => ({
  ...(await orig<typeof import('react-router-dom')>()),
  useNavigate: () => navigate,
}));

function renderIt() {
  return render(
    <MemoryRouter>
      <DebtSettings />
    </MemoryRouter>,
  );
}

describe('DebtSettings', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('shows the current debt', () => {
    renderIt();
    expect(screen.getByText('Student loans')).toBeInTheDocument();
    expect(screen.getByText(/6\.5% APR/)).toBeInTheDocument();
  });

  it('saves edited rate and starting amount', async () => {
    updateDebt.mockResolvedValue({ ...debt, interest_rate: 5 });
    const user = userEvent.setup();
    renderIt();
    await user.click(screen.getByRole('button', { name: 'Edit' }));
    const rate = screen.getByLabelText(/interest rate/i);
    await user.clear(rate);
    await user.type(rate, '5');
    const orig = screen.getByLabelText(/starting amount/i);
    await user.clear(orig);
    await user.type(orig, '160000');
    await user.click(screen.getByRole('button', { name: 'Save' }));

    expect(updateDebt).toHaveBeenCalledWith(
      'debt-1',
      expect.objectContaining({
        interestRate: 5,
        originalBalance: 160000,
        currentBalance: 139000,
      }),
    );
    expect(setDebt).toHaveBeenCalled();
  });

  it('rejects a balance above the starting amount', async () => {
    const user = userEvent.setup();
    renderIt();
    await user.click(screen.getByRole('button', { name: 'Edit' }));
    const orig = screen.getByLabelText(/starting amount/i);
    await user.clear(orig);
    await user.type(orig, '100000');
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(screen.getByRole('alert')).toHaveTextContent(/can’t be more than/i);
    expect(updateDebt).not.toHaveBeenCalled();
  });

  it('deletes only after confirming, then goes to onboarding', async () => {
    deleteDebt.mockResolvedValue(undefined);
    const user = userEvent.setup();
    renderIt();
    await user.click(screen.getByRole('button', { name: /delete this debt/i }));
    expect(deleteDebt).not.toHaveBeenCalled();
    await user.click(screen.getByRole('button', { name: /yes, delete it/i }));
    expect(deleteDebt).toHaveBeenCalledWith('debt-1');
    expect(setDebt).toHaveBeenCalledWith(null);
    expect(navigate).toHaveBeenCalledWith('/onboarding', { replace: true });
  });
});
