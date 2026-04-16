import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center rounded-none border px-1.5 py-0.5 text-xs font-medium transition-colors",
  {
    variants: {
      variant: {
        want_to_read: "border-border bg-muted text-muted-foreground",
        reading:
          "border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-800 dark:bg-blue-950 dark:text-blue-300",
        completed:
          "border-green-200 bg-green-50 text-green-700 dark:border-green-800 dark:bg-green-950 dark:text-green-300",
      },
    },
    defaultVariants: {
      variant: "want_to_read",
    },
  },
);

const STATUS_LABELS: Record<string, string> = {
  want_to_read: "Wunschliste",
  reading: "Am Lesen",
  completed: "Gelesen",
};

type ReadingStatus = "reading" | "completed" | "want_to_read";

function Badge({
  className,
  variant,
  ...props
}: React.ComponentProps<"span"> & VariantProps<typeof badgeVariants>) {
  return (
    <span
      data-slot="badge"
      className={cn(badgeVariants({ variant, className }))}
      {...props}
    />
  );
}

function StatusBadge({ status }: { status: ReadingStatus }) {
  return <Badge variant={status}>{STATUS_LABELS[status]}</Badge>;
}

export { Badge, StatusBadge, badgeVariants };
export type { ReadingStatus };
