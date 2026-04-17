import Link from "next/link";
import { ArrowRight, CheckCircle2, UploadCloud, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

const features = [
  {
    icon: CheckCircle2,
    title: "Zero-first mindset",
    description: "Keep your pending work at zero by only counting tasks as complete once proof is uploaded."
  },
  {
    icon: UploadCloud,
    title: "Proof-based completion",
    description: "Upload assignments, screenshots, or files to mark progress with real evidence."
  },
  {
    icon: Zap,
    title: "Fast daily flow",
    description: "Create, track, and close tasks from a clean dashboard built for momentum."
  }
];

export default function HomePage() {
  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top,rgba(120,119,198,0.18),transparent_32%)]">
      <div className="mx-auto flex min-h-screen max-w-7xl flex-col px-6 py-8">
        <header className="flex items-center justify-between py-4">
          <div>
            <p className="text-sm font-medium uppercase tracking-[0.2em] text-muted-foreground">Mission Zero</p>
            <h1 className="text-xl font-semibold">Student productivity without fake completion</h1>
          </div>
          <Button asChild>
            <Link href="/login">Get Started</Link>
          </Button>
        </header>

        <section className="grid flex-1 items-center gap-10 py-12 lg:grid-cols-[1.1fr_0.9fr]">
          <div className="space-y-6">
            <p className="inline-flex rounded-full border px-4 py-1 text-sm text-muted-foreground">
              Complete work only after proof is uploaded.
            </p>
            <div className="space-y-4">
              <h2 className="max-w-3xl text-5xl font-semibold leading-tight tracking-tight">
                A production-ready student dashboard built to drive pending tasks to zero.
              </h2>
              <p className="max-w-2xl text-lg text-muted-foreground">
                Mission Zero helps students manage coursework, assignments, and personal goals with one clear rule:
                done means documented.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Button asChild size="lg">
                <Link href="/login">
                  Launch App
                  <ArrowRight className="ml-2 size-4" />
                </Link>
              </Button>
              <Button asChild variant="outline" size="lg">
                <Link href="/dashboard">Preview Dashboard</Link>
              </Button>
            </div>
          </div>

          <Card className="border-border bg-card/90 backdrop-blur">
            <CardContent className="space-y-4 p-6">
              {features.map((feature) => {
                const Icon = feature.icon;
                return (
                  <div key={feature.title} className="rounded-2xl border p-4">
                    <div className="mb-3 flex size-11 items-center justify-center rounded-2xl bg-primary text-primary-foreground">
                      <Icon className="size-5" />
                    </div>
                    <h3 className="font-semibold">{feature.title}</h3>
                    <p className="mt-1 text-sm text-muted-foreground">{feature.description}</p>
                  </div>
                );
              })}
            </CardContent>
          </Card>
        </section>
      </div>
    </main>
  );
}
