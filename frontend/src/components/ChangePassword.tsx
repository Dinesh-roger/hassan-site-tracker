import { FormEvent, useState } from 'react';
import api, { errMsg } from '../api';
import Modal from './Modal';
import { useToast } from './Toast';

export default function ChangePassword({ onClose }: { onClose: () => void }) {
  const toast = useToast();
  const [f, setF] = useState({ currentPassword: '', newPassword: '', again: '' });
  const [error, setError] = useState('');

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (f.newPassword !== f.again) { setError('New passwords do not match'); return; }
    try {
      await api.post('/auth/change-password', { currentPassword: f.currentPassword, newPassword: f.newPassword });
      toast('Password changed');
      onClose();
    } catch (err) { setError(errMsg(err)); }
  };

  return (
    <Modal title="Change password" onClose={onClose}>
      <form onSubmit={submit} className="space-y-3">
        <div><label className="label" htmlFor="cp1">Current password</label>
          <input id="cp1" className="input" type="password" required autoComplete="current-password" value={f.currentPassword} onChange={(e) => setF({ ...f, currentPassword: e.target.value })} /></div>
        <div><label className="label" htmlFor="cp2">New password (min 8 characters)</label>
          <input id="cp2" className="input" type="password" required minLength={8} autoComplete="new-password" value={f.newPassword} onChange={(e) => setF({ ...f, newPassword: e.target.value })} /></div>
        <div><label className="label" htmlFor="cp3">New password again</label>
          <input id="cp3" className="input" type="password" required minLength={8} autoComplete="new-password" value={f.again} onChange={(e) => setF({ ...f, again: e.target.value })} /></div>
        {error && <p className="text-sm text-red-700">{error}</p>}
        <div className="flex justify-end gap-2 pt-1">
          <button type="button" className="btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn-primary">Save</button>
        </div>
      </form>
    </Modal>
  );
}
