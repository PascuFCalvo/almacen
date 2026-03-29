import styles from "./card.module.css";

interface CardProps {
  children: React.ReactNode;
  className?: string;
  compact?: boolean;
  onClick?: () => void;
  style?: React.CSSProperties;
}

export function Card({ children, className, compact, onClick, style }: CardProps) {
  const cls = [
    styles.card,
    compact && styles.compact,
    onClick && styles.clickable,
    className,
  ].filter(Boolean).join(" ");

  return (
    <div className={cls} onClick={onClick} style={style}>
      {children}
    </div>
  );
}
