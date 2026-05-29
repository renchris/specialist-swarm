export function Logo({ className }: { className?: string }) {
  return (
    <div className={className}>
      <span className="font-semibold tracking-tight">Specialist</span>
      <span className="ml-1 rounded-md bg-primary/15 px-1.5 py-0.5 text-primary text-xs font-medium ring-1 ring-primary/30">
        SWARM
      </span>
    </div>
  );
}
