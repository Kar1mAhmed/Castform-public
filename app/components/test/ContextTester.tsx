'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { RefreshCw, User, Users } from 'lucide-react';
import { toast } from 'sonner';
import type { AccessibleAccount } from '@/lib/types';

interface ContextTestResponse {
  message: string;
  session: {
    userId: string;
    userName: string;
    userEmail: string;
  };
  activeContext: {
    type: 'personal' | 'team';
    userId: string;
    contextId: string;
    contextName: string;
    contextEmail: string;
    isTeamMode: boolean;
    isPersonalMode: boolean;
  };
  accessibleAccounts: Array<{
    id: string;
    name: string;
    email: string;
    isOwner: boolean;
    contextValue: string;
  }>;
  requestInfo: {
    contextHeader: string;
    timestamp: string;
  };
}

export default function ContextTester() {
  const [activeContext, setActiveContext] = useState<string>('personal');
  const [testResult, setTestResult] = useState<ContextTestResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const testContext = async () => {
    try {
      setIsLoading(true);
      setError(null);
      
      const headers: Record<string, string> = {
        'Content-Type': 'application/json'
      };
      
      // Add context header if not personal
      if (activeContext !== 'personal') {
        headers['X-Active-Context'] = activeContext;
      }

      const response = await fetch('/api/test/context', {
        method: 'GET',
        headers
      });

      const data = await response.json() as ContextTestResponse & { error?: string };

      if (response.ok) {
        setTestResult(data);
        toast.success('Context test successful!');
      } else {
        setError(data.error || 'Test failed');
        toast.error(data.error || 'Test failed');
      }
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Unknown error';
      setError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  // Test on mount and when context changes
  useEffect(() => {
    testContext();
  }, [activeContext]);

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <RefreshCw className="h-5 w-5" />
            Context Switching Test
          </CardTitle>
          <CardDescription>
            Test the team context switching functionality
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Context Selector */}
          <div>
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">
              Active Context
            </label>
            <div className="flex gap-2 flex-wrap">
              <Button
                variant={activeContext === 'personal' ? 'default' : 'outline'}
                onClick={() => setActiveContext('personal')}
                className="flex items-center gap-2"
              >
                <User className="h-4 w-4" />
                Personal
              </Button>
              
              {testResult?.accessibleAccounts
                ?.filter(account => !account.isOwner)
                .map(account => (
                  <Button
                    key={account.id}
                    variant={activeContext === account.contextValue ? 'default' : 'outline'}
                    onClick={() => setActiveContext(account.contextValue)}
                    className="flex items-center gap-2"
                  >
                    <Users className="h-4 w-4" />
                    {account.name}
                  </Button>
                ))}
            </div>
          </div>

          {/* Test Button */}
          <Button 
            onClick={testContext} 
            disabled={isLoading}
            className="w-full"
          >
            {isLoading ? 'Testing...' : 'Test Context'}
          </Button>
        </CardContent>
      </Card>

      {/* Error Display */}
      {error && (
        <Card className="border-red-200 bg-red-50 dark:border-red-800 dark:bg-red-900/20">
          <CardHeader>
            <CardTitle className="text-red-800 dark:text-red-200">Error</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-red-700 dark:text-red-300">{error}</p>
          </CardContent>
        </Card>
      )}

      {/* Test Results */}
      {testResult && (
        <Card>
          <CardHeader>
            <CardTitle className="text-green-800 dark:text-green-200">Test Results</CardTitle>
            <CardDescription>
              Context: {testResult.activeContext.contextName} ({testResult.activeContext.type})
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {/* Session Info */}
              <div>
                <h4 className="font-medium mb-2">Session User</h4>
                <div className="bg-gray-50 dark:bg-gray-800 p-3 rounded">
                  <p><strong>ID:</strong> {testResult.session.userId}</p>
                  <p><strong>Name:</strong> {testResult.session.userName}</p>
                  <p><strong>Email:</strong> {testResult.session.userEmail}</p>
                </div>
              </div>

              {/* Active Context */}
              <div>
                <h4 className="font-medium mb-2">Active Context</h4>
                <div className="bg-gray-50 dark:bg-gray-800 p-3 rounded">
                  <p><strong>Type:</strong> {testResult.activeContext.type}</p>
                  <p><strong>Context ID:</strong> {testResult.activeContext.contextId}</p>
                  <p><strong>Context Name:</strong> {testResult.activeContext.contextName}</p>
                  <p><strong>Context Email:</strong> {testResult.activeContext.contextEmail}</p>
                  <p><strong>Is Team Mode:</strong> {testResult.activeContext.isTeamMode ? 'Yes' : 'No'}</p>
                </div>
              </div>

              {/* Request Info */}
              <div>
                <h4 className="font-medium mb-2">Request Info</h4>
                <div className="bg-gray-50 dark:bg-gray-800 p-3 rounded">
                  <p><strong>Context Header:</strong> {testResult.requestInfo.contextHeader}</p>
                  <p><strong>Timestamp:</strong> {new Date(testResult.requestInfo.timestamp).toLocaleString()}</p>
                </div>
              </div>

              {/* Accessible Accounts */}
              {testResult.accessibleAccounts.length > 0 && (
                <div>
                  <h4 className="font-medium mb-2">Accessible Accounts</h4>
                  <div className="space-y-2">
                    {testResult.accessibleAccounts.map(account => (
                      <div key={account.id} className="bg-gray-50 dark:bg-gray-800 p-3 rounded">
                        <p><strong>Name:</strong> {account.name}</p>
                        <p><strong>Email:</strong> {account.email}</p>
                        <p><strong>Role:</strong> {account.isOwner ? 'Owner' : 'Member'}</p>
                        <p><strong>Context Value:</strong> {account.contextValue}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
