'use client';

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectItemWithDescription, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Info, Phone, Bot, Settings, CheckCircle, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';
import { useApiClient } from '@/lib/api-client';
import { Agent } from '@/lib/types';

interface PhoneNumber {
  id: string;
  name: string;
  number: string;
  inbound_agent_id?: string;
}

export default function PhoneNumberPage() {
  const [phoneNumber, setPhoneNumber] = useState<PhoneNumber | null>(null);
  const [agents, setAgents] = useState<Agent[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUpdatingAgent, setIsUpdatingAgent] = useState(false);

  const [name, setName] = useState('');
  const [twilioAccountSid, setTwilioAccountSid] = useState('');
  const [number, setNumber] = useState('');
  const [twilioAuthToken, setTwilioAuthToken] = useState('');
  const { get, post, patch, delete: deleteMethod } = useApiClient();

  useEffect(() => {
    // Fetch the connected phone number and agents when the component mounts
    const fetchData = async () => {
      setIsLoading(true);
      try {
        // Fetch phone number
        const phoneRes = await get('/api/phone-numbers');
        if (phoneRes.ok) {
          const phoneData = await phoneRes.json() as PhoneNumber;
          setPhoneNumber(phoneData);
        } else {
          setPhoneNumber(null);
        }

        // Fetch agents
        const agentsRes = await get('/api/agents');
        if (agentsRes.ok) {
          const agentsData = await agentsRes.json() as Agent[];
          setAgents(agentsData);
        }
      } catch (error) {
        console.error('Failed to fetch data:', error);
        setPhoneNumber(null);
      } finally {
        setIsLoading(false);
      }
    };
    fetchData();
  }, []);

  const handleConnectNumber = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const res = await post('/api/phone-numbers', {
        name,
        twilioAccountSid,
        twilioAuthToken,
        number,
      });

      if (!res.ok) {
        const errorData = await res.json() as { error?: string; message?: any; details?: any };
        let errorMessage = 'Failed to connect phone number. Please check the details and try again.';

        if (typeof errorData.message === 'string') {
          errorMessage = errorData.message;
        } else if (Array.isArray(errorData.message) && errorData.message.length > 1 && typeof errorData.message[1] === 'object') {
          errorMessage = errorData.message[1].message || errorMessage;
        } else if (errorData.error) {
          errorMessage = errorData.error;
        }

        throw new Error(errorMessage);
      }

      const newPhoneNumber = await res.json() as PhoneNumber;
      setPhoneNumber(newPhoneNumber);
      toast.success('Phone number connected successfully!');
    } catch (error: any) {
        toast.error('Connection Failed', {
            description: error.message || 'An unexpected error occurred. Please try again.',
        });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDisconnectNumber = async () => {
    setIsSubmitting(true);
    try {
      const res = await deleteMethod('/api/phone-numbers');

      if (!res.ok) {
        const errorData = await res.json() as { error?: string };
        throw new Error(errorData.error || 'Failed to disconnect phone number');
      }

      setPhoneNumber(null);
      toast.success('Phone number disconnected successfully!');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'An unexpected error occurred.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleAgentAssignment = async (agentId: string | null) => {
    setIsUpdatingAgent(true);
    try {
      const res = await patch('/api/phone-numbers', {
        inbound_agent_id: agentId
      });

      if (!res.ok) {
        const errorData = await res.json() as { error?: string };
        throw new Error(errorData.error || 'Failed to update inbound agent');
      }

      setPhoneNumber(prev => prev ? { ...prev, inbound_agent_id: agentId || undefined } : null);
      toast.success(agentId ? 'Inbound agent assigned successfully!' : 'Inbound agent removed successfully!');
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'An unexpected error occurred.');
    } finally {
      setIsUpdatingAgent(false);
    }
  };



    const selectedAgent = agents.find(agent => agent.id === phoneNumber?.inbound_agent_id);

  const TwilioInstructions = () => (
    <div className="flex items-start p-4 mt-6 bg-blue-50 dark:bg-blue-900/20 rounded-lg border border-blue-200 dark:border-blue-500/30">
      <Info className="h-5 w-5 mr-3 text-blue-500 dark:text-blue-400 flex-shrink-0 mt-0.5" />
      <div className="text-sm text-gray-600 dark:text-gray-300">
        <p className="font-semibold text-gray-800 dark:text-white mb-2">Important Twilio Setup Requirements</p>
        <ul className="list-disc list-inside space-y-1">
          <li>Your <strong>Account SID</strong> and <strong>Auth Token</strong> are on the main page of your <a href="https://console.twilio.com/" target="_blank" rel="noopener noreferrer" className="text-blue-600 dark:text-blue-400 hover:underline">Twilio Console</a>.</li>
          <li>Use a <strong>Phone Number</strong> that you have purchased from Twilio.</li>
          <li><strong>Paid Account Required:</strong> You must have a paid Twilio account to make calls to any phone number.</li>
          <li><strong>Enable Geo Permissions:</strong> Make sure you enable geo locations you want to call in your <a href="https://console.twilio.com/us1/develop/voice/settings/geo-permissions" target="_blank" rel="noopener noreferrer" className="text-blue-600 dark:text-blue-400 hover:underline">Twilio Dashboard</a>.</li>
        </ul>
      </div>
    </div>
  );

  return (
    <div className="p-4 sm:p-6 lg:p-8 bg-gray-50 dark:bg-gray-900 min-h-screen">
      <div className="max-w-4xl mx-auto">
        <div className="mb-8">
          <h1 className="text-4xl font-bold text-gray-900 dark:text-gray-100 tracking-tight mb-2">Phone Number Management</h1>
          <p className="text-lg text-gray-600 dark:text-gray-400">Connect your Twilio phone number and configure inbound call handling</p>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center py-20">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-indigo-600"></div>
          </div>
        ) : phoneNumber ? (
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Phone Number Status Card */}
              <Card className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700">
                <CardHeader>
                  <div className="flex items-center space-x-3">
                    <div className="p-2 bg-green-100 dark:bg-green-900/20 rounded-lg">
                      <Phone className="h-6 w-6 text-green-600 dark:text-green-400" />
                    </div>
                    <div>
                      <CardTitle className="text-gray-900 dark:text-gray-100">Connected Phone Number</CardTitle>
                      <CardDescription>Active and ready for calls</CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="p-4 bg-gray-50 dark:bg-gray-700/50 rounded-lg border">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-2xl font-bold text-gray-900 dark:text-gray-100">{phoneNumber.number}</p>
                        <p className="text-sm text-gray-500 dark:text-gray-400">{phoneNumber.name}</p>
                      </div>
                      <div className="flex items-center space-x-2">
                        <CheckCircle className="h-5 w-5 text-green-500" />
                        <span className="text-sm font-medium text-green-600 dark:text-green-400">Connected</span>
                      </div>
                    </div>
                  </div>
                </CardContent>
                <CardFooter>
                  <Button
                    variant="destructive"
                    onClick={handleDisconnectNumber}
                    disabled={isSubmitting}
                    className="w-full"
                  >
                    {isSubmitting ? 'Disconnecting...' : 'Disconnect Number'}
                  </Button>
                </CardFooter>
              </Card>

              {/* Inbound Agent Configuration Card */}
              <Card className="bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700">
                <CardHeader>
                  <div className="flex items-center space-x-3">
                    <div className="p-2 bg-indigo-100 dark:bg-indigo-900/20 rounded-lg">
                      <Bot className="h-6 w-6 text-indigo-600 dark:text-indigo-400" />
                    </div>
                    <div>
                      <CardTitle className="text-gray-900 dark:text-gray-100">Inbound Call Agent</CardTitle>
                      <CardDescription>Choose which agent handles incoming calls</CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  {agents.length === 0 ? (
                    <div className="text-center py-8">
                      <AlertCircle className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                      <p className="text-gray-500 dark:text-gray-400 mb-2">No agents available</p>
                      <p className="text-sm text-gray-400 dark:text-gray-500">Create an agent first to handle inbound calls</p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                        Select Agent for Inbound Calls
                      </label>
                      <Select
                        value={phoneNumber.inbound_agent_id || ''}
                        onValueChange={(value: string) => handleAgentAssignment(value === 'none' ? null : value)}
                        disabled={isUpdatingAgent}
                      >
                        <SelectTrigger className="w-full text-left">
                          <SelectValue placeholder="Choose an agent...">
                            {selectedAgent ? (
                              <div className="flex items-center space-x-2">
                                <Bot className="h-4 w-4 text-gray-500" />
                                <span >{selectedAgent.name}</span>
                              </div>
                            ) : (
                              <span className="text-gray-500">No agent assigned</span>
                            )}
                          </SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">No agent assigned</SelectItem>
                          {agents.map((agent) => (
                            <SelectItemWithDescription key={agent.id} value={agent.id} description={agent.description}>
                              {agent.name}
                            </SelectItemWithDescription>
                          ))}
                        </SelectContent>
                      </Select>

                      {isUpdatingAgent && (
                        <div className="flex items-center space-x-2 text-sm text-gray-500 dark:text-gray-400 pt-2">
                          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-gray-900 dark:border-gray-100"></div>
                          <span>Updating agent...</span>
                        </div>
                      )}
                      {!selectedAgent && !isUpdatingAgent && (
                        <div className="p-3 bg-gray-50 dark:bg-gray-700/50 rounded-lg border text-center">
                          <p className="text-sm text-gray-500 dark:text-gray-400">No agent is currently assigned to handle inbound calls.</p>
                        </div>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
            <TwilioInstructions />
          </div>
        ) : (
          <Card className="max-w-2xl mx-auto bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700">
            <CardHeader>
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-blue-100 dark:bg-blue-900/20 rounded-lg">
                  <Settings className="h-6 w-6 text-blue-600 dark:text-blue-400" />
                </div>
                <div>
                  <CardTitle className="text-gray-900 dark:text-gray-100">Connect Your Phone Number</CardTitle>
                  <CardDescription>Provide your Twilio credentials to connect your existing phone number</CardDescription>
                </div>
              </div>
            </CardHeader>
            <form onSubmit={handleConnectNumber}>
              <CardContent className="space-y-6">
                                <TwilioInstructions />
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="name" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Friendly Name</label>
                    <Input
                      id="name"
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g., Sales Hotline"
                      required
                    />
                  </div>
                  <div>
                    <label htmlFor="number" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Phone Number</label>
                    <Input
                      id="number"
                      type="tel"
                      value={number}
                      onChange={(e) => setNumber(e.target.value)}
                      placeholder="+15551234567"
                      required
                    />
                  </div>
                </div>
                
                <div>
                  <label htmlFor="twilioAccountSid" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Twilio Account SID</label>
                  <Input
                    id="twilioAccountSid"
                    type="text"
                    value={twilioAccountSid}
                    onChange={(e) => setTwilioAccountSid(e.target.value)}
                    placeholder="AC..."
                    required
                  />
                </div>
                
                <div>
                  <label htmlFor="twilioAuthToken" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Twilio Auth Token</label>
                  <Input
                    id="twilioAuthToken"
                    type="password"
                    value={twilioAuthToken}
                    onChange={(e) => setTwilioAuthToken(e.target.value)}
                    placeholder="Your Twilio Auth Token"
                    required
                  />
                </div>
              </CardContent>
              <CardFooter>
                <Button type="submit" disabled={isSubmitting} className="w-full">
                  {isSubmitting ? 'Connecting...' : 'Connect Number'}
                </Button>
              </CardFooter>
            </form>
          </Card>
        )}
      </div>
    </div>
  );
}
