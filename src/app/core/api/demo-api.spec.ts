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
    expect(demoApi.failed()).toBe(false);
    expect(() => demoApi.reset()).not.toThrow();
  });

  it('is active once the in-browser API answers at the API base URL', async () => {
    const { demoApi, createInBrowserApi } = setUp();
    expect(demoApi.active()).toBe(false);

    await demoApi.start();

    expect(demoApi.active()).toBe(true);
    expect(demoApi.failed()).toBe(false);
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
    expect(demoApi.failed()).toBe(true);
    expect(logged).toHaveBeenCalledWith(expect.any(String), error);
    logged.mockRestore();
  });

  describe('when the in-browser API does not answer', () => {
    beforeEach(() => {
      vi.useFakeTimers();
      vi.spyOn(console, 'error').mockImplementation(() => undefined);
    });
    afterEach(() => {
      vi.useRealTimers();
      vi.restoreAllMocks();
    });

    it('lets the app open after 5 seconds and counts the start as failed', async () => {
      const { demoApi } = setUp(() => new Promise(() => undefined));
      const opened = vi.fn();
      void demoApi.start().then(opened);

      await vi.advanceTimersByTimeAsync(4_900);
      expect(opened).not.toHaveBeenCalled();
      expect(demoApi.failed()).toBe(false);

      await vi.advanceTimersByTimeAsync(200);
      expect(opened).toHaveBeenCalledOnce();
      expect(demoApi.failed()).toBe(true);
      expect(demoApi.active()).toBe(false);
    });

    it('becomes active when the API still starts later', async () => {
      const { demoApi, inBrowserApi } = setUp(
        () => new Promise((resolve) => setTimeout(resolve, 8_000)),
      );
      void demoApi.start();
      await vi.advanceTimersByTimeAsync(5_100);
      expect(demoApi.failed()).toBe(true);

      await vi.advanceTimersByTimeAsync(3_000);

      expect(demoApi.failed()).toBe(false);
      expect(demoApi.active()).toBe(true);
      demoApi.reset();
      expect(inBrowserApi.reset).toHaveBeenCalledOnce();
    });

    it('does not count a start in time as failed later', async () => {
      const { demoApi } = setUp();
      await demoApi.start();

      await vi.advanceTimersByTimeAsync(10_000);

      expect(demoApi.active()).toBe(true);
      expect(console.error).not.toHaveBeenCalled();
    });
  });
});
