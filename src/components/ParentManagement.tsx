import React from 'react';
import { ParentDto } from '../types';
import { apiService } from '../services/api';

interface ParentManagementProps {
  onClose?: () => void;
}

const ParentManagement: React.FC<ParentManagementProps> = ({ onClose }) => {
  const [parents, setParents] = React.useState<ParentDto[]>([]);
  const [loading, setLoading] = React.useState<boolean>(true);
  const [form, setForm] = React.useState<Partial<ParentDto>>({
    firstName: '',
    lastName: '',
    email: '',
    phoneNumber: '',
    address: '',
    relationshipType: 'Parent',
    studentNumbers: [],
    username: '',
    password: ''
  });
  const [studentNumberInput, setStudentNumberInput] = React.useState<string>('');
  const [submitting, setSubmitting] = React.useState<boolean>(false);

  const fetchData = React.useCallback(async () => {
    try {
      setLoading(true);
      const data = await apiService.getAllParents();
      setParents(Array.isArray(data) ? data : []);
    } catch (e) {
      console.error('Failed to load parents', e);
      setParents([]);
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    fetchData();
  }, [fetchData]);

  const addStudentNumber = () => {
    const trimmed = (studentNumberInput || '').trim();
    if (!trimmed) return;
    const list = form.studentNumbers || [];
    if (!list.includes(trimmed)) {
      setForm({ ...form, studentNumbers: [...list, trimmed] });
      setStudentNumberInput('');
    }
  };

  const removeStudentNumber = (sn: string) => {
    const list = form.studentNumbers || [];
    setForm({ ...form, studentNumbers: list.filter(s => s !== sn) });
  };

  const validate = (): string | null => {
    if (!form.firstName || form.firstName.trim() === '') return 'First Name is required';
    if (!form.lastName || form.lastName.trim() === '') return 'Last Name is required';
    if (!form.studentNumbers || form.studentNumbers.length === 0) return 'At least one student number is required';
    if (form.email && form.email.trim() !== '') {
      const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!re.test(form.email)) return 'Invalid email address';
    }
    return null;
  };

  const handleCreate = async () => {
    const err = validate();
    if (err) {
      alert(err);
      return;
    }
    try {
      setSubmitting(true);
      const payload: ParentDto = {
        firstName: (form.firstName || '').trim(),
        lastName: (form.lastName || '').trim(),
        email: form.email?.trim(),
        phoneNumber: form.phoneNumber?.trim(),
        address: form.address?.trim(),
        relationshipType: form.relationshipType,
        studentNumbers: form.studentNumbers || [],
        username: form.username?.trim() || undefined,
        password: form.password?.trim() || undefined,
      } as ParentDto;
      const created = await apiService.createParent(payload);
      console.log('Parent created (web):', created);
      await fetchData();
      setForm({
        firstName: '',
        lastName: '',
        email: '',
        phoneNumber: '',
        address: '',
        relationshipType: 'Parent',
        studentNumbers: [],
        username: '',
        password: ''
      });
      alert(`Parent created. Username: ${created.username || 'generated'}${created.password ? `, Password: ${created.password}` : ''}`);
    } catch (e: any) {
      console.error('Create parent failed', e);
      alert(e?.response?.data?.message || 'Failed to create parent');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="p-4">Loading...</div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white border border-gray-200 rounded-lg p-4">
          <h4 className="text-base font-semibold text-gray-900 mb-3">Create Parent</h4>
          <div className="grid grid-cols-1 gap-3">
            <div>
              <label className="block text-sm text-gray-700 mb-1">First Name *</label>
              <input className="w-full border rounded px-3 py-2" value={form.firstName || ''} onChange={e => setForm({ ...form, firstName: e.target.value })} />
            </div>
            <div>
              <label className="block text-sm text-gray-700 mb-1">Last Name *</label>
              <input className="w-full border rounded px-3 py-2" value={form.lastName || ''} onChange={e => setForm({ ...form, lastName: e.target.value })} />
            </div>
            <div>
              <label className="block text-sm text-gray-700 mb-1">Email</label>
              <input className="w-full border rounded px-3 py-2" value={form.email || ''} onChange={e => setForm({ ...form, email: e.target.value })} />
            </div>
            <div>
              <label className="block text-sm text-gray-700 mb-1">Phone</label>
              <input className="w-full border rounded px-3 py-2" value={form.phoneNumber || ''} onChange={e => setForm({ ...form, phoneNumber: e.target.value })} />
            </div>
            <div>
              <label className="block text-sm text-gray-700 mb-1">Address</label>
              <textarea className="w-full border rounded px-3 py-2" value={form.address || ''} onChange={e => setForm({ ...form, address: e.target.value })} />
            </div>
            <div>
              <label className="block text-sm text-gray-700 mb-1">Relationship</label>
              <input className="w-full border rounded px-3 py-2" value={form.relationshipType || ''} onChange={e => setForm({ ...form, relationshipType: e.target.value })} />
            </div>
            <div>
              <label className="block text-sm text-gray-700 mb-1">Student Number</label>
              <div className="flex gap-2">
                <input className="flex-1 border rounded px-3 py-2" value={studentNumberInput} onChange={e => setStudentNumberInput(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addStudentNumber(); } }} />
                <button type="button" className="px-3 py-2 rounded bg-blue-600 text-white" onClick={addStudentNumber}>Add</button>
              </div>
              <div className="mt-2 flex flex-wrap gap-2">
                {(form.studentNumbers || []).map(sn => (
                  <span key={sn} className="inline-flex items-center gap-2 bg-blue-50 text-blue-700 text-xs px-2 py-1 rounded">
                    {sn}
                    <button type="button" className="text-red-600" onClick={() => removeStudentNumber(sn)}>×</button>
                  </span>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="block text-sm text-gray-700 mb-1">Username (optional)</label>
                <input className="w-full border rounded px-3 py-2" value={form.username || ''} onChange={e => setForm({ ...form, username: e.target.value })} />
              </div>
              <div>
                <label className="block text-sm text-gray-700 mb-1">Password (optional)</label>
                <input type="password" className="w-full border rounded px-3 py-2" value={form.password || ''} onChange={e => setForm({ ...form, password: e.target.value })} />
              </div>
            </div>
            <div className="flex gap-3">
              <button type="button" className="px-4 py-2 rounded border" onClick={() => setForm({ firstName: '', lastName: '', email: '', phoneNumber: '', address: '', relationshipType: 'Parent', studentNumbers: [], username: '', password: '' })}>Clear</button>
              <button type="button" className="px-4 py-2 rounded bg-blue-600 text-white disabled:opacity-60" onClick={handleCreate} disabled={submitting}>
                {submitting ? 'Creating...' : 'Create Parent'}
              </button>
            </div>
          </div>
        </div>
        <div className="bg-white border border-gray-200 rounded-lg p-4">
          <h4 className="text-base font-semibold text-gray-900 mb-3">Parents</h4>
          <div className="space-y-2 max-h-96 overflow-auto">
            {parents.map(p => (
              <div key={p.id} className="p-2 border rounded flex items-center justify-between">
                <div>
                  <div className="font-medium text-sm">{p.firstName} {p.lastName}</div>
                  <div className="text-xs text-gray-600">{p.email || 'no-email'} · {p.phoneNumber || 'no-phone'}</div>
                  <div className="text-xs text-gray-600">Students: {(p.students || []).map(s => s.studentNumber).join(', ')}</div>
                </div>
                <span className={`text-xs px-2 py-1 rounded ${p.isActive !== false ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>{p.isActive !== false ? 'Active' : 'Inactive'}</span>
              </div>
            ))}
            {parents.length === 0 && (
              <div className="text-sm text-gray-500">No parents found</div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ParentManagement;



