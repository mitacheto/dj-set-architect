import { CamelotWheel } from '@/components/camelot-wheel';

export default function Home() {
  return (
    <div className="flex flex-1 flex-col items-center justify-center px-4 py-16">
      <main className="flex w-full max-w-2xl flex-col items-center gap-8">
        <div className="text-center">
          <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">
            DJ Set Architect
          </h1>
          <p className="text-muted-foreground mt-3 text-lg">
            Plan intelligent sets with harmonic mixing and energy flow.
          </p>
        </div>

        <CamelotWheel className="w-full max-w-md" />
      </main>
    </div>
  );
}
