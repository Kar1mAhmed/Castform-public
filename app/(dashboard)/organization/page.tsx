'use client';

import { useState } from 'react';
import { toast } from 'sonner';
import {
  Alert,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  ConfirmDialog,
  PageHeader,
} from '@/components/ui';
import { getErrorMessage } from '@/lib/api-client';
import { useOrganizationBranding } from '@/features/organization/hooks/useOrganizationBranding';
import { CurrentLogo } from '@/features/organization/components/CurrentLogo';
import { LogoUploader } from '@/features/organization/components/LogoUploader';
import { ErrorState, LoadingBlock } from '@/features/shared/ui';

function LogoGuidelines() {
  return (
    <Alert variant="info" title="Logo Guidelines">
      <ul className="list-inside list-disc space-y-1 text-xs">
        <li>Use a square or rectangular logo for best results</li>
        <li>Recommended size: 120x28 pixels or similar aspect ratio</li>
        <li>Use a transparent background (PNG) for best integration</li>
        <li>Ensure good contrast for both light and dark themes</li>
      </ul>
    </Alert>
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

      <Card>
        <CardHeader>
          <CardTitle className="text-xl">Organization Logo</CardTitle>
          <CardDescription>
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
