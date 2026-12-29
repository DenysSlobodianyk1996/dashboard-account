import { HttpClient, HttpContext, HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { ActivatedRouteSnapshot, ResolveFn } from '@angular/router';
import { catchError, map, Observable, of } from 'rxjs';

import { API_BASE_URL } from '../../core/api/api-base-url';
import { describeError, SKIP_ERROR_NOTIFICATION } from '../../core/http/error-interceptor';
import type { Account } from './account';

export type AccountLoad =
  | { status: 'found'; account: Account }
  | { status: 'not-found' }
  | { status: 'failed'; reason: string };

/** Never fails: `AccountLayout` shows the problem in place of the page. */
export const resolveAccount: ResolveFn<AccountLoad> = (route): Observable<AccountLoad> => {
  const id = encodeURIComponent(route.params['id']);
  return inject(HttpClient)
    .get<Account>(`${inject(API_BASE_URL)}/accounts/${id}`, {
      context: new HttpContext().set(SKIP_ERROR_NOTIFICATION, true),
    })
    .pipe(
      map((account): AccountLoad => ({ status: 'found', account })),
      catchError((error: unknown) => of(toProblem(error))),
    );
};

function toProblem(error: unknown): AccountLoad {
  if (error instanceof HttpErrorResponse && error.status === 404) {
    return { status: 'not-found' };
  }
  const { title, detail } = describeError(error);
  return { status: 'failed', reason: `${title}. ${detail}` };
}

/** The account, if it was found. Otherwise `AccountLayout` shows the problem. */
export function accountOf(load: AccountLoad): Account | undefined {
  return load.status === 'found' ? load.account : undefined;
}

/** Moving between the pages of a loaded account does not request it again. */
export function needsAccount(from: ActivatedRouteSnapshot, to: ActivatedRouteSnapshot): boolean {
  return from.params['id'] !== to.params['id'] || accountLoadOf(from).status !== 'found';
}

/** Titles the page, or names the problem that is shown in its place. */
export function accountTitle(pageTitle: (account: Account) => string): ResolveFn<string> {
  return (route) => {
    const load = accountLoadOf(route);
    switch (load.status) {
      case 'found':
        return pageTitle(load.account);
      case 'not-found':
        return 'Account not found';
      case 'failed':
        return 'Account not loaded';
    }
  };
}

function accountLoadOf(route: ActivatedRouteSnapshot): AccountLoad {
  return route.data['accountLoad'];
}
