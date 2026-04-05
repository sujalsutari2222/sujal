import { useEffect, useState } from 'react';
import { supabase, FIR, UserProfile } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { Plus, Search, Eye, Edit, X } from 'lucide-react';

export default function FIRManagement() {
  const { profile } = useAuth();
  const [firs, setFirs] = useState<any[]>([]);
  const [officers, setOfficers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [selectedFir, setSelectedFir] = useState<any>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [formData, setFormData] = useState({
    complainant_name: '',
    complainant_contact: '',
    complainant_address: '',
    incident_date: '',
    incident_location: '',
    incident_description: '',
    assigned_officer_id: '',
  });
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    loadFirs();
    loadOfficers();
  }, [statusFilter, searchTerm]);

  const loadFirs = async () => {
    try {
      const token = (await supabase.auth.getSession()).data.session?.access_token;
      const url = new URL(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/firs-api`);

      if (statusFilter !== 'all') {
        url.searchParams.append('status', statusFilter);
      }
      if (searchTerm) {
        url.searchParams.append('search', searchTerm);
      }

      const response = await fetch(url.toString(), {
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) throw new Error('Failed to load FIRs');

      const result = await response.json();
      setFirs(result.data || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load FIRs');
    } finally {
      setLoading(false);
    }
  };

  const loadOfficers = async () => {
    try {
      const { data, error } = await supabase
        .from('user_profiles')
        .select('*')
        .eq('role', 'officer')
        .eq('is_active', true);

      if (error) throw error;
      setOfficers(data || []);
    } catch (err) {
      console.error('Error loading officers:', err);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    try {
      const token = (await supabase.auth.getSession()).data.session?.access_token;
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/firs-api`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(formData),
        }
      );

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to create FIR');
      }

      setSuccess('FIR created successfully');
      setShowForm(false);
      setFormData({
        complainant_name: '',
        complainant_contact: '',
        complainant_address: '',
        incident_date: '',
        incident_location: '',
        incident_description: '',
        assigned_officer_id: '',
      });
      loadFirs();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create FIR');
    } finally {
      setLoading(false);
    }
  };

  const canCreateFir = profile?.role === 'officer' || profile?.role === 'admin';

  return (
    <div>
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-3xl font-bold text-gray-900">FIR Management</h1>
        {canCreateFir && (
          <button
            onClick={() => setShowForm(!showForm)}
            className="flex items-center space-x-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
          >
            {showForm ? <X className="w-5 h-5" /> : <Plus className="w-5 h-5" />}
            <span>{showForm ? 'Cancel' : 'Register FIR'}</span>
          </button>
        )}
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded mb-4">
          {error}
        </div>
      )}

      {success && (
        <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded mb-4">
          {success}
        </div>
      )}

      {showForm && (
        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Register New FIR</h2>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Complainant Name
                </label>
                <input
                  type="text"
                  required
                  value={formData.complainant_name}
                  onChange={(e) => setFormData({ ...formData, complainant_name: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Contact Number
                </label>
                <input
                  type="tel"
                  required
                  value={formData.complainant_contact}
                  onChange={(e) => setFormData({ ...formData, complainant_contact: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Complainant Address
                </label>
                <textarea
                  value={formData.complainant_address}
                  onChange={(e) => setFormData({ ...formData, complainant_address: e.target.value })}
                  rows={2}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Incident Date & Time
                </label>
                <input
                  type="datetime-local"
                  required
                  value={formData.incident_date}
                  onChange={(e) => setFormData({ ...formData, incident_date: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Incident Location
                </label>
                <input
                  type="text"
                  required
                  value={formData.incident_location}
                  onChange={(e) => setFormData({ ...formData, incident_location: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Incident Description
                </label>
                <textarea
                  required
                  value={formData.incident_description}
                  onChange={(e) => setFormData({ ...formData, incident_description: e.target.value })}
                  rows={4}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Assign to Officer
                </label>
                <select
                  value={formData.assigned_officer_id}
                  onChange={(e) => setFormData({ ...formData, assigned_officer_id: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="">Select Officer</option>
                  {officers.map((officer) => (
                    <option key={officer.id} value={officer.id}>
                      {officer.full_name} (Badge: {officer.badge_number})
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <button
              type="submit"
              disabled={loading}
              className="w-full bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
            >
              {loading ? 'Creating...' : 'Register FIR'}
            </button>
          </form>
        </div>
      )}

      <div className="bg-white rounded-lg shadow-md p-6 mb-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type="text"
              placeholder="Search by FIR number or complainant name..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>
          <div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="all">All Statuses</option>
              <option value="registered">Registered</option>
              <option value="under_investigation">Under Investigation</option>
              <option value="closed">Closed</option>
            </select>
          </div>
        </div>
      </div>

      {loading && firs.length === 0 ? (
        <div className="flex justify-center items-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
        </div>
      ) : (
        <div className="bg-white rounded-lg shadow-md overflow-hidden">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  FIR Number
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Complainant
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Incident Date
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Location
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Assigned Officer
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {firs.map((fir) => (
                <tr key={fir.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="font-medium text-blue-600">{fir.fir_number}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-gray-900">{fir.complainant_name}</div>
                    <div className="text-sm text-gray-500">{fir.complainant_contact}</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-gray-600">
                    {new Date(fir.incident_date).toLocaleString()}
                  </td>
                  <td className="px-6 py-4 text-gray-600">
                    {fir.incident_location}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`px-2 py-1 text-xs font-semibold rounded-full ${
                      fir.status === 'registered' ? 'bg-yellow-100 text-yellow-800' :
                      fir.status === 'under_investigation' ? 'bg-blue-100 text-blue-800' :
                      'bg-green-100 text-green-800'
                    }`}>
                      {fir.status.replace('_', ' ')}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-gray-600">
                    {fir.assigned_officer?.full_name || 'Unassigned'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm">
                    <button
                      onClick={() => setSelectedFir(fir)}
                      className="text-blue-600 hover:text-blue-800"
                    >
                      <Eye className="w-5 h-5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {selectedFir && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold text-gray-900">FIR Details</h2>
                <button
                  onClick={() => setSelectedFir(null)}
                  className="text-gray-500 hover:text-gray-700"
                >
                  <X className="w-6 h-6" />
                </button>
              </div>
              <div className="space-y-4">
                <div>
                  <label className="font-semibold text-gray-700">FIR Number:</label>
                  <p className="text-gray-900">{selectedFir.fir_number}</p>
                </div>
                <div>
                  <label className="font-semibold text-gray-700">Complainant:</label>
                  <p className="text-gray-900">{selectedFir.complainant_name}</p>
                  <p className="text-sm text-gray-600">{selectedFir.complainant_contact}</p>
                  {selectedFir.complainant_address && (
                    <p className="text-sm text-gray-600">{selectedFir.complainant_address}</p>
                  )}
                </div>
                <div>
                  <label className="font-semibold text-gray-700">Incident Date & Time:</label>
                  <p className="text-gray-900">{new Date(selectedFir.incident_date).toLocaleString()}</p>
                </div>
                <div>
                  <label className="font-semibold text-gray-700">Location:</label>
                  <p className="text-gray-900">{selectedFir.incident_location}</p>
                </div>
                <div>
                  <label className="font-semibold text-gray-700">Description:</label>
                  <p className="text-gray-900 whitespace-pre-wrap">{selectedFir.incident_description}</p>
                </div>
                <div>
                  <label className="font-semibold text-gray-700">Status:</label>
                  <span className={`ml-2 px-2 py-1 text-xs font-semibold rounded-full ${
                    selectedFir.status === 'registered' ? 'bg-yellow-100 text-yellow-800' :
                    selectedFir.status === 'under_investigation' ? 'bg-blue-100 text-blue-800' :
                    'bg-green-100 text-green-800'
                  }`}>
                    {selectedFir.status.replace('_', ' ')}
                  </span>
                </div>
                <div>
                  <label className="font-semibold text-gray-700">Assigned Officer:</label>
                  <p className="text-gray-900">
                    {selectedFir.assigned_officer?.full_name || 'Unassigned'}
                  </p>
                </div>
                <div>
                  <label className="font-semibold text-gray-700">Registered By:</label>
                  <p className="text-gray-900">{selectedFir.created_by_user?.full_name}</p>
                </div>
                <div>
                  <label className="font-semibold text-gray-700">Registration Date:</label>
                  <p className="text-gray-900">{new Date(selectedFir.created_at).toLocaleString()}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
