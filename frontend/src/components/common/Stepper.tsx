import { Check } from "lucide-react";
import { cn } from "../../utils/cn";

interface Step {
  label: string;
  status: "pending" | "current" | "completed";
}

interface StepperProps {
  steps: Step[];
}

export function Stepper({ steps }: StepperProps) {
  return (
    <div className="flex items-center justify-between w-full max-w-3xl mx-auto">
      {steps.map((step, index) => (
        <div key={index} className="flex items-center flex-1">
          <div className="flex flex-col items-center">
            <div
              className={cn(
                "w-10 h-10 rounded-full flex items-center justify-center transition-all",
                step.status === "completed" && "bg-chart-1 text-primary-foreground",
                step.status === "current" && "bg-primary text-primary-foreground ring-4 ring-primary/20",
                step.status === "pending" && "bg-muted text-muted-foreground"
              )}
            >
              {step.status === "completed" ? (
                <Check className="w-5 h-5" />
              ) : (
                <span className="font-semibold">{index + 1}</span>
              )}
            </div>
            <p
              className={cn(
                "text-xs mt-2 font-medium",
                step.status === "completed" && "text-chart-1",
                step.status === "current" && "text-primary",
                step.status === "pending" && "text-muted-foreground"
              )}
            >
              {step.label}
            </p>
          </div>
          {index < steps.length - 1 && (
            <div
              className={cn(
                "h-0.5 flex-1 mx-4 transition-all",
                step.status === "completed" ? "bg-chart-1" : "bg-border"
              )}
            />
          )}
        </div>
      ))}
    </div>
  );
}

