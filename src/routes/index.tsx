import { createFileRoute } from "@tanstack/react-router";
import { BaryApp } from "@/components/bary/app";

export const Route = createFileRoute("/")({ component: Home });

function Home() {
  return <BaryApp />;
}
