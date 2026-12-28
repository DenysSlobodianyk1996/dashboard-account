import { DOCUMENT } from '@angular/common';
import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';

import { API_BASE_URL } from '../api/api-base-url';

/** The mock APIs do not check the token; it only shows where a real one would be added. */
const MOCK_TOKEN = 'mock-token';

/** Signs requests to our own API. Other sites must never receive the token. */
export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const pageUrl = inject(DOCUMENT).baseURI;
  const api = new URL(inject(API_BASE_URL), pageUrl);
  return next(
    isInside(api, new URL(request.url, pageUrl))
      ? request.clone({ setHeaders: { Authorization: `Bearer ${MOCK_TOKEN}` } })
      : request,
  );
};

/** Compares whole path segments, so that `/api` does not cover `/api-docs`. */
function isInside(base: URL, url: URL): boolean {
  const basePath = base.pathname.endsWith('/') ? base.pathname : `${base.pathname}/`;
  return url.origin === base.origin && `${url.pathname}/`.startsWith(basePath);
}
