import React, { createContext, useContext } from 'react';
import { idOf } from '../../services/chat.js';
export const FriendsContext = createContext(null);
export default function FriendButton({ personId, allowUnfriend = true }) {
  const friends = useContext(FriendsContext);
  if (!friends || !personId || personId === friends.userId) return null;
  const row = friends.relation(personId);
  return <div className="friend-actions">
    {!row && <button type="button" disabled={friends.busy} onClick={() => friends.send(personId)}>Kết bạn</button>}
    {row?.status === 'accepted' && <><span>Bạn bè</span>{allowUnfriend && <button type="button" disabled={friends.busy} onClick={() => friends.unfriend(personId)}>Hủy kết bạn</button>}</>}
    {row?.status === 'pending' && (idOf(row.requestedBy) === friends.userId ?
      <><span>Đã gửi lời mời</span><button type="button" disabled={friends.busy} onClick={() => friends.removeRequest(row)}>Hủy lời mời</button></> :
      <><button type="button" disabled={friends.busy} onClick={() => friends.accept(row)}>Đồng ý</button><button type="button" disabled={friends.busy} onClick={() => friends.removeRequest(row)}>Từ chối</button></>)}
  </div>;
}
