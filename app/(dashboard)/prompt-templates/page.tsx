import { promptLibrary } from '@/lib/prompt-templates';
import { PromptTemplateCard } from '@/features/prompt-templates/components/PromptTemplateCard';
import { PageHeader } from '@/features/shared/ui';

export default function PromptTemplatesPage() {
  return (
    <div className="container mx-auto max-w-4xl space-y-8 p-4 sm:p-6">
      <PageHeader
        title="Prompt Templates"
        description="Pre-built prompt templates to help you create effective AI agents quickly."
      />

      <div className="grid gap-6">
        {promptLibrary.map((template) => (
          <PromptTemplateCard key={template.id} template={template} />
        ))}
      </div>

      <section className="rounded-lg border border-yellow-200 bg-yellow-50 p-4 dark:border-yellow-800 dark:bg-yellow-900/20">
        <h2 className="mb-2 font-medium text-yellow-900 dark:text-yellow-100">
          How to Use Templates:
        </h2>
        <ol className="list-inside list-decimal space-y-1 text-sm text-yellow-800 dark:text-yellow-200">
          <li>Click &quot;Copy Template&quot; to copy the prompt to your clipboard</li>
          <li>Go to your Agent creation/editing form</li>
          <li>Paste the template into the prompt field</li>
          <li>Customize the template with your specific requirements</li>
          <li>
            The system will automatically replace variables like {'{{name}}'} with actual customer
            data during calls
          </li>
        </ol>
      </section>
    </div>
  );
}
