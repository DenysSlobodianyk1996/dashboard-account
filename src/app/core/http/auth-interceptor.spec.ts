import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { authInterceptor } from './auth-interceptor';

function authorizationSentTo(url: string): string | null {
  TestBed.configureTestingModule({
    providers: [provideHttpClient(withInterceptors([authInterceptor])), provideHttpClientTesting()],
  });
  TestBed.inject(HttpClient).get(url).subscribe();
  return TestBed.inject(HttpTestingController).expectOne(url).request.headers.get('Authorization');
}

describe('authInterceptor', () => {
  it.each(['/accounts/101', 'accounts/101', 'http://localhost:3001/accounts/101'])(
    'signs a request to our API at %s',
    (url) => {
      expect(authorizationSentTo(url)).toMatch(/^Bearer .+/);
    },
  );

  it.each([
    'https://api.example.com/accounts',
    '//api.example.com/accounts',
    'https://localhost.example.com/accounts',
  ])('does not send the token to another site at %s', (url) => {
    expect(authorizationSentTo(url)).toBeNull();
  });
});
