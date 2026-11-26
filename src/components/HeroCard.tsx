import { Gift } from 'lucide-react'

/** Decorative card art in smoked glass. It shows no amounts or balances, so nothing here can be mistaken for real data. */
export function HeroCard({ className = '' }: { className?: string }) {
  return (
    <div className={`relative mx-auto w-full max-w-md ${className}`} aria-hidden="true">
      <div className="card relative aspect-[1.6/1] overflow-hidden p-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <img src="/logo.jpg" alt="" width={28} height={28} className="size-7 rounded-full" />
            <span className="text-sm font-semibold">GiftFlowPay</span>
          </div>
          <span className="rounded-full border px-2.5 py-0.5 text-xs font-medium" style={{ borderColor: 'var(--border-strong)', color: 'var(--color-accent)' }}>
            USDC on Arc
          </span>
        </div>
        <div className="absolute bottom-6 left-6 space-y-1">
          <div className="text-xs" style={{ color: 'var(--ink-2)' }}>USDC gift card</div>
          <div className="display text-2xl">A gift in USDC</div>
        </div>
        <div className="icon-chip absolute bottom-5 right-5 size-24 !rounded-3xl">
          <Gift className="size-12" strokeWidth={1.5} />
        </div>
      </div>
    </div>
  )
}
