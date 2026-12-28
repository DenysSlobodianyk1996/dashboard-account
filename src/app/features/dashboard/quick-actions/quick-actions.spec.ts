import { render, screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';

import { NotificationOutlet } from '../../../core/notifications/notification-outlet';
import { QuickActions } from './quick-actions';

describe('QuickActions', () => {
  it.each(['New Submission', 'Quote Builder', 'Risk Models', 'Documents Upload'])(
    'warns that %s is not available',
    async (label) => {
      await render('<app-quick-actions /><app-notification-outlet />', {
        imports: [QuickActions, NotificationOutlet],
      });
      const block = within(screen.getByRole('region', { name: 'Quick actions' }));

      await userEvent.click(block.getByRole('button', { name: label }));

      expect(await screen.findByText('Not available in this demo')).toBeVisible();
      expect(screen.getByText(`${label} has no screen yet.`)).toBeVisible();
    },
  );
});
