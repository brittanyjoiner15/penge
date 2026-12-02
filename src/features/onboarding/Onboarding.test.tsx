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

const saveTimezone = vi.fn();
vi.mock('@/lib/reminders', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@/lib/reminders')>()),
  saveTimezone: (...args: unknown[]) => saveTimezone(...args),
}));

let support: 'supported' | 'needs-install' | 'unsupported' = 'unsupported';
const requestPermission = vi.fn();
const enablePushOnThisDevice = vi.fn();
vi.mock('@/lib/push', () => ({
  pushSupport: () => support,
  requestPermission: () => requestPermission(),
  enablePushOnThisDevice: (...args: unknown[]) =>
    enablePushOnThisDevice(...args),
}));

vi.mock('@/lib/supabase/client', () => ({ supabase: {} }));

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
    saveTimezone.mockReset();
    requestPermission.mockReset();
    enablePushOnThisDevice.mockReset();
    support = 'unsupported';
  });

  it('rejects a current balance larger than the original', async () => {
    const user = userEvent.setup();
    renderOnboarding();

    await user.type(screen.getByLabelText(/what is it/i), 'Student loans');
    await user.type(screen.getByLabelText(/original amount/i), '100000');
    await user.type(screen.getByLabelText(/current balance/i), '120000');
    await user.type(screen.getByLabelText(/interest rate/i), '6.5');
    await user.type(screen.getByLabelText(/minimum payment/i), '1200');
    await user.selectOptions(screen.getByLabelText(/payment due/i), '15');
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
    await user.selectOptions(screen.getByLabelText(/payment due/i), '15');
    await user.click(screen.getByRole('button', { name: /start tracking/i }));

    expect(createDebt).toHaveBeenCalledWith('user-1', {
      name: 'Student loans',
      originalBalance: 150000,
      currentBalance: 139000,
      interestRate: 6.5,
      minimumPayment: 1200,
      strategy: 'standard',
      paymentDueDay: 15,
    });
    expect(requestPermission).not.toHaveBeenCalled();
  });

  it('turns on reminders when push is supported and the box is checked', async () => {
    support = 'supported';
    createDebt.mockResolvedValue({ id: 'debt-1' });
    requestPermission.mockReturnValue(Promise.resolve('granted'));
    enablePushOnThisDevice.mockResolvedValue('enabled');
    const user = userEvent.setup();
    renderOnboarding();

    await user.type(screen.getByLabelText(/what is it/i), 'Car loan');
    await user.type(screen.getByLabelText(/original amount/i), '20000');
    await user.type(screen.getByLabelText(/current balance/i), '15000');
    await user.type(screen.getByLabelText(/interest rate/i), '4');
    await user.type(screen.getByLabelText(/minimum payment/i), '400');
    await user.selectOptions(screen.getByLabelText(/payment due/i), '1');
    expect(screen.getByRole('checkbox', { name: /remind/i })).toBeChecked();
    await user.click(screen.getByRole('button', { name: /start tracking/i }));

    expect(requestPermission).toHaveBeenCalledTimes(1);
    expect(saveTimezone).toHaveBeenCalledWith('user-1');
    expect(enablePushOnThisDevice).toHaveBeenCalledTimes(1);
    expect(setDebt).toHaveBeenCalledWith({ id: 'debt-1' });
  });

  it('still saves the debt if turning on reminders fails', async () => {
    support = 'supported';
    createDebt.mockResolvedValue({ id: 'debt-1' });
    requestPermission.mockReturnValue(Promise.resolve('granted'));
    enablePushOnThisDevice.mockRejectedValue(new Error('no sw'));
    const user = userEvent.setup();
    renderOnboarding();

    await user.type(screen.getByLabelText(/what is it/i), 'Car loan');
    await user.type(screen.getByLabelText(/original amount/i), '20000');
    await user.type(screen.getByLabelText(/current balance/i), '15000');
    await user.type(screen.getByLabelText(/interest rate/i), '4');
    await user.type(screen.getByLabelText(/minimum payment/i), '400');
    await user.selectOptions(screen.getByLabelText(/payment due/i), '1');
    await user.click(screen.getByRole('button', { name: /start tracking/i }));

    expect(setDebt).toHaveBeenCalledWith({ id: 'debt-1' });
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
  it('shows the Home Screen guide on iPhone before going home', async () => {
    support = 'needs-install';
    createDebt.mockResolvedValue({ id: 'debt-1' });
    const user = userEvent.setup();
    renderOnboarding();

    await user.type(screen.getByLabelText(/what is it/i), 'Car loan');
    await user.type(screen.getByLabelText(/original amount/i), '20000');
    await user.type(screen.getByLabelText(/current balance/i), '15000');
    await user.type(screen.getByLabelText(/interest rate/i), '4');
    await user.type(screen.getByLabelText(/minimum payment/i), '400');
    await user.selectOptions(screen.getByLabelText(/payment due/i), '1');
    await user.click(screen.getByRole('button', { name: /start tracking/i }));

    expect(requestPermission).not.toHaveBeenCalled();
    expect(
      screen.getByRole('heading', { name: /payment-day reminder/i }),
    ).toBeInTheDocument();
    expect(screen.getByText(/add to home screen/i)).toBeInTheDocument();
  });
});
