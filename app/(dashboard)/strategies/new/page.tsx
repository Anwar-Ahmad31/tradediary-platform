import { StrategyForm } from "@/components/strategies/strategy-form";

export const metadata = {
  title: "New Strategy — TradeDiary",
};

export default function NewStrategyPage() {
  return (
    <div className="p-8">
      <h1 className="mb-6 text-2xl font-semibold text-text-primary">New Strategy</h1>
      <StrategyForm />
    </div>
  );
}
