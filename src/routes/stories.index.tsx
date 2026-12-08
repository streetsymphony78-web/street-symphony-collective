import { createFileRoute, redirect } from "@tanstack/react-router";

// Stories now live on the Explore page. Keep the old address working.
export const Route = createFileRoute("/stories/")({
  beforeLoad: () => {
    throw redirect({ to: "/explore", search: { tab: "stories" }, replace: true });
  },
});
