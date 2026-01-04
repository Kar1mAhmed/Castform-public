'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Upload, Trash2, Building2, Image as ImageIcon, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import Image from 'next/image'

interface OrganizationData {
  logoUrl: string | null
  organizationName: string | null
}

export default function OrganizationPage() {
  const [orgData, setOrgData] = useState<OrganizationData>({ logoUrl: null, organizationName: null })
  const [displayLogoUrl, setDisplayLogoUrl] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [uploading, setUploading] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [previewUrl, setPreviewUrl] = useState<string | null>(null)

  useEffect(() => {
    fetchOrganizationData();

    return () => {
      if (displayLogoUrl) {
        URL.revokeObjectURL(displayLogoUrl);
      }
    };
  }, []); // Note: displayLogoUrl is intentionally omitted to prevent re-running on its own change.

  const fetchOrganizationData = async () => {
    try {
      const response = await fetch('/api/organization/logo')
      if (response.ok) {
        const data = await response.json() as OrganizationData;
        setOrgData(data);
        if (displayLogoUrl) {
          URL.revokeObjectURL(displayLogoUrl);
        }
        if (data.logoUrl) {
          try {
            const imageResponse = await fetch(`/api/organization/logo-url?key=${data.logoUrl}`);
            if (imageResponse.ok) {
              const blob = await imageResponse.blob();
              const objectUrl = URL.createObjectURL(blob);
              setDisplayLogoUrl(objectUrl);
            } else {
              setDisplayLogoUrl(null);
            }
          } catch (e) {
            console.error('Failed to fetch logo image blob', e);
            setDisplayLogoUrl(null);
          }
        } else {
          setDisplayLogoUrl(null);
        }
      }
    } catch (error) {
      console.error('Error fetching organization data:', error)
      toast.error('Failed to load organization data')
    } finally {
      setLoading(false)
    }
  }

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (file) {
      // Validate file type
      const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp']
      if (!allowedTypes.includes(file.type)) {
        toast.error('Invalid file type. Only JPEG, PNG, and WebP are allowed.')
        return
      }

      // Validate file size (max 5MB)
      const maxSize = 5 * 1024 * 1024 // 5MB
      if (file.size > maxSize) {
        toast.error('File too large. Maximum size is 5MB.')
        return
      }

      setSelectedFile(file)
      
      // Create preview URL
      const url = URL.createObjectURL(file)
      setPreviewUrl(url)
    }
  }

  const handleUpload = async () => {
    if (!selectedFile) return

    setUploading(true)
    try {
      const formData = new FormData()
      formData.append('logo', selectedFile)

      const response = await fetch('/api/organization/logo', {
        method: 'POST',
        body: formData,
      })

      if (response.ok) {
        toast.success('Logo uploaded successfully!');
        fetchOrganizationData(); // Refetch to get the new blob URL
        setSelectedFile(null);
        if (previewUrl) {
          URL.revokeObjectURL(previewUrl);
          setPreviewUrl(null);
        }
      } else {
        const result = await response.json() as { error?: string };
        toast.error(result.error || 'Failed to upload logo');
      }
    } catch (error) {
      console.error('Upload error:', error)
      toast.error('Failed to upload logo')
    } finally {
      setUploading(false)
    }
  }

  const handleDelete = async () => {
    if (!orgData.logoUrl) return

    setDeleting(true)
    try {
      const response = await fetch('/api/organization/logo', {
        method: 'DELETE',
      })

      const result = await response.json() as { success?: boolean; error?: string }

      if (response.ok) {
        toast.success('Logo deleted successfully!')
        setOrgData(prev => ({ ...prev, logoUrl: null }))
        // Trigger a page reload to update the navbar logo
        window.location.reload()
      } else {
        toast.error(result.error || 'Failed to delete logo')
      }
    } catch (error) {
      console.error('Delete error:', error)
      toast.error('Failed to delete logo')
    } finally {
      setDeleting(false)
    }
  }

  const cancelSelection = () => {
    setSelectedFile(null)
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl)
      setPreviewUrl(null)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Building2 className="h-8 w-8 text-blue-600" />
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Organization</h1>
          <p className="text-gray-600 dark:text-gray-400">Manage your organization branding and settings</p>
        </div>
      </div>

      <Card className="bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700">
        <CardHeader>
          <CardTitle className="text-gray-900 dark:text-white">Organization Logo</CardTitle>
          <CardDescription className="text-gray-600 dark:text-gray-400">
            Upload a custom logo to replace the default Castform logo in your dashboard navigation.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Current Logo Display */}
          <div>
            <Label className="text-sm font-medium text-gray-700 dark:text-gray-300">Current Logo</Label>
            <div className="mt-2 p-4 border-2 border-dashed border-gray-300 dark:border-gray-600 rounded-lg">
              {orgData.logoUrl ? (
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="relative w-16 h-16 bg-gray-100 dark:bg-gray-700 rounded-lg overflow-hidden">
                      {displayLogoUrl && (
                        <Image
                          src={displayLogoUrl}
                          alt="Organization Logo"
                          width={128}
                          height={128}
                          className="rounded-lg object-cover"
                        />
                      )}
                    </div>
                    <div>
                      <p className="text-sm font-medium text-gray-900 dark:text-white">Custom Logo</p>
                      <p className="text-xs text-gray-500 dark:text-gray-400">Currently displayed in navigation</p>
                    </div>
                  </div>
                  <Button
                    onClick={handleDelete}
                    disabled={deleting}
                    variant="destructive"
                    size="sm"
                  >
                    {deleting ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Deleting...
                      </>
                    ) : (
                      <>
                        <Trash2 className="w-4 h-4 mr-2" />
                        Delete
                      </>
                    )}
                  </Button>
                </div>
              ) : (
                <div className="text-center py-8">
                  <ImageIcon className="mx-auto h-12 w-12 text-gray-400" />
                  <p className="mt-2 text-sm text-gray-500 dark:text-gray-400">No custom logo uploaded</p>
                  <p className="text-xs text-gray-400 dark:text-gray-500">Default Castform logo is currently displayed</p>
                </div>
              )}
            </div>
          </div>

          {/* File Upload Section */}
          <div>
            <Label className="text-sm font-medium text-gray-700 dark:text-gray-300">Upload New Logo</Label>
            <div className="mt-2">
              {selectedFile ? (
                <div className="space-y-4">
                  {/* Preview */}
                  <div className="p-4 border border-gray-300 dark:border-gray-600 rounded-lg">
                    <div className="flex items-center gap-4">
                      {previewUrl && (
                        <div className="relative w-16 h-16 bg-gray-100 dark:bg-gray-700 rounded-lg overflow-hidden">
                          <Image
                            src={previewUrl}
                            alt="Logo Preview"
                            fill
                            className="object-contain"
                          />
                        </div>
                      )}
                      <div className="flex-1">
                        <p className="text-sm font-medium text-gray-900 dark:text-white">{selectedFile.name}</p>
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                          {(selectedFile.size / 1024 / 1024).toFixed(2)} MB
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Upload Actions */}
                  <div className="flex gap-3">
                    <Button
                      onClick={handleUpload}
                      disabled={uploading}
                      className="flex-1"
                    >
                      {uploading ? (
                        <>
                          <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                          Uploading...
                        </>
                      ) : (
                        <>
                          <Upload className="w-4 h-4 mr-2" />
                          Upload Logo
                        </>
                      )}
                    </Button>
                    <Button
                      onClick={cancelSelection}
                      variant="outline"
                      disabled={uploading}
                    >
                      Cancel
                    </Button>
                  </div>
                </div>
              ) : (
                <div>
                  <Input
                    type="file"
                    accept="image/jpeg,image/jpg,image/png,image/webp"
                    onChange={handleFileSelect}
                    className="mb-2"
                  />
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Supported formats: JPEG, PNG, WebP. Maximum size: 5MB.
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Guidelines */}
          <div className="bg-blue-50 dark:bg-blue-900/20 p-4 rounded-lg">
            <h4 className="text-sm font-medium text-blue-900 dark:text-blue-200 mb-2">Logo Guidelines</h4>
            <ul className="text-xs text-blue-800 dark:text-blue-300 space-y-1">
              <li>• Use a square or rectangular logo for best results</li>
              <li>• Recommended size: 120x28 pixels or similar aspect ratio</li>
              <li>• Use a transparent background (PNG) for best integration</li>
              <li>• Ensure good contrast for both light and dark themes</li>
            </ul>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
