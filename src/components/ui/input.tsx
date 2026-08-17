import * as React from "react";

import { cn } from "@/lib/utils";

const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<"input">>(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(
          "flex h-10 w-full rounded-xl border border-input bg-[color-mix(in_oklab,var(--card)_50%,transparent)] backdrop-blur-xl px-3.5 py-2 text-base shadow-[inset_0_1px_0_0_color-mix(in_oklab,white_28%,transparent)] transition-all duration-300 file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground hover:border-[color-mix(in_oklab,var(--accent)_35%,transparent)] focus-visible:outline-none focus-visible:border-[color-mix(in_oklab,var(--accent)_55%,transparent)] focus-visible:shadow-[0_0_0_4px_color-mix(in_oklab,var(--accent)_25%,transparent),0_10px_30px_-12px_color-mix(in_oklab,var(--accent)_45%,transparent)] disabled:cursor-not-allowed disabled:opacity-50 md:text-sm",
          className,
        )}
        ref={ref}
        {...props}
      />
    );
  },
);
Input.displayName = "Input";

export { Input };
