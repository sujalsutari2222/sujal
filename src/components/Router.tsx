import { useState, ReactNode } from 'react';
import Layout from './Layout';
import Dashboard from './Dashboard';
import FIRManagement from './FIRManagement';
import CriminalRecords from './CriminalRecords';
import CaseTracking from './CaseTracking';
import UserManagement from './UserManagement';

export function RouterProvider({ children }: { children: ReactNode }) {
  return <RouterContext.Provider value={{ currentPage, setCurrentPage }}>{children}</RouterContext.Provider>;
}

let currentPage = 'dashboard';
let setCurrentPage: (page: string) => void = () => {};

export function Router() {
  const [page, setPage] = useState('dashboard');
  currentPage = page;
  setCurrentPage = setPage;

  const renderPage = () => {
    switch (page) {
      case 'firs':
        return <FIRManagement />;
      case 'criminals':
        return <CriminalRecords />;
      case 'cases':
        return <CaseTracking />;
      case 'users':
        return <UserManagement />;
      default:
        return <Dashboard />;
    }
  };

  return (
    <Layout onNavigate={setPage} currentPage={page}>
      {renderPage()}
    </Layout>
  );
}

const RouterContext = { currentPage, setCurrentPage };
export { RouterContext };
