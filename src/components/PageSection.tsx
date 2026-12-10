import type { ReactNode } from 'react';

// A captioned block separated from its neighbours; styles live in index.css.
export function PageSection({
  title,
  className = '',
  children,
}: {
  title?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div className={className ? `setting-section ${className}` : 'setting-section'}>
      {title && <span className="setting-caption">{title}</span>}
      {children}
    </div>
  );
}
