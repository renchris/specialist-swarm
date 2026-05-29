import Link from "next/link";
import { Logo } from "@/components/Logo";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

const HOW = [
  {
    title: "Planner",
    body: "Decomposes the goal into a swarm of domain-specialist subagents, each scoped to one slice of the data room.",
  },
  {
    title: "Swarm",
    body: "Runs in parallel against the shared data room — every tool call, finding, and artifact streams live to the UI.",
  },
  {
    title: "Synthesis",
    body: "Reconciles per-agent verdicts into a headline call, ranked risks/strengths, and a slide-ready deck.",
  },
];

export default function LandingPage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-6xl flex-col px-6">
      <header className="flex items-center justify-between py-6">
        <Logo />
        <nav className="flex items-center gap-2">
          <Button asChild variant="ghost" size="sm">
            <a href="https://github.com" target="_blank" rel="noreferrer">GitHub</a>
          </Button>
          <Button asChild size="sm">
            <Link href="/run">Try the demo →</Link>
          </Button>
        </nav>
      </header>

      <section className="flex flex-col items-start gap-6 py-20 md:py-28">
        <span className="inline-flex items-center gap-2 rounded-full border border-border bg-muted/40 px-3 py-1 text-muted-foreground text-xs">
          <span className="size-1.5 rounded-full bg-primary pulse-dot" />
          Built for the agent-build hackathon
        </span>
        <h1 className="max-w-3xl font-semibold text-4xl tracking-tight md:text-6xl">
          Synthetic swarm for technical due diligence.
        </h1>
        <p className="max-w-2xl text-balance text-lg text-muted-foreground md:text-xl">
          Drop in a goal and a data room. A planner agent decomposes the work into
          domain specialists that run in parallel, leave a full trace, and converge
          on a slide-ready IC memo.
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <Button asChild size="lg">
            <Link href="/run">Open the demo</Link>
          </Button>
          <Button asChild size="lg" variant="ghost">
            <a href="https://github.com" target="_blank" rel="noreferrer">View on GitHub</a>
          </Button>
        </div>
      </section>

      <section className="grid gap-4 pb-20 md:grid-cols-3">
        {HOW.map((step, i) => (
          <Card key={step.title} className="border-border/70">
            <CardHeader className="pb-2">
              <div className="text-muted-foreground text-xs tracking-wider">
                STEP {i + 1}
              </div>
              <CardTitle className="text-lg">{step.title}</CardTitle>
            </CardHeader>
            <CardContent className="text-muted-foreground text-sm">
              {step.body}
            </CardContent>
          </Card>
        ))}
      </section>

      <footer className="mt-auto border-border/60 border-t py-6 text-muted-foreground text-sm">
        Built for the agent-build hackathon. MIT.
      </footer>
    </main>
  );
}
