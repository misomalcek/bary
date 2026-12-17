import { cva, type VariantProps } from "class-variance-authority";
import type { ButtonHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

const button = cva(
  "inline-flex items-center justify-center gap-2 rounded-md font-medium transition-opacity duration-200 disabled:pointer-events-none disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-copper",
  {
    variants: {
      variant: {
        solid: "bg-copper text-copper-ink hover:opacity-90",
        ghost: "bg-transparent text-fg hover:bg-surface-2",
        line: "border border-line bg-surface text-fg hover:border-copper",
        danger: "bg-transparent text-danger hover:bg-surface-2",
      },
      size: {
        md: "min-h-11 px-4 text-sm",
        sm: "min-h-11 px-3 text-sm",
      },
    },
    defaultVariants: { variant: "solid", size: "md" },
  },
);

export function Button({
  className,
  variant,
  size,
  type = "button",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & VariantProps<typeof button>) {
  return <button type={type} className={cn(button({ variant, size }), className)} {...props} />;
}
