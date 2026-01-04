'use client';

import { useState, useEffect } from 'react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { promptTemplates, PromptTemplate } from '../../lib/prompt-templates';
import { Agent } from '@/lib/types';
import { useApiClient } from '@/lib/api-client';

interface AgentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAgentSaved: (agent: Agent) => void;
  agent?: Agent | null; // If provided, we're editing; if not, we're creating
}

const transcribers = {
  deepgram: ['nova-2', 'nova-3'],
};

const models = {
  openai: ['gpt-4o-mini', 'gpt-4o', 'gpt-4-turbo', 'gpt-3.5-turbo'],
  anthropic: [
    'claude-3-5-sonnet-20241022',
    'claude-3-5-haiku-20241022',
    'claude-3-7-sonnet-20250219'
  ],
  google: ['gemini-1.5-pro-latest', 'gemini-1.5-flash-latest'],
  'deep-seek': ['deepseek-r1-distill-llama-70b'],
  mistral: ['mistral-saba-24b'],
};

// Model pricing per minute
const modelPricing: Record<string, number> = {
  // OpenAI models
  'gpt-4o-mini': 0.003,
  'gpt-4o': 0.021,
  'gpt-4-turbo': 0.018,
  'gpt-3.5-turbo': 0.003,
  
  // Anthropic models

  'claude-3-5-sonnet-20241022': 0.027,
  'claude-3-5-haiku-20241022': 0.027,
  'claude-3-7-sonnet-20250219': 0.027,
  
  // Google models
  'gemini-1.5-pro-latest': 0.027,
  'gemini-1.5-flash-latest': 0.027,
  
  // DeepSeek models
  'deepseek-r1-distill-llama-70b': 0.003,
  
  // Mistral models
  'mistral-saba-24b': 0.0006,
  
  // Groq models
  'llama-3.3-70b-versatile': 0.006,
  'llama-3.1-405b-reasoning': 0.006,
  'llama-3.1-8b-instant': 0.006,
  'llama3-8b-8192': 0.006,
  'llama3-70b-8192': 0.006,
  'gemma2-9b-it': 0.006,
};

// Helper function to get model display name with pricing
const getModelDisplayName = (modelId: string): string => {
  const price = modelPricing[modelId];
  if (price !== undefined) {
    return `${modelId} ($${price.toFixed(4)}/min)`;
  }
  return modelId;
};

// ElevenLabs voices organized by language and gender
const voices = {
  '11labs': {
    // English Female
    '1Vfh5513FvFZwXQWbXEP': 'Melissa_EH (American Female)',
    'wrxvN1LZJIfL3HHvffqe': 'Bella (American Female)',
    'fQ74DTbwd8TiAJFxu9v8': 'Kimber K (Female)',
    'kdnRe2koJdOK4Ovxn2DI': 'Female Voice 4',
    'S2fYVrVpl5QYHVJ1LkgT': 'Female Voice 5',
    'W1d4m7LAGL3h893M1atp': 'Vexa (Female)',
    
    // English Male
    'J5iaaqzR5zn6HFG4jV3b': 'Joseph (American Male)',
    
    // Swedish
    '7UMEOkIJdI4hjmR2SWNq': 'Paul (Swedish)',
    '5kN3CFEeRreSoAQlWcb9': 'Cornelia (Swedish)',
    '2dhHLsmg0MVma2t041qT': 'Johannes (Swedish)',
    'Dm2pqleCzqJpMQgIh5nm': 'Alex (Swedish)',
    'SR5PqrZCNyNgSyTEWnLu': 'Niklas Neumann (Swedish)',
    'aV6RoO53eIRcDLcrLZpr': 'Isak (Swedish)',
    'otF9rqKzRHFgfwf6serQ': 'Sanna (Swedish)',
    'P7VP2Nz77na387GG9r4V': 'Chris (Swedish)',
    
    // Danish
    '6SjhOkgKPuHxm8q0eIyp': 'Christian (Danish)',
    
    // German
    'jfwdd64Nlhnj6vcFqRHZ': 'Fredrick (German)',
    'h6uBOiAjLKklte8hdYio': 'Andreas (German)',
    '5XpnZmJA35ZNSAZfsjaz': 'Frida (German)',
  }
};

