import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { API_BASE_URL } from '../api/api-base-url';
import { authInterceptor } from './auth-interceptor';

function authorizationSentTo(url: string, apiBaseUrl: string): string | null {
  TestBed.configureTestingModule({
    providers: [
      provideHttpClient(withInterceptors([authInterceptor])),
      provideHttpClientTesting(),
      { provide: API_BASE_URL, useValue: apiBaseUrl },
    ],
  });
  TestBed.inject(HttpClient).get(url).subscribe();
  return TestBed.inject(HttpTestingController).expectOne(url).request.headers.get('Authorization');
}

describe('authInterceptor', () => {
  it.each([
    ['http://localhost:3001', 'http://localhost:3001/accounts/101'],
    ['api', 'api/accounts/101'],
    ['api', '/api/accounts?q=acme'],
  ])('with the API at %s, signs a request to %s', (apiBaseUrl, url) => {
    expect(authorizationSentTo(url, apiBaseUrl)).toMatch(/^Bearer .+/);
  });

  it.each([
    ['http://localhost:3001', 'https://api.example.com/accounts'],
    ['http://localhost:3001', '//api.example.com/accounts'],
    ['http://localhost:3001', 'http://localhost:30010/accounts'],
    ['http://localhost:3001', 'http://localhost.example.com:3001/accounts'],
    ['http://localhost:3001', '/accounts'],
    ['api', 'https://api.example.com/api/accounts'],
    ['api', 'api-docs/accounts'],
    ['api', 'api/../accounts'],
  ])('with the API at %s, does not send the token to %s', (apiBaseUrl, url) => {
    expect(authorizationSentTo(url, apiBaseUrl)).toBeNull();
  });
});
