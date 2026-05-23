export function Topbar({
  tenantName,
  plan,
  email,
}: {
  tenantName: string;
  plan: string;
  email: string;
}) {
  return (
    <header className="h-14 px-6 border-b bg-surface-card flex items-center justify-between">
      <div className="font-sans text-sm text-ink flex items-center">
        <span className="font-medium" data-testid="topbar-tenant">
          {tenantName}
        </span>
        <PlanBadge plan={plan} />
      </div>
      <div
        className="font-mono text-xs text-ink-muted"
        data-testid="topbar-email"
      >
        {email}
      </div>
    </header>
  );
}

function PlanBadge({ plan }: { plan: string }) {
  const cls: Record<string, string> = {
    free: 'bg-plan-free text-ink-on-dark',
    starter: 'bg-plan-starter text-ink-on-dark',
    silver: 'bg-plan-silver text-ink-on-dark',
    gold: 'bg-plan-gold text-ink',
  };
  return (
    <span
      className={`ml-3 inline-block text-[10px] font-mono uppercase tracking-wide px-2 py-0.5 rounded ${cls[plan] ?? cls.free}`}
      data-testid="topbar-plan"
    >
      {plan}
    </span>
  );
}
