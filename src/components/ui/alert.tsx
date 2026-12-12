import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"

const alertVariants = cva("rounded-xl px-4 py-3", {
  variants: {
    variant: {
      // muted note box
      default:
        "flex items-start gap-3 border border-border bg-muted text-foreground [&_p]:m-0 [&_p]:leading-relaxed",
      destructive: "border-2 border-destructive bg-card font-medium text-destructive",
    },
  },
  defaultVariants: {
    variant: "default",
  },
})

function Alert({
  className,
  variant,
  ...props
}: React.ComponentProps<"div"> & VariantProps<typeof alertVariants>) {
  return (
    <div
      data-slot="alert"
      role={variant === "destructive" ? "alert" : undefined}
      className={cn(alertVariants({ variant, className }))}
      {...props}
    />
  )
}

export { Alert, alertVariants }
