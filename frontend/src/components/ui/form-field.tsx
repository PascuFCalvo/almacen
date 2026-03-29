import styles from "./form-field.module.css";

/* ── Field wrapper ── */
interface FieldProps {
  label?: string;
  bold?: boolean;
  fullWidth?: boolean;
  children: React.ReactNode;
  className?: string;
}

export function Field({ label, bold, fullWidth, children, className }: FieldProps) {
  const cls = [styles.field, fullWidth && styles.fullWidth, className].filter(Boolean).join(" ");
  return (
    <div className={cls}>
      {label && <label className={bold ? styles.labelBold : styles.label}>{label}</label>}
      {children}
    </div>
  );
}

/* ── Input ── */
interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  fullWidth?: boolean;
}

export function Input({ label, fullWidth, className, ...props }: InputProps) {
  const inputCls = [styles.input, className].filter(Boolean).join(" ");
  if (label) {
    return (
      <Field label={label} fullWidth={fullWidth}>
        <input className={inputCls} {...props} />
      </Field>
    );
  }
  return <input className={inputCls} {...props} />;
}

/* ── Select ── */
interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  fullWidth?: boolean;
  children: React.ReactNode;
}

export function Select({ label, fullWidth, className, children, ...props }: SelectProps) {
  const selectCls = [styles.select, className].filter(Boolean).join(" ");
  if (label) {
    return (
      <Field label={label} fullWidth={fullWidth}>
        <select className={selectCls} {...props}>{children}</select>
      </Field>
    );
  }
  return <select className={selectCls} {...props}>{children}</select>;
}

/* ── Textarea ── */
interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  fullWidth?: boolean;
}

export function Textarea({ label, fullWidth, className, ...props }: TextareaProps) {
  const textareaCls = [styles.textarea, className].filter(Boolean).join(" ");
  if (label) {
    return (
      <Field label={label} fullWidth={fullWidth}>
        <textarea className={textareaCls} {...props} />
      </Field>
    );
  }
  return <textarea className={textareaCls} {...props} />;
}

/* ── Form Grid ── */
interface FormGridProps {
  children: React.ReactNode;
  className?: string;
}

export function FormGrid({ children, className }: FormGridProps) {
  const cls = [styles.formGrid, className].filter(Boolean).join(" ");
  return <div className={cls}>{children}</div>;
}
