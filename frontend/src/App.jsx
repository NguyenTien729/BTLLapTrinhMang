import MessageInput from "./components/chat/MessageInput.jsx";
import MessageList from "./components/chat/MessageList.jsx";
import ChatHeader from "./components/chat/ChatHeader.jsx";
import AppModals from "./components/common/AppModals.jsx";
import DetailsPanel from "./components/chat/DetailsPanel.jsx";
import NavigationRail from "./components/sidebar/NavigationRail.jsx";
import ChatWindow from "./components/chat/ChatWindow.jsx";
import Sidebar from "./components/sidebar/Sidebar.jsx";
import React, { useEffect, useRef, useState } from "react";
import { X, CheckCircle2 } from "lucide-react";
import { normalize } from "./utils/data.js";
import { load } from "./utils/storage.js";
import { request, uploadFile, fetchFile } from "./services/api.js";
import { idOf, toMessage, mergeMessages } from "./services/chat.js";
import useSession from "./hooks/useSession.js";
import useChat from "./hooks/useChat.js";
import Login from "./pages/Login.jsx";
import Register from "./pages/Register.jsx";
import useFriends from './hooks/useFriends.js';
import { FriendsContext } from './components/common/FriendButton.jsx';
import { inConversationFilter } from './utils/inbox.js';
const uid = () => crypto.randomUUID();
export default function App() {
    const { session, loading: sessionLoading, login, logout, updateUser } = useSession();
    const [authRegister, setAuthRegister] = useState(() => location.pathname === "/register");
    const [selected, setSelected] = useState(null),
        [tab, setTab] = useState("all"),
        [query, setQuery] = useState(""),
        [draft, setDraft] = useState(""),
        [modal, setModal] = useState(null),
        [right, setRight] = useState(() => window.innerWidth > 1050),
        [mobileChat, setMobileChat] = useState(false),
        [nav, setNav] = useState("messages"),
        [toast, setToast] = useState(""),
        [chatSearch, setChatSearch] = useState(false),
        [messageQuery, setMessageQuery] = useState(""),
        [emoji, setEmoji] = useState(false),
        [pending, setPending] = useState(null),
        [sending, setSending] = useState(false),
        [muted, setMuted] = useState(() => load("ptitchat-muted", []));
    const [groupName, setGroupName] = useState(""),
        [chosen, setChosen] = useState([]),
        [memberQuery, setMemberQuery] = useState(""),
        [modalError, setModalError] = useState(""),
        [profile, setProfile] = useState({}),
        [groupDescription, setGroupDescription] = useState("");
    const [replying, setReplying] = useState(null),
        [editing, setEditing] = useState(null),
        [searchResults, setSearchResults] = useState(null),
        [searchCursor, setSearchCursor] = useState(null),
        [searchMode, setSearchMode] = useState("text"),
        [searchBusy, setSearchBusy] = useState(false);
    const bottom = useRef(),
        fileInput = useRef(),
        imageInput = useRef(),
        textInput = useRef(),
        typingTimeout = useRef(),
        avatarInput = useRef();
    const [toastTarget, setToastTarget] = useState(null);
    const notify = (msg, target = null) => { setToast(msg); setToastTarget(target); };
    const {
        data,
        setData,
        connected,
        typing,
        loading,
        socket,
        sendMessage,
        retry,
        loadHistory,
        upsertPerson,
        upsertConversation,
        receive,
        refresh,
    } = useChat(session, selected, notify, muted);
    const friendships = useFriends(session, socket, connected, notify, refresh);
    const me = session?.user,
        server = true;
    const selectedRevision = (data.conversations.find((c) => c.id === selected)?.messages || [])
        .map((m) => m.id + ":" + m.text + ":" + m.isRecall)
        .join("|");
    useEffect(() => {
        if (!toast) return;
        const t = setTimeout(() => setToast(""), 5000);
        return () => clearTimeout(t);
    }, [toast]);
    useEffect(() => {
        if (!session) {
            setNav('messages'); setTab('all'); setQuery('');
            setAuthRegister(location.pathname === "/register");
            setModal(null);
            setSelected(null);
            setDraft("");
            setReplying(null);
            setEditing(null);
            setToast("");
        }
    }, [session?.token]);
    useEffect(() => {
        bottom.current?.scrollIntoView({
            behavior: "smooth",
        });
    }, [selected, data.conversations.find((c) => c.id === selected)?.messages.length, pending]);
    useEffect(() => {
        setDraft("");
        setPending(null);
        setMessageQuery("");
        setChatSearch(false);
        setEmoji(false);
        setReplying(null);
        setEditing(null);
        setSearchResults(null);
    }, [selected]);
    useEffect(() => () => clearTimeout(typingTimeout.current), []);
    useEffect(() => {
        if (!session) return;
        const q = modal === "new" || modal === "group" ? memberQuery : nav === "contacts" ? query : "";
        if (!q.trim()) return;
        const controller = new AbortController();
        const timer = setTimeout(
            () =>
                request("/users/search?q=" + encodeURIComponent(q.trim()), {
                    signal: controller.signal,
                })
                    .then(({ users }) => users.forEach(upsertPerson))
                    .catch((e) => {
                        if (e.name !== "AbortError") notify(e.message);
                    }),
            250,
        );
        return () => {
            clearTimeout(timer);
            controller.abort();
        };
    }, [memberQuery, query, nav, modal, session?.token]);
    useEffect(() => {
        setSearchResults(null);
        setSearchCursor(null);
        if (!session || !selected || !messageQuery.trim()) return;
        const controller = new AbortController();
        const timer = setTimeout(
            () =>
                request(
                    "/messages/search?conversationId=" +
                        selected +
                        "&q=" +
                        encodeURIComponent(messageQuery.trim()) +
                        "&limit=30&mode=" +
                        searchMode,
                    {
                        signal: controller.signal,
                    },
                )
                    .then(({ data: result }) => {
                        setSearchResults(result.messages.map(toMessage));
                        setSearchCursor(result.nextCursor);
                    })
                    .catch((e) => {
                        if (e.name !== "AbortError") notify(e.message);
                    }),
            250,
        );
        return () => {
            clearTimeout(timer);
            controller.abort();
        };
    }, [messageQuery, searchMode, selected, selectedRevision, session?.token]);
    const searchKey = selected + ":" + messageQuery + ":" + searchMode + ":" + selectedRevision + ":" + session?.token;
    const searchKeyRef = useRef(searchKey);
    searchKeyRef.current = searchKey;
    async function moreSearch() {
        if (searchBusy || !searchCursor) return;
        const key = searchKey;
        setSearchBusy(true);
        try {
            const { data: result } = await request(
                "/messages/search?conversationId=" +
                    selected +
                    "&q=" +
                    encodeURIComponent(messageQuery.trim()) +
                    "&limit=30&mode=" +
                    searchMode +
                    "&before=" +
                    encodeURIComponent(searchCursor),
            );
            if (searchKeyRef.current !== key) return;
            setSearchResults((old) => mergeMessages(old || [], result.messages.map(toMessage)));
            setSearchCursor(result.nextCursor);
        } catch (e) {
            if (searchKeyRef.current === key) notify(e.message);
        } finally {
            setSearchBusy(false);
        }
    }
    const person = (id) =>
        data.people.find((p) => p.id === id) || {
            id,
            name: "Người dùng",
            username: "",
            color: "#987b8a",
        };
    const conversations = data.conversations.filter((c) => c.members.includes(me?.id));
    const active = conversations.find((c) => c.id === selected);
    const previousInbox = useRef(null);
    useEffect(() => {
        const previous = previousInbox.current;
        if (previous?.id === active?.id && previous?.isStranger && !active?.isStranger) setTab('all');
        previousInbox.current = active ? {id: active.id, isStranger: active.isStranger} : null;
    }, [active?.id, active?.isStranger]);
    const other = (c) => person(c.members.find((id) => id !== me?.id));
    const title = (c) => (c?.type === "group" ? c.name : other(c).name);
    const visible = conversations.filter(
        (c) =>
            inConversationFilter(c, tab) &&
            normalize(title(c)).includes(normalize(query)),
    );
    const activeMembers = active?.members.map(person) || [];
    const messages = messageQuery.trim() ? searchResults || [] : active?.messages || [];
    const files = (active?.messages || []).filter((m) => m.file && !m.file.type?.startsWith("image/"));
    const photos = (active?.messages || []).filter((m) => m.file?.type?.startsWith("image/"));
    const onlinePeople = data.people.filter((p) => p.id !== me?.id && p.online),
        onlineLabel = "Đang hoạt động";
    function openConversation(c) {
        setTab(c.isStranger ? 'strangers' : 'all');
        setSelected(c.id);
        setMobileChat(true);
        setNav("messages");
    }
    function openModal(type) {
        setModalError("");
        setMemberQuery("");
        setChosen([]);
        setGroupName("");
        setModal(type);
        if (type === "profile")
            setProfile({
                ...me,
            });
        if (type === "editgroup") {
            setGroupName(active?.name || "");
            setGroupDescription(active?.description || "");
        }
    }
    async function createConversation(type, members, name) {
        setModalError("");
        try {
            const { data: c } = await request(type === "group" ? "/conversations/group" : "/conversations", {
                method: "POST",
                body:
                    type === "group"
                        ? {
                              members,
                              name,
                          }
                        : {
                              recipientId: members[0],
                          },
            });
            upsertConversation(c);
            setTab(c.isStranger ? 'strangers' : 'all');
            setSelected(idOf(c));
            setMobileChat(true);
            setModal(null);
            setNav("messages");
        } catch (e) {
            setModalError(e.message);
            notify(e.message);
        }
    }
    async function send(e) {
        e?.preventDefault();
        if (!active || sending || (!draft.trim() && !pending)) return;
        setSending(true);
        try {
            if (editing) {
                const { data: m } = await request("/messages/" + editing.id, {
                    method: "PATCH",
                    body: {
                        text: draft.trim(),
                    },
                });
                receive(m);
                setEditing(null);
            } else {
                const attachments = pending ? [await uploadFile(pending)] : [];
                sendMessage({
                    conversationId: active.id,
                    text: draft.trim(),
                    attachments,
                    replyTo: replying?.id || null,
                });
            }
            setDraft("");
            setPending(null);
            setReplying(null);
            setEmoji(false);
            socket.current?.emit("typing:stop", {
                conversationId: active.id,
            });
            textInput.current?.focus();
        } catch (e) {
            notify(e.message);
        } finally {
            setSending(false);
        }
    }
    function changeDraft(value) {
        setDraft(value);
        if (active && connected) {
            socket.current?.emit("typing:start", {
                conversationId: active.id,
            });
            clearTimeout(typingTimeout.current);
            typingTimeout.current = setTimeout(
                () =>
                    socket.current?.emit("typing:stop", {
                        conversationId: active.id,
                    }),
                1800,
            );
        }
    }
    function attach(e) {
        const f = e.target.files?.[0];
        if (f) {
            if (f.size > 25 * 1024 * 1024) notify("Tệp tối đa 25 MB.");
            else setPending(f);
        }
        e.target.value = "";
    }
    async function download(file) {
        try {
            const blob = await fetchFile(file.data),
                url = URL.createObjectURL(blob),
                a = document.createElement("a");
            a.href = url;
            a.download = file.name;
            a.click();
            setTimeout(() => URL.revokeObjectURL(url), 1000);
        } catch (e) {
            notify(e.message);
        }
    }
    async function saveProfile(e) {
        e.preventDefault();
        setModalError("");
        try {
            let avatar = profile.avatar || "";
            if (avatar.startsWith("data:")) {
                const blob = await (await fetch(avatar)).blob();
                const file = new File([blob], "avatar." + (blob.type.split("/")[1] || "png"), {
                    type: blob.type,
                });
                avatar = (await uploadFile(file)).url;
            }
            const { user } = await request("/users/me", {
                method: "PUT",
                body: {
                    displayName: profile.name.trim(),
                    avatar,
                    bio: profile.bio || "",
                    studentId: profile.studentId || "",
                },
            });
            updateUser(user);
            upsertPerson(user);
            setModal(null);
            notify("Hồ sơ đã được cập nhật.");
        } catch (e) {
            setModalError(e.message);
        }
    }
    async function updateGroup(e) {
        e.preventDefault();
        try {
            const { data: c } = await request("/conversations/" + active.id, {
                method: "PATCH",
                body: {
                    name: groupName.trim(),
                    description: groupDescription,
                },
            });
            upsertConversation(c);
            setModal(null);
        } catch (e) {
            setModalError(e.message);
        }
    }
    async function revokeMessage(message) {
        try {
            const { data: m } = await request("/messages/" + message.id, {
                method: "DELETE",
            });
            receive(m);
            setSearchResults((old) => old?.map((item) => (item.id === m._id ? toMessage(m) : item)));
        } catch (e) {
            notify(e.message);
        }
    }
    function startEdit(message) {
        setEditing(message);
        setReplying(null);
        setPending(null);
        setDraft(message.text);
        textInput.current?.focus();
    }
    function cancelCompose() {
        setEditing(null);
        setReplying(null);
        setDraft("");
    }
    function toggleMute() {
        const next = muted.includes(selected) ? muted.filter((id) => id !== selected) : [...muted, selected];
        setMuted(next);
        localStorage.setItem("ptitchat-muted", JSON.stringify(next));
        notify(next.includes(selected) ? "Đã tắt thông báo cuộc trò chuyện" : "Đã bật thông báo cuộc trò chuyện");
    }
    function switchAuth(register) {
        setAuthRegister(register);
        history.replaceState(null, "", register ? "/register" : "/login");
    }
    if (sessionLoading)
        return (
            <div className="loading-screen" role="status">
                Đang kiểm tra phiên đăng nhập...
            </div>
        );
    if (!session) {
        const Page = authRegister ? Register : Login;
        return <Page onLogin={login} onSwitch={switchAuth} />;
    }
    return (
        <FriendsContext.Provider value={friendships}><div className={`app-shell ${mobileChat ? "mobile-chat-open" : ""} ${right ? "has-details" : ""}`}>
            <NavigationRail
                me={me}
                nav={nav}
                openModal={openModal}
                setMobileChat={setMobileChat}
                setNav={setNav}
                setQuery={setQuery}
                setTab={setTab}
            />
            <Sidebar
                onPerson={p => setModal({type: 'person', person: p})}
                connected={connected}
                conversations={conversations}
                createConversation={createConversation}
                data={data}
                me={me}
                nav={nav}
                onlinePeople={onlinePeople}
                openConversation={openConversation}
                openModal={openModal}
                other={other}
                query={query}
                selected={selected}
                server={server}
                setQuery={setQuery}
                setTab={setTab}
                tab={tab}
                title={title}
                visible={visible}
            />
            <ChatWindow
                active={active}
                attach={attach}
                chatSearch={chatSearch}
                fileInput={fileInput}
                imageInput={imageInput}
                messageQuery={messageQuery}
                messages={messages}
                openModal={openModal}
                searchMode={searchMode}
                setChatSearch={setChatSearch}
                setMessageQuery={setMessageQuery}
                setSearchMode={setSearchMode}
                header={
                    <ChatHeader
                        active={active}
                        activeMembers={activeMembers}
                        chatSearch={chatSearch}
                        onlineLabel={onlineLabel}
                        other={other}
                        right={right}
                        setChatSearch={setChatSearch}
                        setMessageQuery={setMessageQuery}
                        setMobileChat={setMobileChat}
                        setRight={setRight}
                        title={title}
                    />
                }
                messageList={
                    <MessageList
                        active={active}
                        bottom={bottom}
                        download={download}
                        loadHistory={loadHistory}
                        loading={loading}
                        me={me}
                        messageQuery={messageQuery}
                        messages={messages}
                        moreSearch={moreSearch}
                        notify={notify}
                        person={person}
                        retry={retry}
                        revokeMessage={revokeMessage}
                        searchBusy={searchBusy}
                        searchCursor={searchCursor}
                        selected={selected}
                        setEditing={setEditing}
                        setModal={setModal}
                        setReplying={setReplying}
                        startEdit={startEdit}
                        textInput={textInput}
                        typing={typing}
                    />
                }
                messageInput={
                    <MessageInput
                        active={active}
                        cancelCompose={cancelCompose}
                        changeDraft={changeDraft}
                        connected={connected}
                        draft={draft}
                        editing={editing}
                        emoji={emoji}
                        fileInput={fileInput}
                        imageInput={imageInput}
                        other={other}
                        pending={pending}
                        replying={replying}
                        send={send}
                        sending={sending}
                        server={server}
                        setDraft={setDraft}
                        setEmoji={setEmoji}
                        setPending={setPending}
                        textInput={textInput}
                    />
                }
            />
            {active && right && (
                <DetailsPanel
                    active={active}
                    activeMembers={activeMembers}
                    download={download}
                    files={files}
                    me={me}
                    muted={muted}
                    openModal={openModal}
                    other={other}
                    photos={photos}
                    selected={selected}
                    setChatSearch={setChatSearch}
                    setMessageQuery={setMessageQuery}
                    setModal={setModal}
                    setRight={setRight}
                    title={title}
                    toggleMute={toggleMute}
                />
            )}
            {modal && (
                <AppModals
                    active={active}
                    upsertConversation={upsertConversation}
                    onLeaveGroup={id => {
                        setData(d => ({...d, conversations:d.conversations.filter(c => c.id !== id)}));
                        setSelected(current => current === id ? null : current);
                        setModal(null); setMobileChat(false);
                    }}
                    activeMembers={activeMembers}
                    avatarInput={avatarInput}
                    chosen={chosen}
                    connected={connected}
                    createConversation={createConversation}
                    data={data}
                    download={download}
                    files={files}
                    groupDescription={groupDescription}
                    groupName={groupName}
                    logout={logout}
                    me={me}
                    memberQuery={memberQuery}
                    messages={messages}
                    modal={modal}
                    modalError={modalError}
                    onlineLabel={onlineLabel}
                    openModal={openModal}
                    photos={photos}
                    profile={profile}
                    saveProfile={saveProfile}
                    server={server}
                    setChosen={setChosen}
                    setGroupDescription={setGroupDescription}
                    setGroupName={setGroupName}
                    setMemberQuery={setMemberQuery}
                    setModal={setModal}
                    setModalError={setModalError}
                    setProfile={setProfile}
                    updateGroup={updateGroup}
                />
            )}
            {toast && (
                <div className="toast" role="status">
                    <CheckCircle2 size={18} />
                    {toast}
                    {toastTarget && <button onClick={() => {
                        const conversation = conversations.find(c => c.id === toastTarget.conversationId);
                        setNav('messages'); setQuery(''); setSelected(toastTarget.conversationId);
                        setTab((conversation?.isStranger ?? toastTarget.isStranger) ? 'strangers' : 'all');
                        setMobileChat(true); setToast('');
                        if (!conversation) refresh().catch(e => notify(e.message));
                    }}>Mở cuộc trò chuyện</button>}
                    <button aria-label="Đóng thông báo" onClick={() => setToast("")}>
                        <X size={15} />
                    </button>
                </div>
            )}
        </div></FriendsContext.Provider>
    );
}
