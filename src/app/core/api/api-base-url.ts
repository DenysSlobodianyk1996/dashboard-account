import { InjectionToken } from '@angular/core';

import { environment } from '../../../environments/environment';

/** Start of every API address, without a trailing slash: `${baseUrl}/accounts`. */
export const API_BASE_URL = new InjectionToken<string>('API_BASE_URL', {
  factory: () => environment.apiBaseUrl,
});
