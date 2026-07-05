import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { NotFoundPage } from './not-found-page';

it('renders 404 copy and a link back to the menu at an unknown route', () => {
  render(
    <MemoryRouter initialEntries={['/does-not-exist']}>
      <Routes>
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </MemoryRouter>,
  );

  expect(screen.getByRole('heading', { name: /this page isn't on the menu/i })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: /back to menu/i })).toBeInTheDocument();
});
