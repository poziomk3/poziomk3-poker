import type { User } from '@/shared/api';
import { AccountView } from './AccountView';
import { SignedOut } from './SignedOut';

interface Props {
  user: User | null;
  onUser: (user: User) => void;
}

/** The /account page. */
export function Account({ user, onUser }: Props) {
  return user ? <AccountView user={user} onUser={onUser} /> : <SignedOut />;
}
