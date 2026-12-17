import { Features } from "@/components/features";
import { Hero } from "@/components/hero";
import { SiteHeader } from "@/components/site-header";

export default function Home() {
  return (
    <div className="flex flex-1 flex-col bg-background font-sans text-foreground">
      <SiteHeader />
      <main className="flex flex-1 flex-col">
        <Hero />
        <Features />
      </main>
    </div>
  );
}
