import styles from "./alert.module.css";

type AlertVariant = "error" | "warning" | "info" | "success";

interface AlertProps {
  variant?: AlertVariant;
  children: React.ReactNode;
  onClose?: () => void;
  className?: string;
}

export function Alert({ variant = "error", children, onClose, className }: AlertProps) {
  const cls = [styles.alert, styles[variant], className].filter(Boolean).join(" ");
  return (
    <div className={cls}>
      <span>{children}</span>
      {onClose && <button className={styles.closeBtn} onClick={onClose}>×</button>}
    </div>
  );
}
