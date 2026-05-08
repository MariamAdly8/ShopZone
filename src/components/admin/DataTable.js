'use client';

import { useState } from 'react';
import Spinner from '@/components/ui/Spinner';
import styles from './DataTable.module.css';

export default function DataTable({ columns, rows, loading, actions, emptyMessage = 'No data found.' }) {
  return (
    <div className={styles.wrapper}>
      <div className={styles.tableScroll}>
        <table className={styles.table}>
          <thead>
            <tr>
              {columns.map((col) => (
                <th key={col.key} style={col.width ? { width: col.width } : undefined}>
                  {col.label}
                </th>
              ))}
              {actions && <th className={styles.actionsCol}>Actions</th>}
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={columns.length + (actions ? 1 : 0)} className={styles.loadingCell}>
                  <Spinner size="md" />
                </td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={columns.length + (actions ? 1 : 0)} className={styles.emptyCell}>
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              rows.map((row, rowIdx) => (
                <tr key={row._id || rowIdx}>
                  {columns.map((col) => (
                    <td key={col.key}>
                      {col.render ? col.render(row[col.key], row) : (row[col.key] ?? '—')}
                    </td>
                  ))}
                  {actions && (
                    <td className={styles.actionsCell}>
                      <div className={styles.actionBtns}>
                        {actions.map((action, i) => (
                          <button
                            key={i}
                            className={`${styles.actionBtn} ${action.variant ? styles[action.variant] : ''}`}
                            onClick={() => action.onClick(row)}
                            disabled={action.disabled?.(row)}
                          >
                            {action.label}
                          </button>
                        ))}
                      </div>
                    </td>
                  )}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function Pagination({ page, pages, onPage }) {
  if (pages <= 1) return null;
  return (
    <div className={styles.pagination}>
      <button className={styles.pageBtn} onClick={() => onPage(page - 1)} disabled={page <= 1}>← Prev</button>
      <span className={styles.pageInfo}>Page {page} of {pages}</span>
      <button className={styles.pageBtn} onClick={() => onPage(page + 1)} disabled={page >= pages}>Next →</button>
    </div>
  );
}
