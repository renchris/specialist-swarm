import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Specialist Swarm — synthetic agents for technical due diligence",
  description:
    "A planner-orchestrated multi-agent system that performs technical due diligence over your data room, with tabbed per-agent outputs, full traceability, and slide-ready synthesis.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="antialiased">
      <body className="isolate min-h-dvh bg-background text-foreground font-sans">{children}</body>
    </html>
  );
}
