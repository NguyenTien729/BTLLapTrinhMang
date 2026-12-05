import React, {useState} from 'react';
import Modal from '../common/Modal.jsx';
import {request} from '../../services/api.js';
export default function LeaveGroupModal({active, me, onLeft, onClose}) {
  const [busy,setBusy]=useState(false),[error,setError]=useState('');
  async function leave() {
    if(busy||!active)return;
    setBusy(true);setError('');
    try {await request('/conversations/'+active.id,{method:'PATCH',body:{leave:true}});onLeft(active.id);}
    catch(e){setError(e.message);setBusy(false);}
  }
  return <Modal title="Rời khỏi nhóm" onClose={()=>{if(!busy)onClose();}}>
    <p>Bạn có chắc muốn rời khỏi nhóm <b>{active?.name}</b>?</p>
    {active?.admin===me.id&&<p className="modal-description">Quyền quản trị sẽ chuyển cho thành viên còn lại đầu tiên. Nếu không còn ai, nhóm sẽ không có quản trị viên.</p>}
    {error&&<p role="alert" className="form-error">{error}</p>}
    <div className="modal-footer"><button type="button" disabled={busy} onClick={onClose}>Hủy</button><button type="button" className="primary danger-button" disabled={busy||!active} onClick={leave}>{busy?'Đang rời nhóm…':'Xác nhận rời nhóm'}</button></div>
  </Modal>;
}
