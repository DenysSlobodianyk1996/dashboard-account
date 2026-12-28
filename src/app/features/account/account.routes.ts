import { Routes } from '@angular/router';

import { AccountLayout } from './account-layout';
import { accountTitle, needsAccount, resolveAccount } from './account-load';
import { AccountPage } from './account-page';
import { PolicyFormPage } from './policy-form-page';
import { underwriterGuard, UnderwriterOnly } from './underwriter-only';

// Titles depend on the account, so they run again when a retry loads it at the same address.
export const accountRoutes: Routes = [
  {
    path: '',
    component: AccountLayout,
    resolve: { accountLoad: resolveAccount },
    runGuardsAndResolvers: needsAccount,
    children: [
      {
        path: '',
        pathMatch: 'full',
        title: accountTitle(({ name }) => name),
        runGuardsAndResolvers: 'always',
        component: AccountPage,
      },
      {
        // Without a path of its own, so that `/policies` alone is not found.
        path: '',
        component: UnderwriterOnly,
        canActivate: [underwriterGuard],
        children: [
          {
            path: 'policies/new',
            title: accountTitle(() => 'Add policy'),
            runGuardsAndResolvers: 'always',
            component: PolicyFormPage,
          },
          {
            path: 'policies/:policyId/edit',
            title: accountTitle(() => 'Edit policy'),
            runGuardsAndResolvers: 'always',
            component: PolicyFormPage,
          },
        ],
      },
    ],
  },
];
