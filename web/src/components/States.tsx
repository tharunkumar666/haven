import type { ReactNode } from 'react';

/**
 * The three states a list can be in besides "has rows".
 *
 * One component, because the reviews found four screens treating a failed
 * fetch as an empty one: "No conversations yet" for a dropped connection, and
 * worse, "You have not posted a trip" with a button inviting a duplicate.
 */
export function LoadFail({ message, onRetry }: { message?: string; onRetry?: () => void }) {
  return (
    <div className="board__state" role="alert">
      <h3>That did not load</h3>
      <p>{message ?? 'The connection dropped on the way. Nothing is lost.'}</p>
      {onRetry ? (
        <button className="btn btn--secondary btn--small" type="button" onClick={onRetry}>
          Try again
        </button>
      ) : null}
    </div>
  );
}

export function Empty({
  title,
  children,
  action,
}: {
  title: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="empty">
      <h3>{title}</h3>
      <p>{children}</p>
      {action}
    </div>
  );
}
