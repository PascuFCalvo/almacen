import styles from "./tabs.module.css";

interface Tab {
  key: string;
  label: string;
}

interface TabsProps {
  tabs: Tab[];
  active: string;
  onChange: (key: string) => void;
  className?: string;
}

export function Tabs({ tabs, active, onChange, className }: TabsProps) {
  const cls = [styles.tabList, className].filter(Boolean).join(" ");
  return (
    <div className={cls}>
      {tabs.map((t) => (
        <button
          key={t.key}
          className={`${styles.tab}${active === t.key ? ` ${styles.active}` : ""}`}
          onClick={() => onChange(t.key)}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}
