import { ReactNode, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import {
  Menu,
  X,
  Shield,
  FileText,
  Users,
  Briefcase,
  LayoutDashboard,
  LogOut,
  UserCircle,
  AlertTriangle,
} from 'lucide-react';

interface LayoutProps {
  children: ReactNode;
  currentPage: string;
}

export default function Layout({ children, currentPage }: LayoutProps) {
  const { profile, signOut } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(true);

  const menuItems = [
    { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, roles: ['admin', 'officer', 'viewer'] },
    { id: 'firs', label: 'FIRs', icon: FileText, roles: ['admin', 'officer', 'viewer'] },
    { id: 'criminals', label: 'Criminal Records', icon: AlertTriangle, roles: ['admin', 'officer', 'viewer'] },
    { id: 'cases', label: 'Cases', icon: Briefcase, roles: ['admin', 'officer', 'viewer'] },
    { id: 'users', label: 'User Management', icon: Users, roles: ['admin'] },
  ];

  const filteredMenuItems = menuItems.filter(item =>
    item.roles.includes(profile?.role || 'viewer')
  );

  const handleSignOut = async () => {
    try {
      await signOut();
    } catch (error) {
      console.error('Error signing out:', error);
    }
  };

  return (
    <div className="min-h-screen bg-gray-100">
      <nav className="bg-blue-900 text-white shadow-lg">
        <div className="px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <button
                onClick={() => setSidebarOpen(!sidebarOpen)}
                className="p-2 rounded-lg hover:bg-blue-800 transition-colors"
              >
                {sidebarOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
              </button>
              <Shield className="w-8 h-8" />
              <h1 className="text-xl font-bold">Police Record Management System</h1>
            </div>
            <div className="flex items-center space-x-4">
              <div className="text-right">
                <div className="font-semibold">{profile?.full_name}</div>
                <div className="text-sm text-blue-200 capitalize">
                  {profile?.role} - Badge #{profile?.badge_number}
                </div>
              </div>
              <button
                onClick={handleSignOut}
                className="p-2 rounded-lg hover:bg-blue-800 transition-colors"
                title="Sign Out"
              >
                <LogOut className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      </nav>

      <div className="flex">
        {sidebarOpen && (
          <aside className="w-64 bg-white shadow-lg min-h-screen">
            <nav className="p-4 space-y-2">
              {filteredMenuItems.map(item => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    onClick={() => window.location.hash = `#${item.id}`}
                    className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg transition-colors ${
                      currentPage === item.id
                        ? 'bg-blue-600 text-white'
                        : 'text-gray-700 hover:bg-gray-100'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                    <span className="font-medium">{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </aside>
        )}

        <main className="flex-1 p-8">
          {children}
        </main>
      </div>
    </div>
  );
}
