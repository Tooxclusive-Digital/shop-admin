import { AgentShell } from "@/features/agent/ui/agent-shell";

export default function Layout({ children }: { children: React.ReactNode }) {
  return <AgentShell>{children}</AgentShell>;
}
