import type { ReactElement } from 'react';

export function SiteFooter(): ReactElement {
  return (
    <footer className="border-t border-ink/10 px-6 py-8 text-center text-sm text-taupe">
      <p>Made to order in Quezon City</p>
      <a
        href="https://instagram.com/_baked.manila"
        target="_blank"
        rel="noreferrer"
        className="font-medium text-ink"
      >
        @_baked.manila
      </a>
    </footer>
  );
}
