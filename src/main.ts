import { inject, mergeApplicationConfig, provideAppInitializer } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';

import { App } from './app/app';
import { appConfig } from './app/app.config';
import { DemoApi } from './app/core/api/demo-api';

const config = mergeApplicationConfig(appConfig, {
  // The first page sends requests at once, so the in-browser API has to be ready before it.
  providers: [provideAppInitializer(() => inject(DemoApi).start())],
});

bootstrapApplication(App, config).catch((err) => console.error(err));
