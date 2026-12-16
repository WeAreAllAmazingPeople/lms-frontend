import { HttpInterceptorFn } from '@angular/common/http';
import { environment } from '../../../environments/environment';

/** Origin of the backend: `apiUrl` without its trailing `/api`, e.g. `http://localhost:8080` or `https://fo-….on.aws`. */
export const backendOrigin = (apiUrl: string): string => apiUrl.replace(/\/+$/, '').replace(/\/api$/, '');

/**
 * Sends relative `/api/...` calls to the backend. Locally the dev-server proxy could do this,
 * but on GitHub Pages there is no proxy: `/api/courses` would go to GitHub Pages itself (404, or 405 for a POST).
 */
export const apiBaseUrlInterceptor: HttpInterceptorFn = (req, next) =>
  req.url.startsWith('/api/') || req.url === '/api'
    ? next(req.clone({ url: backendOrigin(environment.apiUrl) + req.url }))
    : next(req);
