import { DOCUMENT } from '@angular/common';
import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';

/** The mock APIs do not check the token; it only shows where a real one would be added. */
const MOCK_TOKEN = 'mock-token';

/** Signs requests to our own API. Other sites must never receive the token. */
export const authInterceptor: HttpInterceptorFn = (request, next) =>
  next(
    isOwnApi(request.url, inject(DOCUMENT))
      ? request.clone({ setHeaders: { Authorization: `Bearer ${MOCK_TOKEN}` } })
      : request,
  );

/** The API is on the page's own origin on the live site, and on another localhost port locally. */
function isOwnApi(url: string, document: Document): boolean {
  const { origin, hostname } = new URL(url, document.baseURI);
  return origin === document.location.origin || hostname === 'localhost';
}
