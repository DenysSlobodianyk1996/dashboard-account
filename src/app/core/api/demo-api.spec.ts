import { TestBed } from '@angular/core/testing';

import { API_BASE_URL } from './api-base-url';
import { DemoApi, IN_BROWSER_API_LOADER } from './demo-api';

function setUp(start: () => Promise<void> = async () => undefined) {
  const inBrowserApi = { start: vi.fn(start), reset: vi.fn() };
  const createInBrowserApi = vi.fn(() => inBrowserApi);
  TestBed.configureTestingModule({
    providers: [
      { provide: API_BASE_URL, useValue: 'api' },
      { provide: IN_BROWSER_API_LOADER, useValue: async () => ({ createInBrowserApi }) },
    ],
  });
  return { demoApi: TestBed.inject(DemoApi), inBrowserApi, createInBrowserApi };
}

describe('DemoApi', () => {
  it('stays inactive where the app uses a server', async () => {
    const demoApi = TestBed.inject(DemoApi);

    await demoApi.start();

    expect(demoApi.active()).toBe(false);
    expect(() => demoApi.reset()).not.toThrow();
  });

  it('is active once the in-browser API answers at the API base URL', async () => {
    const { demoApi, createInBrowserApi } = setUp();
    expect(demoApi.active()).toBe(false);

    await demoApi.start();

    expect(demoApi.active()).toBe(true);
    expect(createInBrowserApi).toHaveBeenCalledWith('api');
  });

  it('restores the seed', async () => {
    const { demoApi, inBrowserApi } = setUp();
    await demoApi.start();

    demoApi.reset();

    expect(inBrowserApi.reset).toHaveBeenCalledOnce();
  });

  it('lets the app open when the in-browser API cannot start', async () => {
    const error = new Error('Service Worker registration failed');
    const logged = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const { demoApi } = setUp(() => Promise.reject(error));

    await expect(demoApi.start()).resolves.toBeUndefined();

    expect(demoApi.active()).toBe(false);
    expect(logged).toHaveBeenCalledWith(expect.any(String), error);
    logged.mockRestore();
  });
});
