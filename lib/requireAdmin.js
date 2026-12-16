import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";

// Every admin Server Action must call this before doing anything else. A Server Action can be
// requested directly, by its ID, without using the admin page that shows its button, so
// proxy.js guarding the page address is not enough on its own (see Next's data security guide,
// node_modules/next/dist/docs/01-app/02-guides/data-security.md). Redirects to the sign-in page,
// which also stops the action, when there is no admin session. Only admins can sign in through
// NextAuth here; members use a separate cookie.
export async function requireAdmin() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) redirect("/admin/login");
  return session;
}
