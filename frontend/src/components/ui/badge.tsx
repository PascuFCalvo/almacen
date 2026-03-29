import styles from "./badge.module.css";

type BadgeColor = "default" | "blue" | "green" | "red" | "yellow" | "purple";

interface BadgeProps {
  color?: BadgeColor;
  small?: boolean;
  children: React.ReactNode;
  className?: string;
}

export function Badge({ color = "default", small, children, className }: BadgeProps) {
  const cls = [styles.badge, styles[color], small && styles.small, className].filter(Boolean).join(" ");
  return <span className={cls}>{children}</span>;
}
