import { Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';

import type { Account } from '../account';
import { NeedsAttention } from './needs-attention';

@Component({
  selector: 'app-account-header',
  imports: [NeedsAttention, RouterLink],
  templateUrl: './account-header.html',
  styleUrl: './account-header.scss',
})
export class AccountHeader {
  readonly account = input.required<Account>();

  /** Of the first two words, such as "AF" for Atlas Freight Services. */
  protected readonly initials = computed(() =>
    this.account()
      .name.split(/\s+/)
      .slice(0, 2)
      .map((word) => word.charAt(0).toUpperCase())
      .join(''),
  );
}
