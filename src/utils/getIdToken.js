import { auth } from "@/lib/firebase";

export async function getIdToken() {
  const user = auth.currentUser;
  if (!user) throw new Error("User not authenticated");
  return user.getIdToken();
}
