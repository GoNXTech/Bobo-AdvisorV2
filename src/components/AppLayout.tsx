import { ReactNode } from 'react';
import { PersistentBoBo } from '@/components/PersistentBoBo';
import { useLocation } from 'react-router-dom';

interface AppLayoutProps {
  children: ReactNode;
}

// Pages where we don't show the persistent BoBo
const EXCLUDED_PATHS = ['/', '/auth'];

export function AppLayout({ children }: AppLayoutProps) {
  const location = useLocation();
  const showBoBo = !EXCLUDED_PATHS.includes(location.pathname);

  return (
    <>
      {children}
      {showBoBo && <PersistentBoBo />}
    </>
  );
}

export default AppLayout;
