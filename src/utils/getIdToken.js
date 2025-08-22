// utils/getIdToken.js
import { auth } from '@/lib/firebase';

export async function getIdToken(forceRefresh = true) {
  const user = auth.currentUser;
  if (!user) throw new Error('No current user');
  return await user.getIdToken(forceRefresh); // <- string
  // If you ever use getIdTokenResult(), return .token
}
