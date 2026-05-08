'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import Button from '@/components/ui/Button';
import Input, { Textarea } from '@/components/ui/Input';
import Modal from '@/components/ui/Modal';
import DataTable from '@/components/admin/DataTable';
import ImageUpload from '@/components/ui/ImageUpload';
import styles from '../dashboard/page.module.css';
import Badge from '@/components/ui/Badge';

const EMPTY_CATEGORY = { name: '' };

export default function AdminCategoriesPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const { toast } = useToast();

  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState(null);
  const [form, setForm] = useState(EMPTY_CATEGORY);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!authLoading && (!user || user.role !== 'admin')) {
      router.push('/login');
    }
  }, [user, authLoading, router]);

  const fetchCategories = () => {
    setLoading(true);
    fetch('/api/categories')
      .then((r) => r.json())
      .then((data) => setCategories(data.categories || []))
      .catch(() => toast.error('Failed to load categories'))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    if (user && user.role === 'admin') fetchCategories();
  }, [user]);

  const openCreate = () => {
    setEditingCategory(null);
    setForm(EMPTY_CATEGORY);
    setModalOpen(true);
  };

  const openEdit = (category) => {
    setEditingCategory(category);
    setForm({
      name: category.name || ''
    });
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    if (!form.name.trim()) return toast.error('Category name is required');

    setSaving(true);
    try {
      const url = editingCategory ? `/api/categories/${editingCategory._id}` : '/api/categories';
      const method = editingCategory ? 'PATCH' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save category');

      toast.success(editingCategory ? 'Category updated!' : 'Category created!');
      setModalOpen(false);
      fetchCategories();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (category) => {
    if (!confirm(`Are you sure you want to delete "${category.name}"? This might affect products linked to it.`)) return;
    try {
      const res = await fetch(`/api/categories/${category._id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('Delete failed');
      toast.success('Category deleted successfully');
      fetchCategories();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const columns = [
    {
      key: 'name',
      label: 'Category',
      render: (name, row) => (
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          {row.image ? (
            <img src={row.image} alt={name} style={{ width: '40px', height: '40px', borderRadius: '8px', objectFit: 'cover' }} />
          ) : (
            <div style={{ width: '40px', height: '40px', borderRadius: '8px', background: '#eee', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>🗂️</div>
          )}
          <span style={{ fontWeight: '600' }}>{name}</span>
        </div>
      ),
    },
    { key: 'slug', label: 'Slug', render: (slug) => <Badge variant="default">{slug}</Badge> },
  ];

  const actions = [
    { label: 'Edit', onClick: openEdit },
    { label: 'Delete', onClick: handleDelete, variant: 'danger' },
  ];

  return (
    <div className={`container ${styles.page}`}>
      <div className={styles.header}>
        <div>
          <h1 className={styles.title}>Manage Categories</h1>
          <p className={styles.subtitle}>Add, edit, or remove product categories</p>
        </div>
        <Button onClick={openCreate}>+ New Category</Button>
      </div>

      <DataTable
        columns={columns}
        rows={categories}
        loading={loading}
        actions={actions}
        emptyMessage="No categories found. Create one to get started!"
      />

      {/* Modal for Create/Edit */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingCategory ? 'Edit Category' : 'New Category'}
      >
        <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
          <Input 
            label="Category Name" 
            value={form.name} 
            onChange={(e) => setForm({ ...form, name: e.target.value })} 
            required 
            fullWidth 
          />
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '20px' }}>
            <Button type="button" variant="ghost" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>
              {editingCategory ? 'Save Changes' : 'Create Category'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}