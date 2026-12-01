import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { SignIn } from './SignIn';

// Mock the auth layer so the component renders without the real Supabase client.
const signIn = vi.fn();
const signUp = vi.fn();
vi.mock('@/lib/auth/AuthProvider', () => ({
  useAuth: () => ({
    session: null,
    user: null,
    loading: false,
    signIn,
    signUp,
    signOut: vi.fn(),
  }),
}));

function renderSignIn() {
  return render(
    <MemoryRouter>
      <SignIn />
    </MemoryRouter>,
  );
}

describe('SignIn', () => {
  it('opens in sign-up mode from the landing page link', () => {
    render(
      <MemoryRouter initialEntries={['/signin?mode=signup']}>
        <SignIn />
      </MemoryRouter>,
    );
    expect(
      screen.getByRole('heading', { name: 'Create your account' }),
    ).toBeInTheDocument();
  });

  it('defaults to sign-in and can toggle to sign-up', async () => {
    const user = userEvent.setup();
    renderSignIn();

    expect(
      screen.getByRole('heading', { name: /welcome back/i }),
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole('button', { name: /create an account/i }),
    );

    expect(
      screen.getByRole('heading', { name: /create your account/i }),
    ).toBeInTheDocument();
  });

  it('calls signIn with the entered credentials', async () => {
    const user = userEvent.setup();
    renderSignIn();

    await user.type(screen.getByLabelText(/email/i), 'a@b.com');
    await user.type(screen.getByLabelText(/password/i), 'secret123');
    await user.click(screen.getByRole('button', { name: /^sign in$/i }));

    expect(signIn).toHaveBeenCalledWith('a@b.com', 'secret123');
  });
});
