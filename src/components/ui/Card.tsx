import { cn } from "@/lib/utils";

export function Card({
  children,
  className,
  style,
}: {
  children: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <div
      className={cn(
        "rounded-2xl border border-parchment-100/10 bg-ink-900/70 backdrop-blur-sm shadow-card",
        className
      )}
      style={style}
    >
      {children}
    </div>
  );
}
