import type { HTMLAttributes, ReactNode } from "react";

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  padding?: "none" | "sm" | "md";
}

export function Card({ children, className = "", padding = "md", ...rest }: CardProps) {
  const padClass =
    padding === "none" ? "" : padding === "sm" ? "p-3.5" : "p-4";
  return (
    <div className={`pg-card ${padClass} ${className}`.trim()} {...rest}>
      {children}
    </div>
  );
}
