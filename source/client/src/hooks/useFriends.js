import { useCallback, useEffect, useRef, useState } from 'react';
import { request } from '../services/api.js';
import { idOf } from '../services/chat.js';

export default function useFriends(session, socket, connected, notify, refreshConversations) {
  const [friends, setFriends] = useState([]), [requests, setRequests] = useState([]), [busy, setBusy] = useState(false);
  const tokenRef = useRef(session?.token), notifyRef = useRef(notify), refreshRef = useRef(refreshConversations), sequence = useRef(0);
  tokenRef.current = session?.token; notifyRef.current = notify; refreshRef.current = refreshConversations;
  const refresh = useCallback(async () => {
    const token = session?.token, version = ++sequence.current;
    if (!token) { setFriends([]); setRequests([]); return; }
    const [accepted, pending] = await Promise.all([request('/friends', { token }), request('/friends/requests', { token })]);
    if (tokenRef.current !== token || version !== sequence.current) return;
    setFriends(accepted.data); setRequests(pending.data);
  }, [session?.token]);
  useEffect(() => {
    setFriends([]); setRequests([]); setBusy(false);
    refresh().catch(error => notifyRef.current(error.message));
  }, [session?.token]);
  useEffect(() => {
    const s = socket.current;
    if (!session || !s) return;
    const update = () => refresh().catch(error => notifyRef.current(error.message));
    s.on('friends:changed', update);
    if (connected) update();
    return () => s.off('friends:changed', update);
  }, [session?.token, connected, refresh]);
  async function action(path, method, body, syncInbox = false) {
    const token = session?.token;
    setBusy(true);
    try {
      await request(path, { method, body, token });
      if (tokenRef.current !== token) return;
      await refresh();
      if (syncInbox) await refreshRef.current();
    } catch (error) { if (tokenRef.current === token) notifyRef.current(error.message); }
    finally { if (tokenRef.current === token) setBusy(false); }
  }
  const userId = session?.user.id;
  const otherMember = row => row.members.find(member => idOf(member) !== userId);
  const relation = personId => friends.find(row => idOf(otherMember(row)) === personId) || requests.find(row => idOf(otherMember(row)) === personId);
  return { friends, requests, userId, busy, relation, otherMember,
    send: personId => action('/friends/requests', 'POST', { recipientId: personId }),
    accept: row => action('/friends/requests/' + idOf(row) + '/accept', 'POST', undefined, true),
    removeRequest: row => action('/friends/requests/' + idOf(row), 'DELETE'),
    unfriend: personId => action('/friends/' + personId, 'DELETE', undefined, true),
  };
}
