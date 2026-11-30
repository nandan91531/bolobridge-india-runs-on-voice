import { createExpressApp } from '../server/index.js';

const { app } = createExpressApp({ serverless: true });

export default function handler(req, res) {
  try {
    const urlObj = new URL(req.url || '/', 'http://localhost');
    const pathParam = urlObj.searchParams.get('__path');
    if (pathParam !== null) {
      urlObj.searchParams.delete('__path');
      const qs = urlObj.searchParams.toString();
      req.url = `/api/${pathParam}${qs ? `?${qs}` : ''}`;
    }
  } catch {
    // Keep original req.url if URL parsing fails
  }
  return app(req, res);
}
