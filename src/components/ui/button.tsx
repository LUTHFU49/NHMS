import * as React from "react";
import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "relative inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-full text-sm font-medium cursor-pointer transition-all duration-300 focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.97] [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default:
          "text-primary-foreground shadow-[0_10px_30px_-10px_color-mix(in_oklab,var(--accent)_55%,transparent)] hover:shadow-[0_16px_44px_-12px_color-mix(in_oklab,var(--accent)_70%,transparent)] hover:-translate-y-[1px] btn-sheen ring-glow bg-[image:var(--gradient-brand)]",
        destructive:
          "bg-destructive text-destructive-foreground shadow-sm hover:bg-destructive/90 hover:-translate-y-[1px] ring-glow",
        outline:
          "border border-border bg-[color-mix(in_oklab,var(--card)_60%,transparent)] backdrop-blur-xl text-foreground hover:bg-[color-mix(in_oklab,var(--accent)_10%,var(--card))] hover:border-[color-mix(in_oklab,var(--accent)_40%,transparent)] ring-glow",
        secondary:
          "bg-secondary text-secondary-foreground shadow-sm hover:bg-secondary/80 ring-glow",
        ghost:
          "hover:bg-[color-mix(in_oklab,var(--foreground)_6%,transparent)] hover:text-foreground text-muted-foreground ring-glow",
        link: "text-accent underline-offset-4 hover:underline rounded-md",
        glass:
          "glass text-foreground hover:-translate-y-[1px] hover:shadow-[0_24px_60px_-24px_color-mix(in_oklab,var(--primary)_50%,transparent)] ring-glow",
      },
      size: {
        default: "h-10 px-5 py-2",
        sm: "h-8 px-3.5 text-xs",
        lg: "h-11 px-8 text-[15px]",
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
  extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button";
    return (
      <Comp className={cn(buttonVariants({ variant, size, className }))} ref={ref} {...props} />
    );
  },
);
Button.displayName = "Button";

export { Button, buttonVariants };
