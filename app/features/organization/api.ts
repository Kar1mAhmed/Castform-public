import { apiBlob, apiRequest } from '@/lib/api-client';

/** `GET /api/organization/logo` response. `logoUrl` is a storage key, not a URL. */
export interface OrganizationLogo {
  logoUrl: string | null;
  organizationName: string | null;
}

export const organizationApi = {
  /** `GET /api/organization/logo` */
  getLogo: () =>
    apiRequest<OrganizationLogo>('/api/organization/logo', {
      errorMessage: 'Failed to load organization data',
    }),

  /** `GET /api/organization/logo-url?key=` — the logo image itself. */
  getLogoImage: (key: string) => apiBlob(`/api/organization/logo-url?key=${key}`),

  /** `POST /api/organization/logo` (multipart, field `logo`). */
  uploadLogo: (file: File) => {
    const formData = new FormData();
    formData.append('logo', file);
    return apiRequest<unknown>('/api/organization/logo', {
      method: 'POST',
      body: formData,
      errorMessage: 'Failed to upload logo',
    });
  },

  /** `DELETE /api/organization/logo` */
  deleteLogo: () =>
    apiRequest<unknown>('/api/organization/logo', {
      method: 'DELETE',
      errorMessage: 'Failed to delete logo',
    }),
};

/**
 * Resolve the organization logo to an object URL (or `null` when none is set).
 * The caller owns the returned URL and must `URL.revokeObjectURL` it.
 */
export async function loadOrganizationLogoUrl(key: string | null): Promise<string | null> {
  if (!key) return null;
  try {
    const blob = await organizationApi.getLogoImage(key);
    return URL.createObjectURL(blob);
  } catch {
    return null;
  }
}
