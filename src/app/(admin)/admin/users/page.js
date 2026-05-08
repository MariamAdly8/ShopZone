'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { formatDate } from '@/utils/formatters';
import Badge from '@/components/ui/Badge';
import DataTable, { Pagination } from '@/components/admin/DataTable';
import styles from './page.module.css';

export default function AdminUsersPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const { toast } = useToast();

  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState({});
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');

  useEffect(() => {
    if (!authLoading && (!user || user.role !== 'admin')) router.push('/login');
  }, [user, authLoading, router]);

  const fetchUsers = () => {
    if (!user) return;
    setLoading(true);
    const params = new URLSearchParams({ page, limit: 15 });
    if (search) params.set('search', search);
    if (roleFilter) params.set('role', roleFilter);

    fetch(`/api/users?${params}`)
      .then((r) => r.json())
      .then((data) => { setUsers(data.users || []); setPagination(data.pagination || {}); })
      .finally(() => setLoading(false));
  };

  useEffect(() => { if (user) fetchUsers(); }, [user, page, roleFilter]);

  const handleSearch = (e) => {
    e.preventDefault();
    setPage(1);
    fetchUsers();
  };

  const patchUser = async (userId, updates, successMsg) => {
    try {
      const res = await fetch(`/api/users/${userId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      toast.success(successMsg);
      fetchUsers();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleDeactivate = (u) => patchUser(u._id, { isDeleted: !u.isDeleted }, u.isDeleted ? 'User reactivated' : 'User deactivated');
  const handleSetRole = (u, role) => patchUser(u._id, { role }, `Role changed to ${role}`);

  const columns = [
    {
      key: 'name',
      label: 'User',
      render: (name, row) => (
        <div className={styles.userCell}>
          <div className={styles.userAvatar}>{name?.[0]?.toUpperCase()}</div>
          <div>
            <p className={styles.userName}>{name}</p>
            <p className={styles.userEmail}>{row.email}</p>
          </div>
        </div>
      ),
    },
    { key: 'phone', label: 'Phone', render: (v) => v || '—' },
    {
      key: 'role',
      label: 'Role',
      render: (role) => (
        <Badge variant={role === 'admin' ? 'dark' : role === 'seller' ? 'accent' : 'default'}>
          {role}
        </Badge>
      ),
    },
    {
      key: 'isDeleted',
      label: 'Status',
      render: (isDeleted) => (
        <span>
          {isDeleted ? <Badge variant="default">Deactivated</Badge> : <Badge variant="success">Active</Badge>}
        </span>
      ),
    },
    { key: 'createdAt', label: 'Joined', render: (v) => formatDate(v) },
  ];

  const actions = [
    {
      label: 'Deactivate / Restore',
      onClick: handleDeactivate,
      disabled: (row) => row._id === user?._id,
    },
    {
      label: '→ Seller',
      onClick: (row) => handleSetRole(row, 'seller'),
      disabled: (row) => row.role === 'seller' || row._id === user?._id,
    },
    {
      label: '→ Customer',
      onClick: (row) => handleSetRole(row, 'customer'),
      disabled: (row) => row.role === 'customer' || row._id === user?._id,
    },
  ];

  return (
    <div className={`container ${styles.page}`}>
      <div className={styles.header}>
        <div>
          <h1 className={styles.title}>User Management</h1>
          <p className={styles.subtitle}>{pagination.total || 0} total users</p>
        </div>
      </div>

      {/* Filters */}
      <div className={styles.filters}>
        <form onSubmit={handleSearch} className={styles.searchForm}>
          <input
            type="text"
            placeholder="Search by name or email…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className={styles.searchInput}
          />
          <button type="submit" className={styles.searchBtn}>Search</button>
        </form>

        <select
          value={roleFilter}
          onChange={(e) => { setRoleFilter(e.target.value); setPage(1); }}
          className={styles.roleSelect}
        >
          <option value="">All Roles</option>
          <option value="customer">Customer</option>
          <option value="seller">Seller</option>
          <option value="admin">Admin</option>
        </select>
      </div>

      <DataTable
        columns={columns}
        rows={users}
        loading={loading}
        actions={actions}
        emptyMessage="No users found."
      />

      <Pagination page={page} pages={pagination.pages || 1} onPage={setPage} />
    </div>
  );
}
