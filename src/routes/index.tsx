import { createFileRoute } from "@tanstack/react-router";

import { ChessApp } from "@/components/chess/ChessApp";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Strategic Moves — get better at chess" },
      {
        name: "description",
        content: "Play, solve tactics, and learn openings with a coach that explains your mistakes.",
      },
    ],
  }),
  component: Index,
});

function Index() {
  return <ChessApp />;
}
