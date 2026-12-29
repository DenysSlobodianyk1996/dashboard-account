import type { Message } from '../communication/with-messages';

const thisYear = new Date().getFullYear();

/** The newest of the messages below. */
export const renewal: Message = {
  id: 1,
  accountId: 104,
  subject: 'Policy Renewal',
  sender: 'Michael Roberts',
  // Near midday, so that the day is the same in the time zone of any developer.
  sentAt: `${thisYear}-04-05T12:30:00Z`,
  status: 'New',
  body: 'The current policy expires soon. Would you like to review the options?',
  attachments: [
    { name: 'Current policy.pdf', sizeKb: 842 },
    { name: 'Drone survey.mp4', sizeKb: 1_229 },
  ],
  replies: [],
};

export const quote: Message = {
  ...renewal,
  id: 2,
  subject: 'New Quote Request',
  sender: 'Sarah Chen',
  sentAt: `${thisYear}-04-05T11:45:00Z`,
  body: 'We would like to add workers compensation coverage.',
  attachments: [{ name: 'Payroll summary.xlsx', sizeKb: 74 }],
};

/** Has a reply, and no attachments. */
export const submission: Message = {
  ...renewal,
  id: 3,
  subject: 'Fwd: New Submission',
  sender: 'Joshua Dunmire',
  sentAt: '2024-03-25T12:05:00Z',
  status: 'Responded',
  body: 'Please find our submission for the above mentioned applicant.',
  attachments: [],
  replies: [
    {
      author: 'Arthur',
      sentAt: '2024-03-26T12:30:00Z',
      body: 'Thank you, Joshua. I will review it.',
    },
  ],
};

export const newBusiness: Message = {
  ...renewal,
  id: 4,
  subject: 'New Business',
  sender: 'Isabel Kreller',
  sentAt: '2024-02-28T12:15:00Z',
  status: 'Read',
  body: 'I am pleased to present you with a submission.',
};

/** Newest first, as the API returns them. */
export const messages = [renewal, quote, submission, newBusiness];
