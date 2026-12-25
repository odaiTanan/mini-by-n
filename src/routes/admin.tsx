import { createFileRoute, Link } from '@tanstack/react-router';
import { QueryClient, QueryClientProvider, useSuspenseQuery, useQueryClient } from '@tanstack/react-query';
import { Suspense, useEffect, useState, FormEvent } from 'react';
import { Plus, Trash2, Edit, Loader2, X, Upload, ArrowLeft, LogOut, Lock } from 'lucide-react';
import { Brand } from '@/components/brand';
import { portfolioOptions } from '@/lib/portfolio';
import { createUploadSignature, savePortfolio, deletePortfolio, getOrphanMedia, deleteOrphanMedia, getAdminStatus } from '@/lib/portfolio.functions';
import { categories, metadata, optimizedImage } from '@/lib/portfolio.helpers';
import { supabase } from "@/lib/supabase-client";
import type { Session } from '@supabase/supabase-js';

export const Route = createFileRoute('/admin')({
  head: () => metadata('إدارة الأعمال | N Bites', 'لوحة تحكم إدارة معرض الأعمال والأصناف'),
  component: AdminGate,
});

function AdminGate() {
  const [queryClient] = useState(() => new QueryClient());
  const [session, setSession] = useState<Session | null | undefined>(undefined);
  const [isAdmin, setIsAdmin] = useState<boolean | null>(null);

  useEffect(() => {
    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      if (active) setSession(data.session);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_event, s) => {
      if (active) {
        setSession(s);
        setIsAdmin(null);
      }
    });
    return () => { active = false; sub.subscription.unsubscribe(); };
  }, []);

  useEffect(() => {
    if (!session) { setIsAdmin(null); return; }
    let active = true;
    getAdminStatus()
      .then(() => { if (active) setIsAdmin(true); })
      .catch(() => { if (active) setIsAdmin(false); });
    return () => { active = false; };
  }, [session]);

  if (session === undefined) {
    return <div className="auth-shell"><div className="auth-card"><h1>جاري التحميل…</h1></div></div>;
  }

  if (!session) {
    return <LoginForm />;
  }

  if (isAdmin === null) {
    return <div className="auth-shell"><div className="auth-card"><h1>جاري التحقق من الصلاحيات…</h1></div></div>;
  }

  if (!isAdmin) {
    return (
      <div className="auth-shell">
        <div className="auth-card">
          <div className="auth-logo"><Lock size={48} /></div>
          <h1>هذا الحساب لا يملك صلاحية الإدارة</h1>
          <p className="form-message">سجّل الدخول بحساب مشرف مختلف أو تواصل مع مدير الموقع.</p>
          <button className="pill-button filled" style={{ width: '100%' }} onClick={() => supabase.auth.signOut()}>
            <LogOut size={16} /> تسجيل الخروج
          </button>
        </div>
      </div>
    );
  }

  return (
    <QueryClientProvider client={queryClient}>
      <Suspense fallback={<div className="auth-shell"><div className="auth-card"><h1>جاري تحميل الأعمال…</h1></div></div>}>
        <AdminPage />
      </Suspense>
    </QueryClientProvider>
  );
}

