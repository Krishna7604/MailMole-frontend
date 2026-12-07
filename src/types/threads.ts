export interface EmailAddress {
  name: string;
  address: string;
}

export interface EmailAttachment {
  id: number;
  filename: string;
  contentType: string;
  size: number;
  url: string;
}

export interface EmailMessage {
  id: number;
  threadId: number;
  // Provider-assigned message id (Gmail/Graph) — stays a string, like all
  // provider identifiers. Only OUR surrogate PKs are numeric.
  messageId: string;
  accountId: number;
  from: EmailAddress[];
  to: EmailAddress[];
  cc?: EmailAddress[];
  bcc?: EmailAddress[];
  subject: string;
  body: string;
  htmlBody?: string;
  date: string;
  isRead: boolean;
  isStarred: boolean;
  labels: string[];
  /** Opens this conversation in the provider's own web mail (Gmail only). */
  externalUrl?: string | null;
  attachments: EmailAttachment[];
  inReplyTo?: string;
  references?: string[];
}

export interface ThreadChip {
  id: string;
  label: string;
  url?: string;
}

export interface EmailThread {
  id: number;
  accountId: number;
  subject: string;
  from: EmailAddress[];
  to: EmailAddress[];
  cc?: EmailAddress[];
  bcc?: EmailAddress[];
  date: string;
  snippet: string;
  isRead: boolean;
  isStarred: boolean;
  labels: string[];
  messageCount: number;
  unreadCount: number;
  aiLabels: string[];
  /** When tags were last set (AI or by hand); null = never, so opening asks the AI once. */
  tagsAt?: string | null;
  summary?: string | null;
  hasRestricted: boolean;
  /** Opens the conversation in the provider's own web mail (Gmail only). */
  externalUrl?: string | null;
  /** Local snooze: hidden from the inbox until this time. */
  snoozedUntil?: string | null;
  /** Category relevance (0-100), present only under a category filter. */
  matchScore?: number;
  chips?: ThreadChip[];
  messages: EmailMessage[];
  participants: EmailAddress[];
}

export interface SendMessageRequest {
  threadId?: number;
  accountId: number;
  to: string[];
  cc?: string[];
  bcc?: string[];
  subject: string;
  body: string;
  htmlBody?: string;
  attachments?: File[];
}

export type ThreadView = 'inbox' | 'starred' | 'snoozed' | 'archive' | 'sent' | 'trash';

export type ThreadAction =
  | 'archive'
  | 'unarchive'
  | 'trash'
  | 'restore'
  | 'star'
  | 'unstar'
  | 'read'
  | 'unread'
  | 'snooze'
  | 'unsnooze';

export interface ThreadFilter {
  accountId?: number;
  label?: string;
  from?: string;
  hasAttachments?: boolean;
  q?: string;
  view?: ThreadView;
  unread?: boolean;
  /** ISO date: threads with activity on/after. */
  after?: string;
  /** ISO date: threads with activity on/before. */
  before?: string;
  page?: number;
  limit?: number;
  categoryId?: number;
  /** The assistant's search ("Show all in Mailbox" from the chat): scored like smart categories. */
  keywords?: string[];
  senders?: string[];
  /** Tags matched with the words and senders (scored). */
  topics?: string[];
  /** One tag, exact: only threads carrying it, newest first. */
  tag?: string;
}