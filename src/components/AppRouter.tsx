import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import Landing from './Landing';
import Login from './Login';
import Signup from './Signup';
import Layout from './Layout';
import Dashboard from './Dashboard';
import FIRManagement from './FIRManagement';
import CriminalRecords from './CriminalRecords';
import CaseTracking from './CaseTracking';
import UserManagement from './UserManagement';

type AppRoute = 'landing' | 'login' | 'signup' | 'dashboard' | 'firs' | 'criminals' | 'cases' | 'users';

export default function AppRouter() {
  const { user, profile, loading } = useAuth();
  const [currentRoute, setCurrentRoute] = useState<AppRoute>('landing');
  const [isAuthenticating, setIsAuthenticating] = useState(false);

  // Handle hash-based navigation
  useEffect(() => {
    const handleHashChange = () => {
      // Don't handle hash changes during authentication redirects
      if (isAuthenticating) return;

      const hash = window.location.hash.slice(1); // Remove the '#'
      if (['login', 'signup', 'dashboard', 'firs', 'criminals', 'cases', 'users'].includes(hash)) {
        setCurrentRoute(hash as AppRoute);
      } else {
        setCurrentRoute('landing');
      }
    };

    // Check initial hash
    handleHashChange();

    // Listen for hash changes
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, [isAuthenticating]);

  // Handle authentication-based redirects
  useEffect(() => {
    if (!loading) {
      if (user && profile) {
        // User is authenticated, redirect to dashboard if on landing/login/signup
        if (['landing', 'login', 'signup'].includes(currentRoute)) {
          console.log('Redirecting authenticated user to dashboard');
          setIsAuthenticating(true);
          setCurrentRoute('dashboard');
          window.location.hash = '#dashboard';
          setTimeout(() => setIsAuthenticating(false), 100); // Reset after redirect
        }
      } else {
        // User is not authenticated, redirect to landing if on protected routes
        if (['dashboard', 'firs', 'criminals', 'cases', 'users'].includes(currentRoute)) {
          console.log('Redirecting unauthenticated user to landing');
          setIsAuthenticating(true);
          setCurrentRoute('landing');
          window.location.hash = '#landing';
          setTimeout(() => setIsAuthenticating(false), 100); // Reset after redirect
        }
      }
    }
  }, [user, profile, loading, currentRoute]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  // Public routes (no authentication required)
  if (currentRoute === 'landing') {
    return <Landing />;
  }

  if (currentRoute === 'login') {
    return <Login onSwitchToSignup={() => {
      setCurrentRoute('signup');
      window.location.hash = '#signup';
    }} />;
  }

  if (currentRoute === 'signup') {
    return <Signup onSwitchToLogin={() => {
      setCurrentRoute('login');
      window.location.hash = '#login';
    }} />;
  }

  // Protected routes (authentication required)
  if (!user || !profile) {
    // This shouldn't happen due to the useEffect above, but just in case
    setCurrentRoute('landing');
    window.location.hash = '#landing';
    return <Landing />;
  }

  // Check if account is active
  if (!profile.is_active) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-100">
        <div className="bg-white p-8 rounded-lg shadow-lg max-w-md">
          <h2 className="text-2xl font-bold text-red-600 mb-4">Account Inactive</h2>
          <p className="text-gray-600">
            Your account has been deactivated. Please contact your administrator.
          </p>
        </div>
      </div>
    );
  }

  // Render protected app with layout
  const renderPage = () => {
    switch (currentRoute) {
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
    <Layout currentPage={currentRoute}>
      {renderPage()}
    </Layout>
  );
}