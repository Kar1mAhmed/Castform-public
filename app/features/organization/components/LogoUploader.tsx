'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import { Upload } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Field, Spinner } from '@/features/shared/ui';

const ALLOWED_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
const MAX_SIZE = 5 * 1024 * 1024; // 5MB

interface LogoUploaderProps {
  /** Resolves `true` when the upload succeeded (the selection is then cleared). */
  onUpload: (file: File) => Promise<boolean>;
}

/** Pick, validate, preview and upload a new logo. */
export function LogoUploader({ onUpload }: LogoUploaderProps) {
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  // Release the preview URL when it is replaced or on unmount.
  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const clear = () => {
    setFile(null);
    setPreviewUrl(null);
  };

  const handleSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const selected = event.target.files?.[0];
    if (!selected) return;
    if (!ALLOWED_TYPES.includes(selected.type)) {
      toast.error('Invalid file type. Only JPEG, PNG, and WebP are allowed.');
      return;
    }
    if (selected.size > MAX_SIZE) {
      toast.error('File too large. Maximum size is 5MB.');
      return;
    }
    setFile(selected);
    setPreviewUrl(URL.createObjectURL(selected));
  };

  const handleUpload = async () => {
    if (!file) return;
    setIsUploading(true);
    try {
      if (await onUpload(file)) clear();
    } finally {
      setIsUploading(false);
    }
  };

  if (!file) {
    return (
      <Field
        id="logo-file"
        label="Upload New Logo"
        hint="Supported formats: JPEG, PNG, WebP. Maximum size: 5MB."
      >
        <Input
          id="logo-file"
          type="file"
          accept="image/jpeg,image/jpg,image/png,image/webp"
          onChange={handleSelect}
          aria-describedby="logo-file-hint"
        />
      </Field>
    );
  }

  return (
    <section aria-labelledby="new-logo-heading" className="space-y-4">
      <h3 id="new-logo-heading" className="text-sm font-medium text-gray-700 dark:text-gray-300">
        Upload New Logo
      </h3>
      <div className="flex items-center gap-4 rounded-lg border border-gray-300 p-4 dark:border-gray-600">
        {previewUrl && (
          <div className="relative h-16 w-16 overflow-hidden rounded-lg bg-gray-100 dark:bg-gray-700">
            <Image
              src={previewUrl}
              alt="Logo preview"
              fill
              className="object-contain"
              unoptimized
            />
          </div>
        )}
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium text-gray-900 dark:text-white">{file.name}</p>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            {(file.size / 1024 / 1024).toFixed(2)} MB
          </p>
        </div>
      </div>
      <div className="flex gap-3">
        <Button onClick={handleUpload} disabled={isUploading} className="flex-1">
          {isUploading ? (
            <Spinner size="sm" label={null} className="mr-2 text-current" />
          ) : (
            <Upload className="mr-2 h-4 w-4" aria-hidden="true" />
          )}
          {isUploading ? 'Uploading...' : 'Upload Logo'}
        </Button>
        <Button onClick={clear} variant="outline" disabled={isUploading}>
          Cancel
        </Button>
      </div>
    </section>
  );
}
