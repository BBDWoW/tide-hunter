export const SUBJECT_LIMIT = 40;
export const MESSAGE_LIMIT = 300;
export const INBOX_LIMIT = 100;

export interface Letter {
  id: string;
  subject: string;
  message: string;
  sentAt: number;
  read: boolean;
  pearls: number;
  form: string;
  mutant: boolean;
}
export type InboxItem = Letter & { pending: boolean };
