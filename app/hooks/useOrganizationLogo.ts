'use client';

import { useEffect, useState } from 'react';
import { loadOrganizationLogoUrl, organizationApi } from '@/features/organization/api';

/** Object URL of the organization's custom logo (or `null`), for the dashboard navigation. */
export function useOrganizationLogo() {
  const [logoUrl, setLogoUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    let objectUrl: string | null = null;

    organizationApi
      .getLogo()
      .then((data) => loadOrganizationLogoUrl(data.logoUrl))
      .then((url) => {
        objectUrl = url;
        if (cancelled) {
          if (url) URL.revokeObjectURL(url);
          return;
        }
        setLogoUrl(url);
      })
      .catch(() => {
        // No custom logo: the default Castform logo is shown.
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, []);

  return { logoUrl, loading };
}
