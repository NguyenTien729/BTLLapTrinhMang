import React, { useContext } from 'react';
import { FriendsContext } from '../common/FriendButton.jsx';
import FriendButton from '../common/FriendButton.jsx';
import { idOf, toUser } from '../../services/chat.js';
export default function FriendshipPanel({ onPerson }) {
  const value = useContext(FriendsContext);
  if (!value) return null;
  const incoming = value.requests.filter(row => idOf(row.requestedBy) !== value.userId);
  const outgoing = value.requests.filter(row => idOf(row.requestedBy) === value.userId);
  return <section className="friendship-panel" aria-label="Bạn bè và lời mời">
    {[[incoming, 'Lời mời nhận được'], [outgoing, 'Lời mời đã gửi'], [value.friends, 'Bạn bè']].map(([rows, label]) => <div key={label}>
      <h3>{label} <span>{rows.length}</span></h3>
      {!rows.length && <p className="friend-empty">Chưa có {label.toLowerCase()}.</p>}
      {rows.map(row => { const person = toUser(value.otherMember(row)); return <div className="friend-row" key={idOf(row)}>
        <button type="button" className="friend-person" onClick={() => onPerson(person)}><b>{person.name}</b><small>{person.email}</small></button>
        <FriendButton personId={person.id} allowUnfriend={false}/>
      </div>; })}
    </div>)}
  </section>;
}
