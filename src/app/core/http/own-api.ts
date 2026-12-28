import { HttpRequest } from '@angular/common/http';
import { DOCUMENT, inject } from '@angular/core';

import { API_BASE_URL } from '../api/api-base-url';

/** Whether the request goes to our own API, not to another site or another path of this one. */
export function isForOwnApi(request: HttpRequest<unknown>): boolean {
  const pageUrl = inject(DOCUMENT).baseURI;
  return isInside(new URL(inject(API_BASE_URL), pageUrl), new URL(request.url, pageUrl));
}

/** Compares whole path segments, so that `/api` does not cover `/api-docs`. */
function isInside(base: URL, url: URL): boolean {
  const basePath = base.pathname.endsWith('/') ? base.pathname : `${base.pathname}/`;
  return url.origin === base.origin && `${url.pathname}/`.startsWith(basePath);
}
