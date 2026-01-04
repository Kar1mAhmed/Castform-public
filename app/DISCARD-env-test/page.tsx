'use client';

import { useState, useEffect } from 'react';

interface EnvTestResponse {
  success: boolean;
  environment: string;
  timestamp: string;
  envVars: Record<string, string | boolean>;
  error?: string;
  details?: string;
}

export default function DiscardEnvTestPage() {
  const [envData, setEnvData] = useState<EnvTestResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>('');

  useEffect(() => {
    const fetchEnvVars = async () => {
      try {
        console.log('🔍 Fetching environment variables...');
        const response = await fetch('/api/DISCARD-env-test');
        const data = await response.json() as EnvTestResponse;
        
        if (!response.ok) {
          throw new Error(data.error || 'Failed to fetch environment variables');
        }
        
        setEnvData(data);
        setEnvData(data);
        console.log('✅ Environment variables loaded:', data);
      } catch (err) {
        const errorMessage = err instanceof Error ? err.message : 'Unknown error';
        setError(errorMessage);
        console.error('❌ Failed to load environment variables:', errorMessage);
      } finally {
        setLoading(false);
      }
    };

    fetchEnvVars();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600 mx-auto mb-4"></div>
          <p className="text-gray-600 dark:text-gray-400">Loading environment variables...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <div className="max-w-md mx-auto text-center">
          <div className="bg-red-100 dark:bg-red-900/20 border border-red-400 dark:border-red-800 text-red-700 dark:text-red-400 px-4 py-3 rounded mb-4">
            <h2 className="font-bold mb-2">Error Loading Environment Variables</h2>
            <p>{error}</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 py-8">
      <div className="max-w-6xl mx-auto px-4">
        <div className="bg-white dark:bg-gray-800 rounded-lg shadow-lg p-6">
          <div className="border-b border-gray-200 dark:border-gray-700 pb-4 mb-6">
            <h1 className="text-3xl font-bold text-gray-900 dark:text-gray-100 mb-2">
              🧪 DISCARD - Environment Variables Test
            </h1>
            <p className="text-gray-600 dark:text-gray-400">
              Current environment configuration status
            </p>
            {envData && (
              <p className="text-sm text-gray-500 dark:text-gray-500 mt-2">
                Last updated: {new Date(envData.timestamp).toLocaleString()}
              </p>
            )}
          </div>

          {envData && (
            <div className="space-y-6">
              {/* URLs & Basic Config */}
              <div>
                <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-3">
                  🌐 URLs & Basic Configuration
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {['API_BASE_URL', 'AUTH_URL', 'NEXTAUTH_URL', 'NODE_ENV'].map(key => (
                    <div key={key} className="bg-gray-50 dark:bg-gray-700 p-3 rounded">
                      <div className="font-mono text-sm">
                        <span className="text-blue-600 dark:text-blue-400 font-semibold">{key}:</span>
                        <span className="ml-2 text-gray-900 dark:text-gray-100">
                          {envData.envVars[key] as string}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Authentication */}
              <div>
                <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-3">
                  🔐 Authentication Configuration
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {['GOOGLE_CLIENT_ID', 'GOOGLE_CLIENT_SECRET', 'AUTH_SECRET', 'ENCRYPTION_KEY'].map(key => (
                    <div key={key} className="bg-gray-50 dark:bg-gray-700 p-3 rounded">
                      <div className="font-mono text-sm">
                        <span className="text-green-600 dark:text-green-400 font-semibold">{key}:</span>
                        <span className="ml-2 text-gray-900 dark:text-gray-100">
                          {envData.envVars[key] as string}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* VAPI */}
              <div>
                <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-3">
                  🎤 VAPI Voice Platform
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {['VAPI_PRIVATE_KEY', 'VAPI_PUBLIC_KEY', 'VAPI_SECRET'].map(key => (
                    <div key={key} className="bg-gray-50 dark:bg-gray-700 p-3 rounded">
                      <div className="font-mono text-sm">
                        <span className="text-purple-600 dark:text-purple-400 font-semibold">{key}:</span>
                        <span className="ml-2 text-gray-900 dark:text-gray-100">
                          {envData.envVars[key] as string}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Stripe */}
              <div>
                <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-3">
                  💳 Stripe Payment Configuration
                </h2>
                <div className="space-y-4">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {['STRIPE_SECRET_KEY', 'STRIPE_PUBLIC_KEY', 'STRIPE_WEBHOOK_SECRET'].map(key => (
                      <div key={key} className="bg-gray-50 dark:bg-gray-700 p-3 rounded">
                        <div className="font-mono text-sm">
                          <span className="text-orange-600 dark:text-orange-400 font-semibold">{key}:</span>
                          <span className="ml-2 text-gray-900 dark:text-gray-100">
                            {envData.envVars[key] as string}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                  
                  <div>
                    <h3 className="text-lg font-medium text-gray-800 dark:text-gray-200 mb-2">Product & Price IDs</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {[
                        'STRIPE_ESSENTIAL_PRODUCT_ID', 'STRIPE_ESSENTIAL_PRICE_ID',
                        'STRIPE_ASSISTED_PRODUCT_ID', 'STRIPE_ASSISTED_PRICE_ID',
                        'STRIPE_CUSTOMIZED_PRODUCT_ID', 'STRIPE_CUSTOMIZED_PRICE_ID',
                        'STRIPE_ENTERPRISE_PRODUCT_ID', 'STRIPE_ENTERPRISE_PRICE_ID'
                      ].map(key => (
                        <div key={key} className="bg-gray-50 dark:bg-gray-700 p-2 rounded">
                          <div className="font-mono text-xs">
                            <span className="text-orange-600 dark:text-orange-400 font-semibold">{key}:</span>
                            <span className="ml-2 text-gray-900 dark:text-gray-100">
                              {envData.envVars[key] as string}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              {/* Other Services */}
              <div>
                <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-3">
                  🔧 Other Services & Admin
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {['GEMINI_API_KEY', 'ADMIN_USERNAME', 'ADMIN_PASSWORD'].map(key => (
                    <div key={key} className="bg-gray-50 dark:bg-gray-700 p-3 rounded">
                      <div className="font-mono text-sm">
                        <span className="text-gray-600 dark:text-gray-400 font-semibold">{key}:</span>
                        <span className="ml-2 text-gray-900 dark:text-gray-100">
                          {envData.envVars[key] as string}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Cloudflare Bindings */}
              <div>
                <h2 className="text-xl font-semibold text-gray-900 dark:text-gray-100 mb-3">
                  ☁️ Cloudflare Bindings Status
                </h2>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-gray-50 dark:bg-gray-700 p-3 rounded">
                    <div className="font-mono text-sm">
                      <span className="text-blue-600 dark:text-blue-400 font-semibold">CASTFORM_KV_AVAILABLE:</span>
                      <span className={`ml-2 font-semibold ${envData.envVars.CASTFORM_KV_AVAILABLE ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                        {envData.envVars.CASTFORM_KV_AVAILABLE ? '✅ Connected' : '❌ Not Available'}
                      </span>
                    </div>
                  </div>
                  <div className="bg-gray-50 dark:bg-gray-700 p-3 rounded">
                    <div className="font-mono text-sm">
                      <span className="text-blue-600 dark:text-blue-400 font-semibold">CASTFORM_DB_AVAILABLE:</span>
                      <span className={`ml-2 font-semibold ${envData.envVars.CASTFORM_DB_AVAILABLE ? 'text-green-600 dark:text-green-400' : 'text-red-600 dark:text-red-400'}`}>
                        {envData.envVars.CASTFORM_DB_AVAILABLE ? '✅ Connected' : '❌ Not Available'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Warning */}
              <div className="bg-yellow-100 dark:bg-yellow-900/20 border border-yellow-400 dark:border-yellow-800 text-yellow-700 dark:text-yellow-400 px-4 py-3 rounded">
                <h3 className="font-bold mb-2">⚠️ Test Page Warning</h3>
                <p>This is a temporary test page for debugging OAuth configuration. Delete this page and API route when OAuth testing is complete.</p>
                <p className="mt-2 font-mono text-sm">Files to delete: <code>/app/DISCARD-env-test/</code> and <code>/app/api/DISCARD-env-test/</code></p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
} 