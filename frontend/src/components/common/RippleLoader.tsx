import { cn } from "../../utils/cn";

interface RippleLoaderProps {
  className?: string;
}

export function RippleLoader({ className }: RippleLoaderProps) {
  return (
    <div className={cn("ripple-loader", className)}>
      <div className="cell d-0" />
      <div className="cell d-1" />
      <div className="cell d-2" />
      <div className="cell d-1" />
      <div className="cell d-2" />
      <div className="cell d-2" />
      <div className="cell d-3" />
      <div className="cell d-3" />
      <div className="cell d-4" />
    </div>
  );
}

