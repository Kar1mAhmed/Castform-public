import { promptLibrary } from '@/lib/prompt-templates';
import { PromptTemplateCard } from '@/features/prompt-templates/components/PromptTemplateCard';
import { Alert, PageHeader } from '@/components/ui';

export default function PromptTemplatesPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <PageHeader
        title="Prompt Templates"
        description="Pre-built prompt templates to help you create effective AI agents quickly."
      />

      <div className="grid gap-6">
        {promptLibrary.map((template) => (
          <PromptTemplateCard key={template.id} template={template} />
        ))}
      </div>

      <Alert variant="warning" title="How to Use Templates:">
        <ol className="list-inside list-decimal space-y-1">
          <li>Click &quot;Copy Template&quot; to copy the prompt to your clipboard</li>
          <li>Go to your Agent creation/editing form</li>
          <li>Paste the template into the prompt field</li>
          <li>Customize the template with your specific requirements</li>
          <li>
            The system will automatically replace variables like {'{{name}}'} with actual customer
            data during calls
          </li>
        </ol>
      </Alert>
    </div>
  );
}
