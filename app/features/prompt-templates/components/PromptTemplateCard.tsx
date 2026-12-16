'use client';

import { useEffect, useState } from 'react';
import { Check, Copy, FileText } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { PROMPT_VARIABLES, type PromptLibraryTemplate } from '@/lib/prompt-templates';
import { StatusPill } from '@/features/shared/ui';

export function PromptTemplateCard({ template }: { template: PromptLibraryTemplate }) {
  const [copied, setCopied] = useState(false);

  // Reset the "Copied!" label after 2 seconds.
  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 2000);
    return () => clearTimeout(timer);
  }, [copied]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(template.prompt);
      setCopied(true);
      toast.success('Template copied to clipboard!');
    } catch {
      toast.error('Failed to copy template');
    }
  };

  return (
    <Card className="w-full">
      <CardHeader>
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-3">
            <FileText className="mt-1 h-6 w-6 flex-shrink-0 text-primary" aria-hidden="true" />
            <div>
              <CardTitle className="text-xl">{template.name}</CardTitle>
              <CardDescription className="mt-1">{template.description}</CardDescription>
              <StatusPill tone="info" className="mt-2">
                {template.category}
              </StatusPill>
            </div>
          </div>
          <Button onClick={copy} variant="outline" size="sm" aria-live="polite">
            {copied ? (
              <Check className="mr-2 h-4 w-4" aria-hidden="true" />
            ) : (
              <Copy className="mr-2 h-4 w-4" aria-hidden="true" />
            )}
            {copied ? 'Copied!' : 'Copy Template'}
          </Button>
        </div>
      </CardHeader>
      <CardContent>
        <pre className="overflow-x-auto whitespace-pre-wrap rounded-lg bg-gray-50 p-4 font-mono text-sm text-gray-700 dark:bg-gray-800 dark:text-gray-300">
          {template.prompt}
        </pre>
        <div className="mt-4 rounded-lg border border-blue-200 bg-blue-50 p-3 dark:border-blue-800 dark:bg-blue-900/20">
          <h3 className="mb-2 font-medium text-blue-900 dark:text-blue-100">
            Available Variables:
          </h3>
          <dl className="space-y-1 text-sm text-blue-800 dark:text-blue-200">
            {PROMPT_VARIABLES.map((variable) => (
              <div key={variable.name} className="flex gap-1">
                <dt>
                  <code className="rounded bg-blue-100 px-1 dark:bg-blue-800">{variable.name}</code>
                </dt>
                <dd>- {variable.description}</dd>
              </div>
            ))}
          </dl>
        </div>
      </CardContent>
    </Card>
  );
}
