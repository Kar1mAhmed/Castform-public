'use client';

import { useCallback, useEffect, useState } from 'react';
import { useResource } from '@/hooks/useResource';
import { loadOrganizationLogoUrl, organizationApi, type OrganizationLogo } from '../api';

export interface OrganizationBranding extends OrganizationLogo {
  /** Object URL of the logo image, ready for `<img src>`. */
  displayUrl: string | null;
}

async function loadBranding(): Promise<OrganizationBranding> {
  const logo = await organizationApi.getLogo();
  const displayUrl = await loadOrganizationLogoUrl(logo.logoUrl);
  return { ...logo, displayUrl };
}

/** Organization logo state plus upload / delete actions. Object URLs are revoked automatically. */
export function useOrganizationBranding() {
  const { data, error, isLoading, reload } = useResource(loadBranding);
  const [displayUrl, setDisplayUrl] = useState<string | null>(null);

  // Track the current object URL so the previous one is released.
  useEffect(() => {
    const url = data?.displayUrl ?? null;
    setDisplayUrl(url);
    return () => {
      if (url) URL.revokeObjectURL(url);
    };
  }, [data?.displayUrl]);

  const uploadLogo = useCallback(
    async (file: File) => {
      await organizationApi.uploadLogo(file);
      await reload();
    },
    [reload],
  );

  const deleteLogo = useCallback(async () => {
    await organizationApi.deleteLogo();
  }, []);

  return {
    logoKey: data?.logoUrl ?? null,
    organizationName: data?.organizationName ?? null,
    displayUrl,
    error,
    isLoading,
    reload,
    uploadLogo,
    deleteLogo,
  };
}
