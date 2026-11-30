import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Onboarding } from './Onboarding';

vi.mock('@/lib/auth/AuthProvider', () => ({
  useAuth: () => ({ user: { id: 'user-1' } }),
}));

const setDebt = vi.fn();
vi.mock('@/app/DebtContext', () => ({
  useDebt: () => ({ debt: null, loading: false, setDebt }),
}));

const createDebt = vi.fn();
vi.mock('@/lib/debts', () => ({
  createDebt: (...args: unknown[]) => createDebt(...args),
}));

function renderOnboarding() {
  return render(
    <MemoryRouter>
      <Onboarding />
    </MemoryRouter>,
  );
}

describe('Onboarding', () => {
  beforeEach(() => {
    createDebt.mockReset();
    setDebt.mockReset();
  });

  it('rejects a current balance larger than the original', async () => {
    const user = userEvent.setup();
    renderOnboarding();

    await user.type(screen.getByLabelText(/what is it/i), 'Student loans');
    await user.type(screen.getByLabelText(/original amount/i), '100000');
    await user.type(screen.getByLabelText(/current balance/i), '120000');
    await user.type(screen.getByLabelText(/interest rate/i), '6.5');
    await user.type(screen.getByLabelText(/minimum payment/i), '1200');
    await user.click(screen.getByRole('button', { name: /start tracking/i }));

    expect(screen.getByRole('alert')).toHaveTextContent(/can’t be more than/i);
    expect(createDebt).not.toHaveBeenCalled();
  });

  it('creates the debt with parsed numeric values when valid', async () => {
    createDebt.mockResolvedValue({ id: 'debt-1' });
    const user = userEvent.setup();
    renderOnboarding();

    await user.type(screen.getByLabelText(/what is it/i), 'Student loans');
    await user.type(screen.getByLabelText(/original amount/i), '150000');
    await user.type(screen.getByLabelText(/current balance/i), '139000');
    await user.type(screen.getByLabelText(/interest rate/i), '6.5');
    await user.type(screen.getByLabelText(/minimum payment/i), '1200');
    await user.click(screen.getByRole('button', { name: /start tracking/i }));

    expect(createDebt).toHaveBeenCalledWith('user-1', {
      name: 'Student loans',
      originalBalance: 150000,
      currentBalance: 139000,
      interestRate: 6.5,
      minimumPayment: 1200,
      strategy: 'standard',
    });
  });
});
