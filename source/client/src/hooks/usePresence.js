import { useRef, useCallback } from "react";
import { idOf, toUser } from "../services/chat.js";
export default function usePresence(setData) {
    const onlineRef = useRef(null);
    const upsertPerson = useCallback(
        (user) =>
            setData((d) => ({
                ...d,
                people: [
                    ...d.people.filter((p) => p.id !== idOf(user)),
                    toUser(
                        onlineRef.current
                            ? {
                                  ...user,
                                  isOnline: onlineRef.current.has(idOf(user)),
                              }
                            : user,
                    ),
                ],
            })),
        [],
    );
    const bindPresence = useCallback(
        (s) => {
            const updatePresence = ({ userId, isOnline, lastSeen }) => {
                if (onlineRef.current) {
                    if (isOnline) onlineRef.current.add(userId);
                    else onlineRef.current.delete(userId);
                }
                setData((d) => ({
                    ...d,
                    people: d.people.map((p) =>
                        p.id === userId
                            ? {
                                  ...p,
                                  online: isOnline,
                                  isOnline,
                                  lastSeen: lastSeen || p.lastSeen,
                              }
                            : p,
                    ),
                }));
            };
            s.on("user:online", (data) =>
                updatePresence({
                    ...data,
                    isOnline: true,
                }),
            );
            s.on("user:offline", (data) =>
                updatePresence({
                    ...data,
                    isOnline: false,
                }),
            );
            s.on("presence:list", ({ onlineUserIds }) => {
                onlineRef.current = new Set(onlineUserIds);
                setData((d) => ({
                    ...d,
                    people: d.people.map((p) => ({
                        ...p,
                        online: onlineUserIds.includes(p.id),
                        isOnline: onlineUserIds.includes(p.id),
                    })),
                }));
            });
        },
        [setData],
    );
    return {
        onlineRef,
        upsertPerson,
        bindPresence,
    };
}
