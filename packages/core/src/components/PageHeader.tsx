"use client";
import { useUi } from "@core/lib/ui-i18n";

export function PageHeader({ title, subtitle, actions, back }: { title: string; subtitle?: React.ReactNode; actions?: React.ReactNode; back?: React.ReactNode }) {
  const t = useUi();
  return (
    <div className="mb-6">
      {back}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="display text-[clamp(32px,3.6vw,44px)]">{t(title)}</h1>
          {subtitle && <p className="mt-2 text-muted">{typeof subtitle === "string" ? t(subtitle) : subtitle}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </div>
  );
}
