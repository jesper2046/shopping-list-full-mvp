// Cloudflare Worker - API Proxy
// File: infrastructure/workers/api-proxy.js

const BACKEND_HOST = process.env.BACKEND_HOST || "YOUR_EC2_PUBLIC_IP";
const BACKEND_PORT = process.env.BACKEND_PORT || "8000";

/**
 * Cloudflare Worker that proxies API requests to the backend
 * 
 * Setup:
 * 1. Set BACKEND_HOST and BACKEND_PORT as secrets in Wrangler
 * 2. Configure route in wrangler.toml for your API URL
 * 3. Deploy with: wrangler deploy
 */

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    
    // Only proxy API requests and health checks
    if (!url.pathname.startsWith('/api/') && url.pathname !== '/api/health') {
      return new Response('Not found', { status: 404 });
    }
    
    // Build backend URL
    const backendUrl = `http://${env.BACKEND_HOST}:${env.BACKEND_PORT}${url.pathname}${url.search}`;
    
    // Copy headers, except host
    const headers = new Headers(request.headers);
    headers.set('Host', 'localhost');
    headers.delete('Host');
    
    try {
      const response = await fetch(backendUrl, {
        method: request.method,
        headers: headers,
        body: request.method !== 'GET' && request.method !== 'HEAD' 
          ? request.body 
          : undefined,
      });
      
      // Create response with CORS headers
      const newHeaders = new Headers(response.headers);
      newHeaders.set('Access-Control-Allow-Origin', '*');
      newHeaders.set('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
      newHeaders.set('Access-Control-Allow-Headers', 'Content-Type, Authorization, Cookie');
      newHeaders.set('Access-Control-Allow-Credentials', 'true');
      newHeaders.set('Vary', 'Origin');
      
      return new Response(response.body, {
        status: response.status,
        headers: newHeaders,
      });
    } catch (error) {
      console.error('Proxy error:', error);
      return new Response(
        JSON.stringify({ error: 'Backend unavailable', message: error.message }), 
        { 
          status: 502, 
          headers: { 'Content-Type': 'application/json' } 
        }
      );
    }
  }
};