function LoginForm() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const { error: err } = await supabase.auth.signInWithPassword({ email, password });
    if (err) setError(err.message === 'Invalid login credentials' ? 'البريد الإلكتروني أو كلمة المرور غير صحيحة' : err.message);
    setLoading(false);
  };

  return (
    <div className="auth-shell" dir="rtl">
      <div className="auth-card">
        <div className="auth-logo"><Brand /></div>
        <h1>تسجيل الدخول للإدارة</h1>
        <form onSubmit={handleLogin}>
          <label className="field-label" htmlFor="admin-email">البريد الإلكتروني</label>
          <input
            id="admin-email"
            type="email"
            value={email}
            onChange={e => setEmail(e.target.value)}
            className="admin-input"
            required
            dir="ltr"
            autoComplete="email"
          />
          <label className="field-label" htmlFor="admin-password">كلمة المرور</label>
          <input
            id="admin-password"
            type="password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            className="admin-input"
            required
            dir="ltr"
            autoComplete="current-password"
          />
          {error && <p className="form-message" style={{ color: 'var(--destructive)' }}>{error}</p>}
          <button type="submit" className="pill-button filled" style={{ width: '100%', marginTop: '18px' }} disabled={loading}>
            {loading ? <Loader2 size={16} className="spin" /> : 'دخول'}
          </button>
        </form>
        <p style={{ textAlign: 'center', marginTop: '18px' }}>
          <Link to="/" style={{ fontSize: '12px', color: 'var(--muted-foreground)' }}>← العودة للموقع</Link>
        </p>
      </div>
    </div>
  );
}

function AdminPage() {
  const queryClient = useQueryClient();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    category: 'ميني ساندويتش',
    price: '',
    is_featured: false,
    sort_order: 0,
    images: [] as { url: string; public_id: string }[],
  });
  const [newImages, setNewImages] = useState<File[]>([]);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const { data } = useSuspenseQuery(portfolioOptions());
  const items = data.items;

  const refresh = () => queryClient.invalidateQueries({ queryKey: ['portfolio'] });

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setUploading(true);
    try {
      const uploadedImages: { url: string; public_id: string }[] = [];
      for (const file of newImages) {
        const sig = await createUploadSignature();
        const fd = new FormData();
        Object.entries(sig.params).forEach(([k, v]) => fd.append(k, v as string));
        fd.append('file', file);
        fd.append('api_key', sig.api_key);
        fd.append('signature', sig.signature);
        const res = await fetch(`https://api.cloudinary.com/v1_1/${sig.cloud_name}/image/upload`, { method: 'POST', body: fd });
        if (!res.ok) throw new Error('فشل رفع الصورة إلى Cloudinary');
        const up = await res.json();
        uploadedImages.push({ url: up.secure_url, public_id: up.public_id });
      }
      const allImages = [...formData.images, ...uploadedImages];
      await savePortfolio({
        data: {
          id: editingId ?? undefined,
          title: formData.title,
          description: formData.description,
          category: formData.category as any,
          price: formData.price || null,
          is_featured: formData.is_featured,
          sort_order: formData.sort_order,
          images: allImages,
        },
      });
      setMessage({ type: 'success', text: editingId ? 'تم تحديث العمل' : 'تم إضافة العمل' });
      setShowForm(false);
      resetForm();
      await refresh();
    } catch (err: any) {
      setMessage({ type: 'error', text: err?.message || 'حدث خطأ' });
    } finally {
      setUploading(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('هل أنت متأكد من حذف هذا العمل؟')) return;
    try {
      await deletePortfolio({ data: { id } });
      setMessage({ type: 'success', text: 'تم الحذف' });
      await refresh();
    } catch (err: any) {
      setMessage({ type: 'error', text: err?.message || 'فشل الحذف' });
    }
  };

  const startEdit = (id: string) => {
    const item = items.find(i => i.id === id);
    if (!item) return;
    setFormData({
      title: item.title,
      description: item.description,
      category: item.category,
      price: item.price || '',
      is_featured: item.is_featured,
      sort_order: item.sort_order,
      images: item.images,
    });
    setNewImages([]);
    setEditingId(id);
    setShowForm(true);
  };

  const removeImage = (public_id: string) => {
    setFormData(prev => ({ ...prev, images: prev.images.filter(i => i.public_id !== public_id) }));
  };

  const resetForm = () => {
    setFormData({
      title: '',
      description: '',
      category: 'ميني ساندويتش',
      price: '',
      is_featured: false,
      sort_order: 0,
      images: [],
    });
    setNewImages([]);
    setEditingId(null);
  };

  return (
    <div className="admin-shell" dir="rtl">
      <header className="admin-header">
        <Brand />
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <Link to="/" className="pill-button" style={{ padding: '8px 16px' }}>
            <ArrowLeft size={16} /> العودة للموقع
          </Link>
          <button className="pill-button" style={{ padding: '8px 16px' }} onClick={() => supabase.auth.signOut()}>
            <LogOut size={16} /> خروج
          </button>
        </div>
      </header>

      <main className="site-container admin-main">
        <div className="admin-toolbar">
          <h1 className="admin-title">إدارة المعرض</h1>
          <button className="pill-button filled" onClick={() => { resetForm(); setShowForm(true); }}>
            <Plus size={18} /> عمل جديد
          </button>
        </div>

        {message && (
          <div className={`message ${message.type}`} onClick={() => setMessage(null)}>
            {message.text}
          </div>
        )}

        {showForm && (
          <AdminForm
            formData={formData}
            setFormData={setFormData}
            newImages={newImages}
            setNewImages={setNewImages}
            uploading={uploading}
            editingId={editingId}
            onSubmit={handleSubmit}
            onCancel={() => { setShowForm(false); resetForm(); }}
            onRemoveImage={removeImage}
          />
        )}

        <div className="admin-grid">
          {items.map(item => (
            <AdminItemCard key={item.id} item={item} onEdit={startEdit} onDelete={handleDelete} />
          ))}
          {!items.length && <div className="empty-state">لا توجد أعمال بعد. أضف أول عمل.</div>}
        </div>

        <OrphanMediaSection onDeleted={refresh} />
      </main>
    </div>
  );
}

