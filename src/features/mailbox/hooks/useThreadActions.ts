import { useCallback } from 'react';
import { useThreadAction } from '../../../lib/api/threads';
import { useToastStore } from '../../../store/useToastStore';
import type { ThreadAction } from '../../../types/threads';

const UNDO: Partial<Record<ThreadAction, ThreadAction>> = {
  archive: 'unarchive',
  unarchive: 'archive',
  trash: 'restore',
  restore: 'trash',
  star: 'unstar',
  unstar: 'star',
  read: 'unread',
  unread: 'read',
  snooze: 'unsnooze',
};

const DONE: Record<ThreadAction, string> = {
  archive: 'Archived',
  unarchive: 'Moved to inbox',
  trash: 'Moved to trash',
  restore: 'Restored to inbox',
  star: 'Starred',
  unstar: 'Unstarred',
  read: 'Marked as read',
  unread: 'Marked as unread',
  snooze: 'Snoozed',
  unsnooze: 'Snooze cleared',
};

const noun = (n: number) => (n === 1 ? 'conversation' : `${n} conversations`);

/**
 * Runs a thread action with a toast: success offers Undo (the inverse
 * action), failure says so in plain words. Returns true when something changed.
 */
export default function useThreadActions(accountId?: number) {
  const { mutateAsync, isPending } = useThreadAction();
  const show = useToastStore((s) => s.show);

  const run = useCallback(
    async (threadIds: number[], action: ThreadAction, opts: { until?: Date; quiet?: boolean } = {}): Promise<boolean> => {
      try {
        const res = await mutateAsync({
          threadIds,
          action,
          until: opts.until?.toISOString(),
          accountId,
        });
        const ok = res.updated.map(Number);
        if (!opts.quiet) {
          const undo = UNDO[action];
          const partial = res.failed.length > 0;
          show({
            message: partial
              ? `${DONE[action]} ${noun(ok.length)}. ${res.failed.length} failed.`
              : `${DONE[action]}${action === 'snooze' && opts.until ? ` until ${opts.until.toLocaleString(undefined, { weekday: 'short', hour: 'numeric', minute: '2-digit' })}` : ''}`,
            action:
              undo && ok.length > 0
                ? {
                    label: 'Undo',
                    run: () => {
                      void mutateAsync({ threadIds: ok, action: undo, accountId }).catch(() =>
                        show({ message: 'Couldn’t undo that.', tone: 'error' }),
                      );
                    },
                  }
                : undefined,
          });
        }
        return ok.length > 0;
      } catch (e) {
        show({
          message: e instanceof Error ? e.message : 'That didn’t go through — try again.',
          tone: 'error',
        });
        return false;
      }
    },
    [mutateAsync, accountId, show],
  );

  return { run, isPending };
}
