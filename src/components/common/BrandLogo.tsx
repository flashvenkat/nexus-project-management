import { cn } from '@/lib/utils';

interface BrandLogoProps {
  className?: string;
  showWordmark?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

export function BrandLogo({ className, showWordmark = true, size = 'md' }: BrandLogoProps) {
  const iconSize = size === 'sm' ? 'h-6 w-6' : size === 'lg' ? 'h-10 w-10' : 'h-8 w-8';
  const textSize = size === 'sm' ? 'text-sm' : size === 'lg' ? 'text-xl' : 'text-base';

  return (
    <div className={cn('inline-flex items-center gap-2.5 select-none', className)}>
      <svg
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={cn(iconSize, 'shrink-0')}
        aria-hidden="true"
      >
        <rect width="40" height="40" rx="10" fill="#12151C" />
        <rect
          x="0.75"
          y="0.75"
          width="38.5"
          height="38.5"
          rx="9.25"
          stroke="url(#nexus_logo_border)"
          strokeWidth="1.5"
        />
        <path
          d="M11 28V12L20 20L29 12V28"
          stroke="url(#nexus_logo_stroke)"
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="11" cy="12" r="2.2" fill="#818CF8" />
        <circle cx="29" cy="12" r="2.2" fill="#22D3EE" />
        <circle cx="20" cy="20" r="2.5" fill="#F8FAFC" />
        <circle cx="11" cy="28" r="2.2" fill="#818CF8" />
        <circle cx="29" cy="28" r="2.2" fill="#22D3EE" />
        <defs>
          <linearGradient id="nexus_logo_stroke" x1="11" y1="12" x2="29" y2="28" gradientUnits="userSpaceOnUse">
            <stop stopColor="#6366F1" />
            <stop offset="1" stopColor="#22D3EE" />
          </linearGradient>
          <linearGradient id="nexus_logo_border" x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
            <stop stopColor="#6366F1" stopOpacity="0.55" />
            <stop offset="1" stopColor="#22D3EE" stopOpacity="0.35" />
          </linearGradient>
        </defs>
      </svg>
      {showWordmark && (
        <div className="flex items-baseline gap-1.5">
          <span className={cn('font-display font-bold tracking-tight text-foreground', textSize)}>
            NEXUS
          </span>
          <span className="rounded bg-primary/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-primary">
            WS
          </span>
        </div>
      )}
    </div>
  );
}
