import Image from 'next/image';
import { Image as ImageIcon, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface CurrentLogoProps {
  hasLogo: boolean;
  displayUrl: string | null;
  onDelete: () => void;
}

export function CurrentLogo({ hasLogo, displayUrl, onDelete }: CurrentLogoProps) {
  return (
    <section aria-labelledby="current-logo-heading">
      <h3
        id="current-logo-heading"
        className="text-sm font-medium text-gray-700 dark:text-gray-300"
      >
        Current Logo
      </h3>
      <div className="mt-2 rounded-lg border-2 border-dashed border-gray-300 p-4 dark:border-gray-600">
        {hasLogo ? (
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="relative h-16 w-16 overflow-hidden rounded-lg bg-gray-100 dark:bg-gray-700">
                {displayUrl && (
                  <Image
                    src={displayUrl}
                    alt="Organization logo"
                    width={128}
                    height={128}
                    className="rounded-lg object-cover"
                    unoptimized
                  />
                )}
              </div>
              <div>
                <p className="text-sm font-medium text-gray-900 dark:text-white">Custom Logo</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  Currently displayed in navigation
                </p>
              </div>
            </div>
            <Button onClick={onDelete} variant="destructive" size="sm">
              <Trash2 className="mr-2 h-4 w-4" aria-hidden="true" />
              Delete
            </Button>
          </div>
        ) : (
          <div className="py-8 text-center">
            <ImageIcon className="mx-auto h-12 w-12 text-gray-400" aria-hidden="true" />
            <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">No custom logo uploaded</p>
            <p className="text-xs text-gray-400 dark:text-gray-500">
              Default Castform logo is currently displayed
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
