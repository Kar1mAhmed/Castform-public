'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { getErrorMessage } from '@/lib/api-client';
import { useOrganizationBranding } from '@/features/organization/hooks/useOrganizationBranding';
import { CurrentLogo } from '@/features/organization/components/CurrentLogo';
import { LogoUploader } from '@/features/organization/components/LogoUploader';
import { ConfirmDialog, ErrorState, LoadingBlock, PageHeader } from '@/features/shared/ui';

function LogoGuidelines() {
  return (
    <div className="rounded-lg bg-blue-50 p-4 dark:bg-blue-900/20">
      <h3 className="mb-2 text-sm font-medium text-blue-900 dark:text-blue-200">Logo Guidelines</h3>
      <ul className="list-inside list-disc space-y-1 text-xs text-blue-800 dark:text-blue-300">
        <li>Use a square or rectangular logo for best results</li>
        <li>Recommended size: 120x28 pixels or similar aspect ratio</li>
        <li>Use a transparent background (PNG) for best integration</li>
        <li>Ensure good contrast for both light and dark themes</li>
      </ul>
    </div>
  );
}

export default function OrganizationPage() {
  const { logoKey, displayUrl, isLoading, error, reload, uploadLogo, deleteLogo } =
    useOrganizationBranding();
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const handleUpload = async (file: File) => {
    try {
      await uploadLogo(file);
      toast.success('Logo uploaded successfully!');
      return true;
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to upload logo'));
      return false;
    }
  };

  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      await deleteLogo();
      toast.success('Logo deleted successfully!');
      // Reload so the navigation picks up the default logo again.
      window.location.reload();
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to delete logo'));
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Organization"
        description="Manage your organization branding and settings"
      />

      <Card className="border-gray-200 bg-white dark:border-gray-700 dark:bg-gray-800">
        <CardHeader>
          <CardTitle className="text-xl text-gray-900 dark:text-white">Organization Logo</CardTitle>
          <CardDescription className="text-gray-600 dark:text-gray-400">
            Upload a custom logo to replace the default Castform logo in your dashboard navigation.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {isLoading ? (
            <LoadingBlock label="Loading logo..." />
          ) : error ? (
            <ErrorState title="Couldn't load your logo" message={error} onRetry={reload} />
          ) : (
            <>
              <CurrentLogo
                hasLogo={!!logoKey}
                displayUrl={displayUrl}
                onDelete={() => setConfirmDelete(true)}
              />
              <LogoUploader onUpload={handleUpload} />
            </>
          )}
          <LogoGuidelines />
        </CardContent>
      </Card>

      <ConfirmDialog
        open={confirmDelete}
        onOpenChange={setConfirmDelete}
        title="Delete custom logo?"
        description="Your dashboard navigation will show the default Castform logo again."
        confirmText="Delete Logo"
        loading={isDeleting}
        onConfirm={handleDelete}
      />
    </div>
  );
}
