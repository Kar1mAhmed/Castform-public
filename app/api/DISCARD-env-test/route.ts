import { getRequestContext } from '@cloudflare/next-on-pages';
import { NextResponse } from 'next/server';

export const runtime = 'edge';

export async function GET() {
  try {
    const { env } = getRequestContext();
    
    console.log('🔍 Environment test route accessed');
    
    // Safely expose environment variables (hiding sensitive values)
    const envVars = {
      // URLs and basic config
      API_BASE_URL: env.API_BASE_URL || 'NOT_SET',
      AUTH_URL: env.AUTH_URL || 'NOT_SET',
      NEXTAUTH_URL: env.NEXTAUTH_URL || 'NOT_SET',
      NODE_ENV: env.NODE_ENV || 'NOT_SET',
      
      // Authentication (hide secrets)
      GOOGLE_CLIENT_ID: env.GOOGLE_CLIENT_ID ? `${env.GOOGLE_CLIENT_ID.substring(0, 20)}...` : 'NOT_SET',
      GOOGLE_CLIENT_SECRET: env.GOOGLE_CLIENT_SECRET ? 'GOCSPX-***HIDDEN***' : 'NOT_SET',
      AUTH_SECRET: env.AUTH_SECRET ? '***HIDDEN***' : 'NOT_SET',
      ENCRYPTION_KEY: env.ENCRYPTION_KEY ? '***HIDDEN***' : 'NOT_SET',
      
      // VAPI (hide keys)
      VAPI_PRIVATE_KEY: env.VAPI_PRIVATE_KEY ? `${env.VAPI_PRIVATE_KEY.substring(0, 8)}...` : 'NOT_SET',
      VAPI_PUBLIC_KEY: env.VAPI_PUBLIC_KEY ? `${env.VAPI_PUBLIC_KEY.substring(0, 8)}...` : 'NOT_SET',
      VAPI_SECRET: env.VAPI_SECRET ? '***HIDDEN***' : 'NOT_SET',
      
      // Stripe (hide secrets)
      STRIPE_SECRET_KEY: env.STRIPE_SECRET_KEY ? `sk_test_***HIDDEN***` : 'NOT_SET',
      STRIPE_PUBLIC_KEY: env.STRIPE_PUBLIC_KEY ? `pk_test_***HIDDEN***` : 'NOT_SET',
      STRIPE_WEBHOOK_SECRET: env.STRIPE_WEBHOOK_SECRET ? 'whsec_***HIDDEN***' : 'NOT_SET',
      
      // Stripe Product/Price IDs (safe to show)
      STRIPE_ESSENTIAL_PRODUCT_ID: env.STRIPE_ESSENTIAL_PRODUCT_ID || 'NOT_SET',
      STRIPE_ASSISTED_PRODUCT_ID: env.STRIPE_ASSISTED_PRODUCT_ID || 'NOT_SET',
      STRIPE_CUSTOMIZED_PRODUCT_ID: env.STRIPE_CUSTOMIZED_PRODUCT_ID || 'NOT_SET',
      STRIPE_ENTERPRISE_PRODUCT_ID: env.STRIPE_ENTERPRISE_PRODUCT_ID || 'NOT_SET',
      STRIPE_ESSENTIAL_PRICE_ID: env.STRIPE_ESSENTIAL_PRICE_ID || 'NOT_SET',
      STRIPE_ASSISTED_PRICE_ID: env.STRIPE_ASSISTED_PRICE_ID || 'NOT_SET',
      STRIPE_CUSTOMIZED_PRICE_ID: env.STRIPE_CUSTOMIZED_PRICE_ID || 'NOT_SET',
      STRIPE_ENTERPRISE_PRICE_ID: env.STRIPE_ENTERPRISE_PRICE_ID || 'NOT_SET',
      
      // Admin credentials (hide password)
      ADMIN_USERNAME: env.ADMIN_USERNAME || 'NOT_SET',
      ADMIN_PASSWORD: env.ADMIN_PASSWORD ? '***HIDDEN***' : 'NOT_SET',
      
      // Gemini API
      GEMINI_API_KEY: env.GEMINI_API_KEY ? 'AIza***HIDDEN***' : 'NOT_SET',
      
      // Cloudflare bindings status
      CASTFORM_KV_AVAILABLE: !!env.CASTFORM_KV,
      CASTFORM_DB_AVAILABLE: !!env.CASTFORM_DB,
    };
    
    return NextResponse.json({
      success: true,
      environment: 'Environment variables loaded successfully',
      timestamp: new Date().toISOString(),
      envVars
    }, {
      headers: {
        'Cache-Control': 'no-store',
        'Content-Type': 'application/json'
      }
    });
    
  } catch (error) {
    console.error('🚨 Environment test error:', error);
    return NextResponse.json({
      error: 'Failed to load environment variables',
      details: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 });
  }
} 