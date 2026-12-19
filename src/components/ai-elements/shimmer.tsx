import { motion } from "motion/react";
import { memo } from "react";

import { cn } from "@/lib/utils";

export interface TextShimmerProps {
  children: string;
  className?: string;
  duration?: number;
}

const ShimmerComponent = ({ children, className, duration = 2 }: TextShimmerProps) => (
  <motion.p
    animate={{ backgroundPosition: "0% center" }}
    className={cn(
      "relative inline-block bg-[length:250%_100%,auto] bg-clip-text text-transparent [--spread:48px]",
      "[--bg:linear-gradient(90deg,#0000_calc(50%-var(--spread)),var(--color-background),#0000_calc(50%+var(--spread)))] [background-repeat:no-repeat,padding-box]",
      className,
    )}
    initial={{ backgroundPosition: "100% center" }}
    style={{
      backgroundImage:
        "var(--bg), linear-gradient(var(--color-muted-foreground), var(--color-muted-foreground))",
    }}
    transition={{ duration, ease: "linear", repeat: Number.POSITIVE_INFINITY }}
  >
    {children}
  </motion.p>
);

export const Shimmer = memo(ShimmerComponent);
