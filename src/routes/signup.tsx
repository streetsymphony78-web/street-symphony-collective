import { createFileRoute } from "@tanstack/react-router";

import { AuthCard } from "@/components/auth/AuthCard";

export const Route = createFileRoute("/signup")({
  validateSearch: (search: Record<string, unknown>): { redirect?: string | undefined } => ({
    redirect: typeof search["redirect"] === "string" ? search["redirect"] : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Sign up — Street Symphony" },
      { name: "description", content: "Create an account to share your story or enquire about artists and events." },
    ],
  }),
  component: SignupPage,
});

function SignupPage() {
  const { redirect } = Route.useSearch();
  return <AuthCard mode="signup" redirect={redirect} />;
}
