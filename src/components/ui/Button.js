'use client';
import styles from './Button.module.css';
import Spinner from './Spinner';

/**
 * Reusable Button component
 * variant: primary | secondary | outline | ghost | danger
 * size: sm | md | lg
 */
export default function Button({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  fullWidth = false,
  type = 'button',
  onClick,
  className = '',
  ...props
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled || loading}
      className={[
        styles.btn,
        styles[variant],
        styles[size],
        fullWidth ? styles.fullWidth : '',
        loading ? styles.loading : '',
        className,
      ].join(' ')}
      {...props}
    >
      {loading && <Spinner size="sm" color="currentColor" />}
      <span>{children}</span>
    </button>
  );
}
