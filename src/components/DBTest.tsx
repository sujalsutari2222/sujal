import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';

export default function DBTest() {
  const [connectionStatus, setConnectionStatus] = useState<'testing' | 'connected' | 'error'>('testing');
  const [errorMessage, setErrorMessage] = useState<string>('');

  useEffect(() => {
    testConnection();
  }, []);

  const testConnection = async () => {
    try {
      // Test basic connectivity by trying to get the current user
      const { data, error } = await supabase.auth.getUser();

      if (error && error.message !== 'Auth session missing!') {
        throw error;
      }

      // Test database connectivity by trying to query a system table
      const { data: testData, error: dbError } = await supabase
        .from('user_profiles')
        .select('count', { count: 'exact', head: true });

      if (dbError) {
        // If user_profiles doesn't exist yet, that's expected
        if (dbError.code === 'PGRST116') {
          setConnectionStatus('connected');
          setErrorMessage('Connected to Supabase, but user_profiles table not found. Please run the migration.');
        } else {
          throw dbError;
        }
      } else {
        setConnectionStatus('connected');
        setErrorMessage('');
      }
    } catch (error) {
      setConnectionStatus('error');
      setErrorMessage(error instanceof Error ? error.message : 'Unknown error');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900 flex items-center justify-center p-4">
      <div className="max-w-md w-full">
        <div className="bg-white rounded-lg shadow-2xl p-8">
          <h1 className="text-3xl font-bold text-center text-gray-900 mb-8">
            Database Connectivity Test
          </h1>

          <div className="text-center">
            <div className="mb-4">
              {connectionStatus === 'testing' && (
                <div className="text-blue-600">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-2"></div>
                  Testing connection...
                </div>
              )}

              {connectionStatus === 'connected' && (
                <div className="text-green-600">
                  <div className="text-4xl mb-2">✅</div>
                  Connected successfully!
                </div>
              )}

              {connectionStatus === 'error' && (
                <div className="text-red-600">
                  <div className="text-4xl mb-2">❌</div>
                  Connection failed
                </div>
              )}
            </div>

            {errorMessage && (
              <div className="bg-gray-50 border border-gray-200 text-gray-700 px-4 py-3 rounded mb-4">
                {errorMessage}
              </div>
            )}

            <button
              onClick={testConnection}
              className="w-full bg-blue-600 text-white py-3 rounded-lg font-semibold hover:bg-blue-700 transition-colors"
            >
              Test Again
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}