function AdminForm({ formData, setFormData, newImages, setNewImages, uploading, editingId, onSubmit, onCancel, onRemoveImage }: any) {
  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    setNewImages((prev: File[]) => [...prev, ...files]);
    e.target.value = '';
  };

  const totalImages = formData.images.length + newImages.length;

  return (
    <div className="admin-form-overlay" onClick={onCancel}>
      <div className="admin-form" onClick={e => e.stopPropagation()}>
        <div className="form-header">
          <h2>{editingId ? 'تعديل العمل' : 'عمل جديد'}</h2>
          <button className="icon-btn" onClick={onCancel}><X size={20} /></button>
        </div>
        <form onSubmit={onSubmit}>
          <div className="form-grid">
            <div className="form-field">
              <label>العنوان *</label>
              <input type="text" value={formData.title} onChange={e => setFormData((p: any) => ({ ...p, title: e.target.value }))} required maxLength={120} />
            </div>
            <div className="form-field">
              <label>التصنيف *</label>
              <select value={formData.category} onChange={e => setFormData((p: any) => ({ ...p, category: e.target.value }))} required>
                {categories.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div className="form-field">
              <label>السعر</label>
              <input type="text" value={formData.price} onChange={e => setFormData((p: any) => ({ ...p, price: e.target.value }))} placeholder="مثال: 1500 جنيه" maxLength={80} />
            </div>
            <div className="form-field">
              <label>ترتيب العرض</label>
              <input type="number" value={formData.sort_order} onChange={e => setFormData((p: any) => ({ ...p, sort_order: Number(e.target.value) }))} min={0} max={100000} />
            </div>
            <div className="form-field checkbox-field full-width">
              <label>
                <input type="checkbox" checked={formData.is_featured} onChange={e => setFormData((p: any) => ({ ...p, is_featured: e.target.checked }))} />
                عمل مميز
              </label>
            </div>
            <div className="form-field full-width">
              <label>الوصف</label>
              <textarea value={formData.description} onChange={e => setFormData((p: any) => ({ ...p, description: e.target.value }))} rows={4} maxLength={3000} />
            </div>
          </div>

          <div className="form-section">
            <h3>الصور <span className="image-count">({totalImages} / 12)</span></h3>
            {totalImages < 12 && (
              <div className="drop-zone" onClick={() => document.getElementById('image-upload')?.click()}>
                <Upload size={32} />
                <p>اضغط لاختيار صور للرفع</p>
                <p className="hint">JPG, PNG, WebP — حتى 5 ميجابايت للصورة</p>
                <input id="image-upload" type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={handleImageChange} style={{ display: 'none' }} />
              </div>
            )}
            <div className="image-previews">
              {formData.images.map((img: any) => (
                <div key={img.public_id} className="image-preview existing">
                  <img src={optimizedImage(img.url, 400)} alt="" />
                  <button type="button" className="remove-btn" onClick={() => onRemoveImage(img.public_id)}><X size={16} /></button>
                  <span className="badge existing-badge">محفوظة</span>
                </div>
              ))}
              {newImages.map((file: File, idx: number) => (
                <div key={idx} className="image-preview new">
                  <img src={URL.createObjectURL(file)} alt="" />
                  <button type="button" className="remove-btn" onClick={() => setNewImages((prev: File[]) => prev.filter((_, i) => i !== idx))}><X size={16} /></button>
                  <span className="badge new-badge">جديدة</span>
                </div>
              ))}
            </div>
          </div>

          <div className="form-actions">
            <button type="button" className="pill-button" onClick={onCancel}>إلغاء</button>
            <button type="submit" className="pill-button filled" disabled={uploading || totalImages === 0}>
              {uploading ? <Loader2 size={18} className="spin" /> : <span>{editingId ? 'حفظ التغييرات' : 'إضافة العمل'}</span>}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function AdminItemCard({ item, onEdit, onDelete }: any) {
  return (
    <article className="admin-item">
      <div className="item-image">
        <img src={optimizedImage(item.images[0]?.url || '', 600)} alt={item.title} />
        <span className="card-tag">{item.category}</span>
        {item.is_featured && <span className="featured-badge">مميز</span>}
      </div>
      <div className="item-info">
        <h3>{item.title}</h3>
        <p>{item.price || '—'}</p>
        <p className="item-description">{item.description}</p>
      </div>
      <div className="admin-item-actions">
        <button className="pill-button" onClick={() => onEdit(item.id)}><Edit size={14} /> تعديل</button>
        <button className="pill-button" onClick={() => onDelete(item.id)}><Trash2 size={14} /> حذف</button>
      </div>
    </article>
  );
}

function OrphanMediaSection({ onDeleted }: { onDeleted: () => void }) {
  const [orphans, setOrphans] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);

  const loadOrphans = async () => {
    setLoading(true);
    try {
      const data = await getOrphanMedia();
      setOrphans(data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (public_id: string) => {
    if (!confirm('حذف هذه الصورة غير المستخدمة نهائياً؟')) return;
    try {
      await deleteOrphanMedia({ data: { public_id } });
      setOrphans(prev => prev.filter(o => o.public_id !== public_id));
    } catch (err: any) {
      alert(err?.message || 'فشل الحذف');
    }
  };

  return (
    <div className="orphan-section">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
        <h3 style={{ margin: 0, fontSize: '15px' }}>الصور غير المستخدمة</h3>
        <button className="pill-button" onClick={() => { setOpen(!open); if (!open) loadOrphans(); }}>
          {loading ? <Loader2 size={14} className="spin" /> : (open ? 'إخفاء' : 'عرض')}
        </button>
      </div>
      {open && (
        <div className="orphan-grid">
          {orphans.map((img: any) => (
            <div key={img.public_id} className="orphan-item">
              <img src={optimizedImage(img.url, 300)} alt="" />
              <button className="pill-button danger" onClick={() => handleDelete(img.public_id)}>
                <Trash2 size={14} /> حذف
              </button>
            </div>
          ))}
          {!orphans.length && !loading && <p style={{ color: 'var(--muted-foreground)', fontSize: '13px' }}>لا توجد صور غير مستخدمة.</p>}
        </div>
      )}
    </div>
  );
}