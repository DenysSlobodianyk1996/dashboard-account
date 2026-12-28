import { HttpInterceptorFn } from '@angular/common/http';

import { isForOwnApi } from './own-api';

/** The mock APIs do not check the token; it only shows where a real one would be added. */
const MOCK_TOKEN = 'mock-token';

/** Signs requests to our own API. Other sites must never receive the token. */
export const authInterceptor: HttpInterceptorFn = (request, next) =>
  next(
    isForOwnApi(request)
      ? request.clone({ setHeaders: { Authorization: `Bearer ${MOCK_TOKEN}` } })
      : request,
  );
