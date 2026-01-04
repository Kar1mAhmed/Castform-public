/**
 * API client wrapper that automatically includes the active context header
 * This ensures all API calls respect the current team context
 */

export interface ApiRequestOptions extends RequestInit {
  includeContext?: boolean; // Default: true
}

/**
 * Custom fetch wrapper that automatically includes the X-Active-Context header
 * This version reads from localStorage and context provider
 */
export async function apiClient(url: string, options: ApiRequestOptions = {}): Promise<Response> {
  const { includeContext = true, headers = {}, ...restOptions } = options;
  
  // Get active context from localStorage (set by ContextProvider)
  let activeContext = 'personal';
  if (typeof window !== 'undefined') {
    const savedContext = localStorage.getItem('activeContext');
    if (savedContext) {
      activeContext = savedContext;
    }
  }
  
  // Prepare headers
  const requestHeaders: Record<string, string> = {
    'Content-Type': 'application/json',
    ...headers as Record<string, string>
  };
  
  // Add context header if needed and not in personal mode
  if (includeContext && activeContext !== 'personal') {
    requestHeaders['x-active-context'] = activeContext;
    console.log(`🔄 API Call: ${url} with team context: ${activeContext}`);
  } else {
    console.log(`🔄 API Call: ${url} with personal context`);
  }
  
  return fetch(url, {
    ...restOptions,
    headers: requestHeaders
  });
}



export function useApiClient() {
  const apiClientWithContext = async (url: string, options: ApiRequestOptions = {}): Promise<Response> => {
    return apiClient(url, options);
  };
  
  return {
    apiClient: apiClientWithContext,
    get: (url: string, options?: ApiRequestOptions) => 
      apiClientWithContext(url, { ...options, method: 'GET' }),
      
    post: (url: string, data?: any, options?: ApiRequestOptions) => 
      apiClientWithContext(url, { 
        ...options, 
        method: 'POST', 
        body: data ? JSON.stringify(data) : undefined 
      }),
      
    put: (url: string, data?: any, options?: ApiRequestOptions) => 
      apiClientWithContext(url, { 
        ...options, 
        method: 'PUT', 
        body: data ? JSON.stringify(data) : undefined 
      }),
      
    delete: (url: string, data?: any, options?: ApiRequestOptions) => 
      apiClientWithContext(url, { 
        ...options, 
        method: 'DELETE', 
        body: data ? JSON.stringify(data) : undefined 
      }),
      
    patch: (url: string, data?: any, options?: ApiRequestOptions) => 
      apiClientWithContext(url, { 
        ...options, 
        method: 'PATCH', 
        body: data ? JSON.stringify(data) : undefined 
      })
  };
}
