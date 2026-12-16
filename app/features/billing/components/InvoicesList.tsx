import { ExternalLink, FileText } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  EmptyState,
} from '@/components/ui';
import { formatCents, formatDate } from '@/features/shared/lib/format';
import type { BillingInvoice } from '../api';

export function InvoicesList({ invoices }: { invoices: BillingInvoice[] }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <FileText className="h-5 w-5" aria-hidden="true" />
          <span>Recent Invoices</span>
        </CardTitle>
      </CardHeader>
      <CardContent>
        {invoices.length === 0 ? (
          <EmptyState icon={FileText} size="compact" title="No invoices yet" />
        ) : (
          <ul className="divide-y">
            {invoices.map((invoice) => (
              <li key={invoice.id} className="flex items-center justify-between py-3">
                <div>
                  <div className="font-medium capitalize">{invoice.invoice_type} Invoice</div>
                  <div className="text-sm text-muted-foreground">
                    {formatDate(invoice.created_at)}
                  </div>
                </div>
                <div className="flex items-center gap-3 text-right">
                  <div>
                    <div className="font-medium">{formatCents(invoice.amount)}</div>
                    <Badge variant={invoice.status === 'paid' ? 'success' : 'destructive'}>
                      {invoice.status}
                    </Badge>
                  </div>
                  {invoice.hosted_invoice_url && (
                    <Button variant="outline" size="icon-sm" asChild>
                      <a
                        href={invoice.hosted_invoice_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`Open ${invoice.invoice_type} invoice from ${formatDate(invoice.created_at)} (opens in a new tab)`}
                      >
                        <ExternalLink className="h-4 w-4" aria-hidden="true" />
                      </a>
                    </Button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
