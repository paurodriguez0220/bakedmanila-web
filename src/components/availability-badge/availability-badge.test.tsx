import { render, screen } from '@testing-library/react';
import { AvailabilityBadge } from './availability-badge';

it('renders "sold out" text when unavailable', () => {
  render(<AvailabilityBadge isAvailable={false} />);

  expect(screen.getByText(/sold out this week/i)).toBeInTheDocument();
});

it('renders nothing when available', () => {
  const { container } = render(<AvailabilityBadge isAvailable />);

  expect(container).toBeEmptyDOMElement();
});
