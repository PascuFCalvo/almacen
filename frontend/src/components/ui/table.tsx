import styles from "./table.module.css";

interface BaseProps {
  children: React.ReactNode;
  className?: string;
}

export function TableWrapper({ children, className }: BaseProps) {
  const cls = [styles.wrapper, className].filter(Boolean).join(" ");
  return <div className={cls}>{children}</div>;
}

export function Table({ children, className }: BaseProps) {
  const cls = [styles.table, className].filter(Boolean).join(" ");
  return <table className={cls}>{children}</table>;
}

interface ThProps extends React.ThHTMLAttributes<HTMLTableCellElement> {
  align?: "left" | "right";
}

export function Th({ align = "left", className, children, ...props }: ThProps) {
  const cls = [align === "right" ? styles.thRight : styles.th, className].filter(Boolean).join(" ");
  return <th className={cls} {...props}>{children}</th>;
}

export function Tr({ children, className }: BaseProps) {
  const cls = [styles.tr, className].filter(Boolean).join(" ");
  return <tr className={cls}>{children}</tr>;
}

interface TdProps extends React.TdHTMLAttributes<HTMLTableCellElement> {
  align?: "left" | "right";
}

export function Td({ align = "left", className, children, ...props }: TdProps) {
  const cls = [align === "right" ? styles.tdRight : styles.td, className].filter(Boolean).join(" ");
  return <td className={cls} {...props}>{children}</td>;
}

export function TableEmpty({ children }: { children: React.ReactNode }) {
  return (
    <tr>
      <td colSpan={100} className={styles.empty}>{children}</td>
    </tr>
  );
}
