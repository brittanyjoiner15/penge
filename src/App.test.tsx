import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import App from './App';

describe('App', () => {
  it('leads with the count-up framing', () => {
    render(<App />);
    expect(
      screen.getByRole('heading', {
        name: /see the progress your balance hides/i,
      }),
    ).toBeInTheDocument();
  });
});
