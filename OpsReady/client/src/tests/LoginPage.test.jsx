import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { AuthContext } from '../context/authContextInstance';
import { LoginPage } from '../pages/LoginPage';

function renderLogin(loginMock = vi.fn()) {
  return render(
    <MemoryRouter>
      <AuthContext.Provider
        value={{
          user: null,
          loading: false,
          isAuthenticated: false,
          login: loginMock,
          register: vi.fn(),
          logout: vi.fn(),
          refreshUser: vi.fn(),
        }}
      >
        <LoginPage />
      </AuthContext.Provider>
    </MemoryRouter>
  );
}

describe('LoginPage', () => {
  it('validates empty fields before calling login', async () => {
    const loginMock = vi.fn();
    renderLogin(loginMock);

    await userEvent.click(screen.getByRole('button', { name: /sign in/i }));

    expect(screen.getByRole('alert')).toHaveTextContent(
      /enter both your email and password/i
    );
    expect(loginMock).not.toHaveBeenCalled();
  });

  it('submits credentials and displays server error on invalid login', async () => {
    const loginMock = vi.fn().mockRejectedValue({
      response: { data: { message: 'Invalid email or password.' } },
    });
    renderLogin(loginMock);

    await userEvent.type(screen.getByLabelText(/work email/i), 'sre@opsready.dev');
    await userEvent.type(screen.getByLabelText(/^password/i), 'WrongPass123');
    await userEvent.click(screen.getByRole('button', { name: /sign in/i }));

    await waitFor(() => {
      expect(loginMock).toHaveBeenCalledWith({
        email: 'sre@opsready.dev',
        password: 'WrongPass123',
      });
    });

    expect(screen.getByRole('alert')).toHaveTextContent(
      /invalid email or password/i
    );
  });
});
