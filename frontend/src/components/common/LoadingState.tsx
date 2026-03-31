import { RippleLoader } from "./RippleLoader";

interface LoadingStateProps {
  message?: string;
  variant?: "spinner" | "ripple";
}

export function LoadingState({ message = "Loading...", variant = "ripple" }: LoadingStateProps) {
  return (
    <div className="flex flex-col items-center justify-center py-16">
      {variant === "ripple" ? (
        <RippleLoader className="scale-75" />
      ) : (
        <div className="w-12 h-12 rounded-full border-4 border-primary/20 border-t-primary animate-spin" />
      )}
      <p className="mt-4 text-muted-foreground">{message}</p>
    </div>
  );
}

