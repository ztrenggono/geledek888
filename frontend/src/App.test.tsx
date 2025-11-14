import React from 'react';
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import App from './App';

test('renders authentication page by default', () => {
  render(
    <MemoryRouter initialEntries={[ '/login' ]}>
      <App />
    </MemoryRouter>
  );
  const heading = screen.getByText(/welcome back/i);
  expect(heading).toBeInTheDocument();
});
