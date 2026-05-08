import styles from './StatsCard.module.css';

export default function StatsCard({ title, value, subtitle, icon, trend, color = 'default' }) {
  return (
    <div className={`${styles.card} ${styles[color]}`}>
      <div className={styles.header}>
        <div>
          <p className={styles.title}>{title}</p>
          <p className={styles.value}>{value}</p>
        </div>
        {icon && <div className={styles.icon}>{icon}</div>}
      </div>
      {(subtitle || trend !== undefined) && (
        <div className={styles.footer}>
          {trend !== undefined && (
            <span className={`${styles.trend} ${trend >= 0 ? styles.trendUp : styles.trendDown}`}>
              {trend >= 0 ? '▲' : '▼'} {Math.abs(trend)}%
            </span>
          )}
          {subtitle && <span className={styles.subtitle}>{subtitle}</span>}
        </div>
      )}
    </div>
  );
}
