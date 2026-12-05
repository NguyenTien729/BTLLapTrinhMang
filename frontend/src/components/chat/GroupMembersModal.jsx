import React, { useContext, useEffect, useState } from 'react';
import { Plus, Search, UserMinus, Check } from 'lucide-react';
import Modal from '../common/Modal.jsx';
import Avatar from '../common/Avatar.jsx';
import { request } from '../../services/api.js';
import { toUser } from '../../services/chat.js';
import { normalize } from '../../utils/data.js';
import { FriendsContext } from '../common/FriendButton.jsx';

export default function GroupMembersModal({ active, me, people, initialView, onUpdated, onClose, onPerson }) {
  const [view, setView] = useState(initialView), [query, setQuery] = useState(''), [chosen, setChosen] = useState([]);
  const [busy, setBusy] = useState(false), [error, setError] = useState('');
  const [removeTarget, setRemoveTarget] = useState(null);
  const friends = useContext(FriendsContext);
  const admin = active?.admin === me.id;
  useEffect(() => { setView(initialView); setChosen([]); setQuery(''); setError(''); setRemoveTarget(null); }, [initialView, active?.id]);
  if (!active || active.type !== 'group') return <Modal title="Thành viên nhóm" onClose={onClose}><p>Nhóm không còn khả dụng.</p></Modal>;
  const person = userId => people.find(p => p.id === userId) || { id: userId, name: 'Người dùng' };
  const eligible = (friends?.friends || []).map(row => friends.otherMember(row)).filter(Boolean).map(toUser)
    .filter(p => !active.members.includes(p.id));
  const candidates = eligible.filter(p => normalize(p.name + ' ' + p.username + ' ' + (p.email || '')).includes(normalize(query)));
  const selectedIds = chosen.filter(userId => eligible.some(p => p.id === userId));
  async function update(body) {
    if (busy || !admin) return;
    setBusy(true); setError('');
    try {
      const { data } = await request('/conversations/' + active.id, { method: 'PATCH', body });
      onUpdated(data); setChosen([]); setRemoveTarget(null);
      if (body.addMembers) { setView('members'); setQuery(''); }
    } catch (e) { setError(e.message); }
    finally { setBusy(false); }
  }
  if (removeTarget) return <Modal title="Xác nhận xóa thành viên" onClose={() => { if (!busy) { setRemoveTarget(null); setError(''); } }}>
    <p>Bạn có chắc muốn xóa <b>{removeTarget.name}</b> khỏi nhóm <b>{active.name}</b>?</p>
    {error && <p className="form-error" role="alert">{error}</p>}
    <div className="modal-footer"><button type="button" disabled={busy} onClick={() => { setRemoveTarget(null); setError(''); }}>Hủy</button><button type="button" className="primary danger-button" disabled={busy} onClick={() => update({removeMembers: [removeTarget.id]})}>{busy ? 'Đang xóa…' : 'Xác nhận xóa'}</button></div>
  </Modal>;
  return <Modal title={view === 'addmembers' ? 'Thêm thành viên' : 'Thành viên nhóm'} onClose={onClose}>
    {view === 'members' ? <>
      <div className="group-member-toolbar"><span>{active.members.length} thành viên</span>{admin && <button type="button" className="primary" onClick={() => { setView('addmembers'); setError(''); }}><Plus size={16}/>Thêm thành viên</button>}</div>
      <div className="member-select-list">{active.members.map(userId => { const p = person(userId); return <div className="group-member-row" key={userId}>
        <button type="button" className="member-choice" onClick={() => onPerson(p)}><Avatar person={p} online/><span><b>{p.name}{userId === me.id ? ' (Bạn)' : ''}</b><small>{userId === active.admin ? 'Quản trị viên' : p.online ? 'Đang hoạt động' : 'Offline'}</small></span></button>
        {admin && userId !== me.id && <button type="button" className="remove-group-member" disabled={busy} aria-label={'Xóa '+p.name+' khỏi nhóm'} onClick={() => { setRemoveTarget(p); setError(''); }}><UserMinus size={16}/>Xóa khỏi nhóm</button>}
      </div>; })}</div>
      {!admin && <p className="modal-description">Chỉ quản trị viên có thể thêm hoặc xóa thành viên.</p>}
    </> : <>
      <p className="modal-description">{admin ? 'Chỉ có thể thêm người đã kết bạn. Thành viên hiện có không xuất hiện trong danh sách này.' : 'Chỉ quản trị viên có thể thêm thành viên.'}</p>
      {admin && <form onSubmit={e => { e.preventDefault(); if (selectedIds.length) update({ addMembers: selectedIds }); }}>
        <div className="input-wrap"><Search size={17}/><input aria-label="Tìm người để thêm vào nhóm" placeholder="Tìm theo tên hoặc email..." value={query} onChange={e => setQuery(e.target.value)}/></div>
        <div className="member-select-list">{candidates.map(p => <button type="button" className={'member-choice '+(chosen.includes(p.id) ? 'checked' : '')} key={p.id} disabled={busy} onClick={() => setChosen(old => old.includes(p.id) ? old.filter(userId => userId !== p.id) : [...old, p.id])}><Avatar person={p} online/><span><b>{p.name}</b><small>{p.email || '@'+p.username}</small></span><i>{chosen.includes(p.id) && <Check size={13}/>}</i></button>)}{!candidates.length && <p>Không có bạn bè phù hợp để thêm vào nhóm.</p>}</div>
        <div className="modal-footer"><button type="button" disabled={busy} onClick={() => { setView('members'); setQuery(''); }}>Quay lại</button><button type="submit" className="primary" disabled={busy || !selectedIds.length}>{busy ? 'Đang thêm…' : 'Thêm thành viên'} ({selectedIds.length})</button></div>
      </form>}
    </>}
    {error && <p className="form-error" role="alert">{error}</p>}
  </Modal>;
}
