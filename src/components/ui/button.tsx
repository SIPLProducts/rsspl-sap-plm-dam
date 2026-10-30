import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-primary/90",
        destructive: "bg-destructive text-destructive-foreground hover:bg-destructive/90",
        outline: "border border-input bg-background hover:bg-accent hover:text-accent-foreground",
        secondary: "bg-secondary text-secondary-foreground hover:bg-secondary/80",
        ghost: "hover:bg-accent hover:text-accent-foreground",
        info: "bg-gradient-to-br from-btn-info to-btn-info-2 text-white border-0 shadow-[0_4px_14px_-4px_hsl(var(--btn-info)/0.6)] hover:brightness-110 hover:shadow-[0_6px_18px_-4px_hsl(var(--btn-info)/0.7)] transition-all",
        success: "bg-gradient-to-br from-btn-success to-btn-success-2 text-white border-0 shadow-[0_4px_14px_-4px_hsl(var(--btn-success)/0.6)] hover:brightness-110 hover:shadow-[0_6px_18px_-4px_hsl(var(--btn-success)/0.7)] transition-all",
        teal: "bg-gradient-to-br from-btn-teal to-btn-teal-2 text-white border-0 shadow-[0_4px_14px_-4px_hsl(var(--btn-teal)/0.6)] hover:brightness-110 hover:shadow-[0_6px_18px_-4px_hsl(var(--btn-teal)/0.7)] transition-all",
        violet: "bg-gradient-to-br from-btn-violet to-btn-violet-2 text-white border-0 shadow-[0_4px_14px_-4px_hsl(var(--btn-violet)/0.6)] hover:brightness-110 hover:shadow-[0_6px_18px_-4px_hsl(var(--btn-violet)/0.7)] transition-all",
        warning: "bg-gradient-to-br from-btn-warning to-btn-warning-2 text-white border-0 shadow-[0_4px_14px_-4px_hsl(var(--btn-warning)/0.6)] hover:brightness-110 hover:shadow-[0_6px_18px_-4px_hsl(var(--btn-warning)/0.7)] transition-all",
        danger: "bg-gradient-to-br from-btn-danger to-btn-danger-2 text-white border-0 shadow-[0_4px_14px_-4px_hsl(var(--btn-danger)/0.6)] hover:brightness-110 hover:shadow-[0_6px_18px_-4px_hsl(var(--btn-danger)/0.7)] transition-all",
        link: "text-primary underline-offset-4 hover:underline",
      },
      size: {
        default: "h-10 px-4 py-2",
        sm: "h-9 rounded-md px-3",
        lg: "h-11 rounded-md px-8",
        icon: "h-10 w-10",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return <Comp className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props} />;
  },
);
Button.displayName = "Button";

export { Button, buttonVariants };
