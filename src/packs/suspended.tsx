import { Suspense, type ComponentType, type ReactNode } from 'react';

// Wraps a component that reads pack data in its own Suspense boundary, so only it waits, not the whole page.
export function suspended<P extends object>(Inner: ComponentType<P>, fallback: ReactNode = null) {
  return (props: P) => <Suspense fallback={fallback}><Inner {...props} /></Suspense>;
}