// Language options
const languages = {
  'en': 'English',
  'sv': 'Swedish',
  'da': 'Danish', 
  'de': 'German',
  'nl': 'Dutch'
};

type TranscriberProvider = keyof typeof transcribers;
type ModelProvider = keyof typeof models;
type VoiceProvider = '11labs';
type LanguageCode = keyof typeof languages;

export default function AgentModal({
  isOpen,
  onClose,
  onAgentSaved,
  agent,
}: AgentModalProps) {
  const isEditing = !!agent;
  const { post, patch } = useApiClient();
  
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [agentGoal, setAgentGoal] = useState('');
  const [websiteUrl, setWebsiteUrl] = useState('');
  const [websiteSummary, setWebsiteSummary] = useState('');
  const [tone, setTone] = useState('neutral');
  const [pacing, setPacing] = useState('normal');
  const [transcriberProvider, setTranscriberProvider] =
    useState<TranscriberProvider>('deepgram');
  const [transcriberModel, setTranscriberModel] = useState('nova-2');
  const [modelProvider, setModelProvider] = useState<ModelProvider>('openai');
  const [modelName, setModelName] = useState('gpt-4o');
  const [voiceProvider, setVoiceProvider] = useState<VoiceProvider>('11labs');
  const [voiceId, setVoiceId] = useState('1Vfh5513FvFZwXQWbXEP');
  const [language, setLanguage] = useState<LanguageCode>('en');
  const [firstMessage, setFirstMessage] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSummarizing, setIsSummarizing] = useState(false);
  const [tool, setTool] = useState('none');

  // Reset form when modal opens/closes or agent changes
  useEffect(() => {
    if (isOpen) {
      if (agent) {
        // Editing mode - populate with agent data
        setName(agent.name);
        setDescription(agent.description || '');
        setAgentGoal(agent.agent_goal || '');
        setWebsiteUrl(agent.website_url || '');
        setWebsiteSummary(agent.website_summary || '');
        setTone(agent.tone || 'neutral');
        setPacing(agent.pacing || 'normal');
        setTranscriberProvider(agent.transcriber_provider as TranscriberProvider);
        setTranscriberModel(agent.transcriber_model);
        setModelProvider(agent.model_provider as ModelProvider);
        setModelName(agent.model_name);
        setVoiceProvider('11labs'); // Always use 11labs now
        // Check if the voice ID exists in our ElevenLabs voices, if not use default
        const validVoiceId = Object.keys(voices['11labs']).includes(agent.voice_id) 
          ? agent.voice_id 
          : '1Vfh5513FvFZwXQWbXEP';
        setVoiceId(validVoiceId);
        setLanguage((agent as any).language || 'en');
        setFirstMessage(agent.first_message || '');
        setTool(agent.tool || 'none');
      } else {
        // Creating mode - reset to defaults
        setName('');
        setDescription('');
        setAgentGoal('');
        setWebsiteUrl('');
        setWebsiteSummary('');
        setTone('neutral');
        setPacing('normal');
        setTranscriberProvider('deepgram');
        setTranscriberModel('nova-2');
        setModelProvider('openai');
        setModelName('gpt-4o');
        setVoiceProvider('11labs');
        setVoiceId('1Vfh5513FvFZwXQWbXEP');
        setLanguage('en');
        setFirstMessage('');
        setTool('none');
      }
    }
  }, [isOpen, agent]);

  const handleProviderChange = <T extends TranscriberProvider | ModelProvider | VoiceProvider>(
    value: T,
    setter: React.Dispatch<React.SetStateAction<T>>,
    modelSetter: React.Dispatch<React.SetStateAction<string>>,
    modelMap: Record<string, string[]>
  ) => {
    setter(value);
    modelSetter(modelMap[value][0]);
  };

  const handleSummarize = async () => {
    if (!websiteUrl) {
      toast.error('Please enter a website URL to summarize.');
      return;
    }
    setIsSummarizing(true);
    try {
      const response = await post('/api/summarize', { url: websiteUrl });

      if (response.ok) {
        const data = await response.json() as { summary: string };
        setWebsiteSummary(data.summary);
        toast.success('Website summarized successfully!');
      } else {
        toast.error('Failed to summarize website.');
      }
    } catch (error) {
      toast.error('Error summarizing website.');
    } finally {
      setIsSummarizing(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    const payload = {
      ...(isEditing && { id: agent.id }),
      name,
      description,
      agent_goal: agentGoal,
      website_url: websiteUrl,
      website_summary: websiteSummary,
      tone,
      pacing,
      tool,
      transcriber_provider: transcriberProvider,
      transcriber_model: transcriberModel,
      model_provider: modelProvider,
      model_name: modelName,
      voice_provider: voiceProvider,
      voice_id: voiceId,
      language: language,
      first_message: firstMessage,
    };

    try {
      const response = isEditing 
        ? await patch('/api/agents', payload)
        : await post('/api/agents', payload);

      if (!response.ok) {
        const errorData = await response.json() as { error: string };
        toast.error(errorData.error || `An unknown error occurred while ${isEditing ? 'updating' : 'creating'} the agent.`);
        return;
      }

      const result = await response.json() as { agent?: Agent };
      toast.success(`Agent ${isEditing ? 'updated' : 'created'} successfully!`);
      
      if (isEditing) {
        // For editing, we need to fetch the updated agent or construct it
        onAgentSaved({ ...agent, ...payload } as Agent);
      } else {
        // For creating, the API returns the new agent
        onAgentSaved(result.agent!);
      }
      
      onClose();
    } catch (err: any) {
      toast.error('A network error occurred. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-75 z-50 flex justify-center items-center p-4">
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl w-full max-w-3xl border border-gray-200 dark:border-gray-700 max-h-[90vh] flex flex-col">
        <div className="flex justify-between items-center p-6 border-b border-gray-200 dark:border-gray-700">
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
            {isEditing ? 'Edit Agent' : 'Create New Agent'}
          </h2>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-800 dark:text-gray-400 dark:hover:text-white">&times;</button>
        </div>

        <form onSubmit={handleSubmit} className="flex-grow overflow-y-auto p-6">
          <div className="space-y-8">
            {/* Section 1: Agent Identity */}
            <div className="p-6 bg-slate-50 dark:bg-gray-900/50 rounded-lg border border-gray-200 dark:border-gray-700">
              <h3 className="text-lg font-semibold text-indigo-600 dark:text-indigo-400 mb-4">Agent Identity</h3>
              <div className="space-y-4">
                <div>
                  <label htmlFor="name" className="block text-sm font-medium text-slate-700 dark:text-gray-300 mb-1">Name</label>
                  <input 
                    id="name" 
                    value={name} 
                    onChange={e => setName(e.target.value)} 
                    required 
                    className="w-full bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md p-2 focus:ring-2 focus:ring-indigo-500 text-slate-900 dark:text-white" 
                  />
                </div>
                <div>
                  <label htmlFor="description" className="block text-sm font-medium text-slate-700 dark:text-gray-300 mb-1">Description (Optional)</label>
                  <textarea 
                    id="description" 
                    value={description} 
                    onChange={e => setDescription(e.target.value)} 
                    className="w-full bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md p-2 focus:ring-2 focus:ring-indigo-500 text-slate-900 dark:text-white" 
                    rows={2}
                  />
                </div>
              </div>
            </div>

            {/* Section 2: Behavior & Knowledge */}
            <div className="p-6 bg-slate-50 dark:bg-gray-900/50 rounded-lg border border-gray-200 dark:border-gray-700">
              <h3 className="text-lg font-semibold text-indigo-600 dark:text-indigo-400 mb-4">Behavior & Knowledge</h3>
              <div className="space-y-4">
                <div>
                  <div>
                    <label htmlFor="promptTemplate" className="block text-sm font-medium text-slate-700 dark:text-gray-300 mb-1">Prompt Template (Optional)</label>
                    <select 
                      id="promptTemplate" 
                      onChange={e => {
                        const selectedTemplate = promptTemplates.find((t: PromptTemplate) => t.id === e.target.value);
                        if (selectedTemplate) {
                          setAgentGoal(selectedTemplate.prompt);
                        }
                      }}
                      className="w-full bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md p-2 focus:ring-2 focus:ring-indigo-500 text-slate-900 dark:text-white mb-2"
                    >
                      <option value="">Select a template...</option>
                      {promptTemplates.map((template: PromptTemplate) => (
                        <option key={template.id} value={template.id}>{template.name}</option>
                      ))}
                    </select>
                  </div>
                  <label htmlFor="agentGoal" className="block text-sm font-medium text-slate-700 dark:text-gray-300 mb-1">Agent Prompt</label>
                  <textarea 
                    id="agentGoal" 
                    value={agentGoal} 
                    onChange={e => setAgentGoal(e.target.value)} 
                    required 
                    className="w-full bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md p-2 focus:ring-2 focus:ring-indigo-500 text-slate-900 dark:text-white" 
                    rows={3} 
                    placeholder="e.g., Schedule appointments for a dental clinic."
                  />
                </div>
                <div>
                  <label htmlFor="websiteUrl" className="block text-sm font-medium text-slate-700 dark:text-gray-300 mb-1">Website for Knowledge (Optional)</label>
                  <div className="flex items-center space-x-2">
                    <input 
                      type="url" 
                      id="websiteUrl" 
                      value={websiteUrl} 
                      onChange={e => setWebsiteUrl(e.target.value)} 
                      className="block w-full bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md p-2 focus:ring-2 focus:ring-indigo-500 text-slate-900 dark:text-white" 
                      placeholder="https://example.com" 
                    />
                    <Button 
                      type="button" 
                      onClick={handleSummarize} 
                      disabled={isSummarizing || !websiteUrl} 
                      className="whitespace-nowrap bg-purple-600 hover:bg-purple-700 disabled:opacity-50 h-10 px-4 rounded-md"
                    >
                      {isSummarizing ? 'Summarizing...' : 'Get Summary'}
                    </Button>
                  </div>
                </div>
                {websiteSummary && (
                  <div className="p-3 bg-slate-100 dark:bg-gray-700/50 border border-slate-200 dark:border-gray-600 rounded-md">
                    <p className="text-sm text-slate-600 dark:text-gray-300">{websiteSummary}</p>
                  </div>
                )}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="tone" className="block text-sm font-medium text-slate-700 dark:text-gray-300 mb-1">Tone</label>
                    <select 
                      id="tone" 
                      value={tone} 
                      onChange={e => setTone(e.target.value)} 
                      className="w-full bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md p-2 focus:ring-2 focus:ring-indigo-500 text-slate-900 dark:text-white"
                    >
                      <option>neutral</option>
                      <option>formal</option>
                      <option>friendly</option>
                      <option>assertive</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="pacing" className="block text-sm font-medium text-slate-700 dark:text-gray-300 mb-1">Pacing</label>
                    <select 
                      id="pacing" 
                      value={pacing} 
                      onChange={e => setPacing(e.target.value)} 
                      className="w-full bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md p-2 focus:ring-2 focus:ring-indigo-500 text-slate-900 dark:text-white"
                    >
                      <option>normal</option>
                      <option>slow</option>
                      <option>fast</option>
                    </select>
                  </div>
                </div>
              </div>
            </div>

            {/* Section 3: Technical Setup */}
            <div className="p-6 bg-slate-50 dark:bg-gray-900/50 rounded-lg border border-gray-200 dark:border-gray-700">
              <h3 className="text-lg font-semibold text-indigo-600 dark:text-indigo-400 mb-4">Technical Setup</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-gray-300 mb-1">Transcriber</label>
                  <select 
                    value={transcriberProvider} 
                    onChange={e => handleProviderChange(e.target.value as TranscriberProvider, setTranscriberProvider, setTranscriberModel, transcribers)} 
                    className="w-full bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md p-2 mb-2 text-slate-900 dark:text-white"
                  >
                    {(Object.keys(transcribers) as TranscriberProvider[]).map(p => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>
                  <select 
                    value={transcriberModel} 
                    onChange={e => setTranscriberModel(e.target.value)} 
                    className="w-full bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md p-2 text-slate-900 dark:text-white"
                  >
                    {transcribers[transcriberProvider].map(m => (
                      <option key={m} value={m}>{m}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-gray-300 mb-1">Model</label>
                  <select 
                    value={modelProvider} 
                    onChange={e => handleProviderChange(e.target.value as ModelProvider, setModelProvider, setModelName, models)} 
                    className="w-full bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md p-2 mb-2 text-slate-900 dark:text-white"
                  >
                    {(Object.keys(models) as ModelProvider[]).map(p => (
                      <option key={p} value={p}>{p}</option>
                    ))}
                  </select>
                  <select 
                    value={modelName} 
                    onChange={e => setModelName(e.target.value)} 
                    className="w-full bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md p-2 text-slate-900 dark:text-white"
                  >
                    {models[modelProvider].map(m => (
                      <option key={m} value={m}>{getModelDisplayName(m)}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-gray-300 mb-1">Language</label>
                  <select 
                    value={language} 
                    onChange={e => setLanguage(e.target.value as LanguageCode)} 
                    className="w-full bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md p-2 mb-2 text-slate-900 dark:text-white"
                  >
                    {(Object.keys(languages) as LanguageCode[]).map(lang => (
                      <option key={lang} value={lang}>{languages[lang]}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-gray-300 mb-1">Voice (ElevenLabs)</label>
                  <select 
                    value={voiceId} 
                    onChange={e => setVoiceId(e.target.value)} 
                    className="w-full bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md p-2 text-slate-900 dark:text-white"
                  >
                    {Object.entries(voices['11labs']).map(([id, name]) => (
                      <option key={id} value={id}>{name}</option>
                    ))}
                  </select>
                  <p className="text-xs text-yellow-400 mt-1">
                    ⚠️ Make sure the selected voice can speak the language you picked
                  </p>
                </div>
              </div>
            </div>
            
            {/* Section 4: Tools */}
            <div className="p-6 bg-slate-50 dark:bg-gray-900/50 rounded-lg border border-gray-200 dark:border-gray-700">
              <h3 className="text-lg font-semibold text-indigo-600 dark:text-indigo-400 mb-4">Tools</h3>
              <div className="space-y-4">
                <div>
                  <label htmlFor="tool" className="block text-sm font-medium text-slate-700 dark:text-gray-300 mb-1">Select a tool</label>
                  <select 
                    id="tool" 
                    value={tool} 
                    onChange={e => setTool(e.target.value)} 
                    className="w-full bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md p-2 focus:ring-2 focus:ring-indigo-500 text-slate-900 dark:text-white"
                  >
                    <option value="none">None</option>
                    <option value="book_meeting">Book a Meeting</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Section 5: Conversation Hooks */}
            <div className="p-6 bg-slate-50 dark:bg-gray-900/50 rounded-lg border border-gray-200 dark:border-gray-700">
              <h3 className="text-lg font-semibold text-indigo-600 dark:text-indigo-400 mb-4">Conversation Hooks</h3>
              <div className="space-y-4">
                <div>
                  <label htmlFor="firstMessage" className="block text-sm font-medium text-slate-700 dark:text-gray-300 mb-1">First Message (Optional)</label>
                  <input 
                    id="firstMessage" 
                    value={firstMessage} 
                    onChange={e => setFirstMessage(e.target.value)} 
                    className="w-full bg-white dark:bg-gray-700 border border-gray-300 dark:border-gray-600 rounded-md p-2 focus:ring-2 focus:ring-indigo-500 text-slate-900 dark:text-white" 
                  />
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">Type {"{{name}}"} to insert the user name.</p>
                </div>
              </div>
            </div>
          </div>
          
          <div className="flex justify-end space-x-4 pt-8 sticky bottom-0 bg-white dark:bg-gray-800 py-4">
            <Button 
              type="button" 
              onClick={onClose} 
              variant="ghost"  
              className="mr-2"
            >
              Cancel
            </Button>
            <Button 
              type="submit" 
              disabled={isLoading} 
              className="bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50"
            >
              {isLoading ? `${isEditing ? 'Updating' : 'Creating'} Agent...` : `${isEditing ? 'Save Changes' : 'Create Agent'}`}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
