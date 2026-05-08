'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import Badge from '@/components/ui/Badge';
import styles from './page.module.css';

export default function ProfilePage() {
  const router = useRouter();
  const { user, loading, updateUser, logout } = useAuth();
  const { toast } = useToast();

  const [tab, setTab] = useState('info');
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ name: '', phone: '' });

  const [addrForm, setAddrForm] = useState({
    label: 'Home', street: '', city: '', state: '', country: 'US', zipCode: '', isDefault: false,
  });

  const [passForm, setPassForm] = useState({ currentPassword: '', newPassword: '' });
  const [changingPass, setChangingPass] = useState(false);

  useEffect(() => {
    if (user) setForm({ name: user.name || '', phone: user.phone || '' });
  }, [user]);

  useEffect(() => {
    if (!loading && !user) router.push('/login');
  }, [user, loading, router]);

  if (loading || !user) return null;

  const set = (obj, setFn) => (key) => (e) =>
    setFn({ ...obj, [key]: e.target.type === 'checkbox' ? e.target.checked : e.target.value });

  const handleSaveInfo = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch('/api/auth/me', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      updateUser(data.user);
      toast.success('Profile updated!');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleAddAddress = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const addresses = [...(user.addresses || []), addrForm];
      const res = await fetch('/api/auth/me', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ addresses }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      updateUser(data.user);
      setAddrForm({ label: 'Home', street: '', city: '', state: '', country: 'US', zipCode: '', isDefault: false });
      toast.success('Address added!');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleRemoveAddress = async (idx) => {
    const addresses = user.addresses.filter((_, i) => i !== idx);
    try {
      const res = await fetch('/api/auth/me', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ addresses }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      updateUser(data.user);
      toast.success('Address removed');
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setChangingPass(true);
    try {
      const res = await fetch('/api/auth/change-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(passForm),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      
      toast.success('Password changed successfully!');
      setPassForm({ currentPassword: '', newPassword: '' }); 
    } catch (err) {
      toast.error(err.message);
    } finally {
      setChangingPass(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    router.push('/');
  };

  const TABS = [
    { id: 'info', label: 'Personal Info' },
    { id: 'addresses', label: 'Addresses' },
    { id: 'security', label: 'Security' },
  ];

  return (
    <div className={`container ${styles.page}`}>
      <div className={styles.pageHeader}>
        <div>
          <h1 className={styles.title}>My Profile</h1>
          <p className={styles.subtitle}>Manage your account details and preferences</p>
        </div>
        <Badge variant={user.role === 'admin' ? 'dark' : user.role === 'seller' ? 'accent' : 'default'} size="lg">
          {user.role}
        </Badge>
      </div>

      <div className={styles.layout}>
        <aside className={styles.sidebar}>
          <div className={styles.avatar}>
            <div className={styles.avatarCircle}>
              {user.name?.[0]?.toUpperCase()}
            </div>
            <div>
              <p className={styles.avatarName}>{user.name}</p>
              <p className={styles.avatarEmail}>{user.email}</p>
            </div>
          </div>

          <nav className={styles.tabs}>
            {TABS.map((t) => (
              <button
                key={t.id}
                className={`${styles.tabBtn} ${tab === t.id ? styles.tabBtnActive : ''}`}
                onClick={() => setTab(t.id)}
              >
                {t.label}
              </button>
            ))}
          </nav>

          <div className={styles.quickLinks}>
            <button className={styles.quickLink} onClick={() => router.push('/orders')}>
              📦 My Orders
            </button>
            <button className={styles.quickLink} onClick={() => router.push('/wishlist')}>
              ❤️ Wishlist
            </button>
            {user.role === 'seller' && (
              <button className={styles.quickLink} onClick={() => router.push('/seller/dashboard')}>
                🏪 Seller Dashboard
              </button>
            )}
            {user.role === 'admin' && (
              <button className={styles.quickLink} onClick={() => router.push('/admin/dashboard')}>
                ⚙️ Admin Panel
              </button>
            )}
          </div>

          <Button variant="ghost" fullWidth onClick={handleLogout} className={styles.logoutBtn}>
            Sign out
          </Button>
        </aside>

        <div className={styles.content}>
          {tab === 'info' && (
            <div className={styles.section}>
              <h2 className={styles.sectionTitle}>Personal Information</h2>
              <form onSubmit={handleSaveInfo} className={styles.form}>
                <Input label="Full Name" value={form.name} onChange={set(form, setForm)('name')} required fullWidth />
                <Input label="Email address" type="email" value={user.email} disabled fullWidth hint="Email cannot be changed" />
                <Input label="Phone number" type="tel" value={form.phone} onChange={set(form, setForm)('phone')} placeholder="+1 555 000 0000" fullWidth />
                <div className={styles.formFooter}>
                  <Button type="submit" loading={saving}>Save Changes</Button>
                </div>
              </form>
            </div>
          )}

          {tab === 'addresses' && (
            <div className={styles.section}>
              <h2 className={styles.sectionTitle}>Shipping Addresses</h2>
              {user.addresses?.length > 0 ? (
                <div className={styles.addressList}>
                  {user.addresses.map((addr, i) => (
                    <div key={i} className={`${styles.addressCard} ${addr.isDefault ? styles.addressDefault : ''}`}>
                      <div className={styles.addressHeader}>
                        <span className={styles.addressLabel}>{addr.label}</span>
                        {addr.isDefault && <Badge variant="accent" size="sm">Default</Badge>}
                      </div>
                      <p className={styles.addressText}>
                        {addr.street}<br />
                        {addr.city}, {addr.state} {addr.zipCode}<br />
                        {addr.country}
                      </p>
                      <button className={styles.removeAddr} onClick={() => handleRemoveAddress(i)}>Remove</button>
                    </div>
                  ))}
                </div>
              ) : (
                <p className={styles.noData}>No saved addresses yet.</p>
              )}

              <div className={styles.addAddrForm}>
                <h3 className={styles.addAddrTitle}>Add New Address</h3>
                <form onSubmit={handleAddAddress} className={styles.addrGrid}>
                  <Input label="Label" value={addrForm.label} onChange={set(addrForm, setAddrForm)('label')} placeholder="Home, Work…" fullWidth />
                  <div style={{ gridColumn: '1 / -1' }}>
                    <Input label="Street Address" value={addrForm.street} onChange={set(addrForm, setAddrForm)('street')} required fullWidth />
                  </div>
                  <Input label="City" value={addrForm.city} onChange={set(addrForm, setAddrForm)('city')} required fullWidth />
                  <Input label="State" value={addrForm.state} onChange={set(addrForm, setAddrForm)('state')} fullWidth />
                  <Input label="ZIP Code" value={addrForm.zipCode} onChange={set(addrForm, setAddrForm)('zipCode')} required fullWidth />
                  <div style={{ gridColumn: '1 / -1', display: 'flex', alignItems: 'center', gap: 'var(--space-3)' }}>
                    <input type="checkbox" id="isDefault" checked={addrForm.isDefault} onChange={(e) => setAddrForm({ ...addrForm, isDefault: e.target.checked })} style={{ accentColor: 'var(--color-accent)', width: 16, height: 16 }} />
                    <label htmlFor="isDefault" style={{ fontSize: 'var(--text-sm)', color: 'var(--color-text-secondary)', cursor: 'pointer' }}>Set as default address</label>
                  </div>
                  <div style={{ gridColumn: '1 / -1' }}>
                    <Button type="submit" loading={saving}>Add Address</Button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {tab === 'security' && (
            <div className={styles.section}>
              <h2 className={styles.sectionTitle}>Security Settings</h2>
              
              <div className={styles.securityInfo}>
                <div style={{ border: '1px solid #e2e8f0', padding: '20px', borderRadius: '8px', marginBottom: '20px' }}>
                  <h3 style={{ fontSize: '1.1rem', marginBottom: '15px' }}>Change Password</h3>
                  <form onSubmit={handleChangePassword} style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                    <Input 
                      label="Current Password" 
                      type="password" 
                      value={passForm.currentPassword} 
                      onChange={set(passForm, setPassForm)('currentPassword')} 
                      required 
                      fullWidth 
                    />
                    <Input 
                      label="New Password" 
                      type="password" 
                      value={passForm.newPassword} 
                      onChange={set(passForm, setPassForm)('newPassword')} 
                      required 
                      fullWidth 
                    />
                    <div>
                      <Button type="submit" loading={changingPass}>Update Password</Button>
                    </div>
                  </form>
                </div>

                <div className={styles.securityItem} style={{ border: '1px solid #e2e8f0', padding: '20px', borderRadius: '8px' }}>
                  <div>
                    <p className={styles.securityLabel}>Account Role</p>
                    <p className={styles.securityDesc}>{user.role}</p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}