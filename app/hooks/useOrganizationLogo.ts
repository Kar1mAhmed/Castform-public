import { useState, useEffect } from 'react'

interface OrganizationData {
  logoUrl: string | null
  organizationName: string | null
}

export function useOrganizationLogo() {
  const [logoUrl, setLogoUrl] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const objectUrl: string | null = null;
    const fetchLogo = async () => {
      try {
        const response = await fetch('/api/organization/logo')
        if (response.ok) {
          const data = await response.json() as OrganizationData
          if (data.logoUrl) {
            try {
              const imageResponse = await fetch(`/api/organization/logo-url?key=${data.logoUrl}`);
              if (imageResponse.ok) {
                const blob = await imageResponse.blob();
                const objectUrl = URL.createObjectURL(blob);
                setLogoUrl(objectUrl);
              } else {
                setLogoUrl(null);
              }
            } catch (e) {
              console.error('Failed to fetch logo image blob', e);
              setLogoUrl(null);
            }
          } else {
            setLogoUrl(null);
          }
        }
      } catch (error) {
        console.error('Error fetching organization logo:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchLogo();

    return () => {
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [])

  return { logoUrl, loading }
}
