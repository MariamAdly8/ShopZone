import styles from './Spinner.module.css';

export default function Spinner({ size = 'md', color, className = '' }) {
  return (
    <span
      className={`${styles.spinner} ${styles[size]} ${className}`}
      style={color ? { borderTopColor: color, borderColor: `${color}33` } : undefined}
      role="status"
      aria-label="Loading"
    />
  );
}
