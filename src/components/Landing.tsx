import { Shield, Users, FileText, Search, BarChart3 } from 'lucide-react';

export default function Landing() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900">
      {/* Hero Section */}
      <div className="relative overflow-hidden">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-24">
          <div className="text-center">
            <div className="flex justify-center mb-8">
              <div className="bg-blue-600 p-4 rounded-full">
                <Shield className="w-16 h-16 text-white" />
              </div>
            </div>

            <h1 className="text-4xl md:text-6xl font-bold text-white mb-6">
              Police Record Management System
            </h1>

            <p className="text-xl md:text-2xl text-blue-100 mb-8 max-w-3xl mx-auto">
              A comprehensive digital solution for law enforcement agencies to manage FIRs,
              criminal records, case tracking, and user administration with role-based access control.
            </p>

            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <button
                onClick={() => window.location.hash = '#login'}
                className="bg-blue-600 hover:bg-blue-700 text-white px-8 py-3 rounded-lg font-semibold text-lg transition-colors"
              >
                Sign In
              </button>
              <button
                onClick={() => window.location.hash = '#signup'}
                className="bg-white hover:bg-gray-50 text-blue-900 px-8 py-3 rounded-lg font-semibold text-lg transition-colors"
              >
                Get Started
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Features Section */}
      <div className="py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">
              Powerful Features for Law Enforcement
            </h2>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              Streamline your police operations with our comprehensive digital platform
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            <div className="bg-gray-50 p-6 rounded-lg">
              <FileText className="w-12 h-12 text-blue-600 mb-4" />
              <h3 className="text-xl font-semibold text-gray-900 mb-2">FIR Management</h3>
              <p className="text-gray-600">
                Create, track, and manage First Information Reports with automated numbering and status updates.
              </p>
            </div>

            <div className="bg-gray-50 p-6 rounded-lg">
              <Users className="w-12 h-12 text-blue-600 mb-4" />
              <h3 className="text-xl font-semibold text-gray-900 mb-2">Criminal Records</h3>
              <p className="text-gray-600">
                Maintain comprehensive criminal databases with aliases, identification marks, and criminal history.
              </p>
            </div>

            <div className="bg-gray-50 p-6 rounded-lg">
              <Search className="w-12 h-12 text-blue-600 mb-4" />
              <h3 className="text-xl font-semibold text-gray-900 mb-2">Case Tracking</h3>
              <p className="text-gray-600">
                Monitor investigation progress with priority levels, assignment tracking, and case notes.
              </p>
            </div>

            <div className="bg-gray-50 p-6 rounded-lg">
              <BarChart3 className="w-12 h-12 text-blue-600 mb-4" />
              <h3 className="text-xl font-semibold text-gray-900 mb-2">Analytics & Reports</h3>
              <p className="text-gray-600">
                Generate comprehensive reports and analytics for crime patterns and departmental performance.
              </p>
            </div>

            <div className="bg-gray-50 p-6 rounded-lg">
              <Shield className="w-12 h-12 text-blue-600 mb-4" />
              <h3 className="text-xl font-semibold text-gray-900 mb-2">Role-Based Access</h3>
              <p className="text-gray-600">
                Secure access control with Admin, Officer, and Viewer roles ensuring data security.
              </p>
            </div>

            <div className="bg-gray-50 p-6 rounded-lg">
              <Users className="w-12 h-12 text-blue-600 mb-4" />
              <h3 className="text-xl font-semibold text-gray-900 mb-2">User Management</h3>
              <p className="text-gray-600">
                Admin panel for managing officers, assigning roles, and maintaining departmental structure.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* CTA Section */}
      <div className="py-24 bg-blue-900">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
            Ready to Modernize Your Police Operations?
          </h2>
          <p className="text-xl text-blue-100 mb-8">
            Join law enforcement agencies worldwide using our secure, efficient platform.
          </p>
          <button
            onClick={() => window.location.hash = '#signup'}
            className="bg-white hover:bg-gray-50 text-blue-900 px-8 py-3 rounded-lg font-semibold text-lg transition-colors"
          >
            Start Your Free Account
          </button>
        </div>
      </div>

      {/* Footer */}
      <footer className="bg-gray-900 text-white py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row justify-between items-center">
            <div className="flex items-center mb-4 md:mb-0">
              <Shield className="w-8 h-8 text-blue-400 mr-2" />
              <span className="text-xl font-bold">PRMS</span>
            </div>
            <div className="text-gray-400 text-sm">
              © 2026 Police Record Management System. Authorized personnel only.
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}