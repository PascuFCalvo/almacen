import Link from "next/link";
import styles from "./page-header.module.css";

interface PageHeaderProps {
  title: string;
  subtitle?: string;
  backHref?: string;
  backLabel?: string;
  actions?: React.ReactNode;
}

export function PageHeader({ title, subtitle, backHref, backLabel = "← Volver", actions }: PageHeaderProps) {
  return (
    <div className={styles.header}>
      {backHref && <Link href={backHref} className={styles.backLink}>{backLabel}</Link>}
      <div className={styles.headerRow}>
        <div>
          <h1 className={styles.title}>{title}</h1>
          {subtitle && <p className={styles.subtitle}>{subtitle}</p>}
        </div>
        {actions && <div>{actions}</div>}
      </div>
    </div>
  );
}
