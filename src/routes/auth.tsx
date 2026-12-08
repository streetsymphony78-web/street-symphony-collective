import { createFileRoute } from "@tanstack/react-router";

import { AuthCard } from "@/components/auth/AuthCard";

export const Route = createFileRoute("/auth")({
  validateSearch: (search: Record<string, unknown>): { redirect?: string | undefined } => ({
    redirect: typeof search["redirect"] === "string" ? search["redirect"] : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Log in — Street Symphony" },
      { name: "description", content: "Log in to share your story or send an enquiry about an artist or event." },
    ],
  }),
  component: LoginPage,
});

function LoginPage() {
  const { redirect } = Route.useSearch();
  return <AuthCard mode="login" redirect={redirect} />;
}
