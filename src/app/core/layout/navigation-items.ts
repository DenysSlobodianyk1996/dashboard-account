interface NavigationItem {
  label: string;
  /** Path data for a 24 × 24 outline icon. */
  icon: string;
  /** Missing when the section has no screen in this demo. */
  screen?: {
    link: string;
    fragment?: string;
    /** Path of the top-level route whose pages belong to this section. */
    routePath: string;
  };
}

export const NAVIGATION_ITEMS: readonly NavigationItem[] = [
  {
    label: 'Dashboard',
    icon: 'M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z',
    screen: { link: '/dashboard', routePath: 'dashboard' },
  },
  {
    label: 'Accounts',
    icon: 'M4 5a8 3 0 1 0 16 0a8 3 0 1 0-16 0M4 5v14c0 1.7 3.6 3 8 3s8-1.3 8-3V5M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3',
    screen: { link: '/dashboard', fragment: 'my-accounts', routePath: 'accounts/:id' },
  },
  {
    label: 'Brokers',
    icon: 'M5 8a5 5 0 1 0 10 0a5 5 0 1 0-10 0M2 21a8 8 0 0 1 16 0M17 3.5a5 5 0 0 1 1 8.5M22 20a8 8 0 0 0-4-6.5',
  },
  {
    label: 'Submissions',
    icon: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M8 14h7M12 11l3 3-3 3',
  },
  {
    label: 'Organizations',
    icon: 'M7 21V4a1 1 0 0 1 1-1h8a1 1 0 0 1 1 1v17M7 10H4a1 1 0 0 0-1 1v10h18V11a1 1 0 0 0-1-1h-3M10 7h4M10 11h4M10 15h4',
  },
  {
    label: 'Goals & Rules',
    icon: 'M12 12V3l7 4-7 5M19.5 10a8 8 0 1 1-10.5-5.5M15.5 13.5a4 4 0 1 1-6.5-4',
  },
  {
    label: 'Admin',
    icon: 'M2.5 16.5a5 5 0 1 0 10 0a5 5 0 1 0-10 0M11 13L21 3M17 7l3 3M14 10l2 2',
  },
];
