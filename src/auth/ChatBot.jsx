import {useEffect, useRef, useState} from "react";

const QUICK_CHIPS = [
    "How do I improve my ATS score?",
    "What keywords am I missing?",
    "Help fix my bullet points",
    "Improve my resume summary",
    "How long should my resume be?",
];

function TypingDots() {
    return (
        <div style={{ display: "flex", gap: 4, padding: "2px 0", alignItems: "center" }}>
            {[0, 1, 2].map(i => (
                <div
                    key={i}
                    style={{
                        width: 6, height: 6, borderRadius: "50%",
                        background: "rgba(255,255,255,0.35)",
                        animation: "dotBounce 0.9s infinite",
                        animationDelay: `${i * 0.15}s`,
                    }}
                />
            ))}
        </div>
    );
}

export default function ChatBot({ isOpen, onClose }) {
    const [messages, setMessages] = useState([
        {
            role: "bot",
            text: "Hi! I'm your resume assistant 👋\n\nAsk me anything about improving your resume — keywords, ATS tips, formatting, or role targeting.",
            time: now(),
        },
    ]);
    const [input, setInput] = useState("");
    const [loading, setLoading] = useState(false);
    const [chipsVisible, setChipsVisible] = useState(true);
    const bottomRef = useRef();
    const inputRef = useRef();

    useEffect(() => {
        bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }, [messages, loading]);

    useEffect(() => {
        if (isOpen) setTimeout(() => inputRef.current?.focus(), 300);
    }, [isOpen]);

    function now() {
        return new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    }

    const sendMessage = async (text) => {
        const trimmed = text?.trim() || input.trim();
        if (!trimmed || loading) return;
        setInput("");
        setChipsVisible(false);
        setMessages(m => [...m, { role: "user", text: trimmed, time: now() }]);
        setLoading(true);

        try {
            const res = await fetch(`http://localhost:8080/api/job-sathi/chat?chat=${encodeURIComponent(trimmed)}`, {
                method: "POST",
            });
            const data = await res.json();
            setMessages(m => [...m, {
                role: "bot",
                text: data.success ? data.message : "Sorry, I couldn't process that. Please try again.",
                time: now(),
            }]);
        } catch {
            setMessages(m => [...m, {
                role: "bot",
                text: "Connection error. Please check your network and try again.",
                time: now(),
            }]);
        } finally {
            setLoading(false);
        }
    };

    const styles = {
        overlay: {
            position: "fixed", inset: 0, zIndex: 999,
            pointerEvents: isOpen ? "all" : "none",
        },
        panel: {
            position: "fixed", bottom: 90, right: 24, zIndex: 1000,
            width: 380, height: 560,
            background: "#13161d",
            border: "1px solid rgba(255,255,255,0.09)",
            borderRadius: 20,
            display: "flex", flexDirection: "column",
            overflow: "hidden",
            boxShadow: "0 24px 80px rgba(0,0,0,0.6)",
            transform: isOpen ? "translateY(0) scale(1)" : "translateY(20px) scale(0.95)",
            opacity: isOpen ? 1 : 0,
            transition: "all 0.3s cubic-bezier(0.4,0,0.2,1)",
            pointerEvents: isOpen ? "all" : "none",
        },
        header: {
            padding: "14px 18px",
            borderBottom: "1px solid rgba(255,255,255,0.07)",
            display: "flex", alignItems: "center", gap: 10,
            background: "rgba(255,255,255,0.02)",
        },
        avatar: {
            width: 36, height: 36, borderRadius: "50%",
            background: "rgba(108,99,255,0.2)",
            border: "1.5px solid rgba(108,99,255,0.5)",
            display: "flex", alignItems: "center", justifyContent: "center",
            fontSize: 16, position: "relative", flexShrink: 0,
        },
        dot: {
            width: 9, height: 9, borderRadius: "50%",
            background: "#34d399",
            position: "absolute", bottom: 0, right: 0,
            border: "2px solid #13161d",
        },
        headerTitle: { fontSize: 13, fontWeight: 700, color: "#e8eaf0" },
        headerStatus: { fontSize: 11, color: "#34d399", marginTop: 1 },
        closeBtn: {
            marginLeft: "auto", background: "none", border: "none",
            color: "rgba(255,255,255,0.35)", cursor: "pointer",
            fontSize: 18, lineHeight: 1, padding: 4,
            borderRadius: 6, transition: "color 0.15s",
        },
        messages: {
            flex: 1, overflowY: "auto", padding: "14px 14px 8px",
            display: "flex", flexDirection: "column", gap: 10,
            scrollbarWidth: "thin", scrollbarColor: "rgba(255,255,255,0.1) transparent",
        },
        msgBot: {
            alignSelf: "flex-start", maxWidth: "84%",
            display: "flex", flexDirection: "column", gap: 3,
        },
        msgUser: {
            alignSelf: "flex-end", maxWidth: "84%",
            display: "flex", flexDirection: "column", gap: 3,
        },
        bubbleBot: {
            background: "rgba(255,255,255,0.06)",
            border: "1px solid rgba(255,255,255,0.08)",
            borderRadius: "14px 14px 14px 4px",
            padding: "9px 13px",
            fontSize: 12.5, lineHeight: 1.6, color: "#e8eaf0",
            whiteSpace: "pre-wrap",
        },
        bubbleUser: {
            background: "#6c63ff",
            borderRadius: "14px 14px 4px 14px",
            padding: "9px 13px",
            fontSize: 12.5, lineHeight: 1.6, color: "#fff",
            whiteSpace: "pre-wrap",
        },
        msgTime: { fontSize: 10, color: "rgba(255,255,255,0.28)" },
        chips: {
            display: "flex", flexWrap: "wrap", gap: 6,
            padding: "0 14px 6px",
        },
        chip: {
            fontSize: 11, padding: "5px 11px", borderRadius: 99,
            border: "1px solid rgba(108,99,255,0.35)",
            color: "rgba(160,153,255,0.9)",
            background: "rgba(108,99,255,0.08)",
            cursor: "pointer", transition: "all 0.15s",
            whiteSpace: "nowrap",
        },
        footer: {
            padding: "10px 12px", borderTop: "1px solid rgba(255,255,255,0.07)",
            display: "flex", gap: 8, alignItems: "center",
        },
        input: {
            flex: 1, background: "rgba(255,255,255,0.05)",
            border: "1px solid rgba(255,255,255,0.1)",
            borderRadius: 10, padding: "8px 12px",
            fontSize: 13, color: "#e8eaf0", outline: "none",
            fontFamily: "inherit", resize: "none",
            transition: "border 0.2s",
        },
        sendBtn: {
            width: 36, height: 36, borderRadius: 10, border: "none",
            background: "#6c63ff", color: "#fff", fontSize: 16,
            cursor: "pointer", display: "flex",
            alignItems: "center", justifyContent: "center",
            flexShrink: 0, transition: "opacity 0.2s",
        },
    };

    return (
        <>
            <style>{`
                @keyframes dotBounce {
                    0%,80%,100%{transform:scale(0.85);opacity:0.5}
                    40%{transform:scale(1.15);opacity:1}
                }
                .chat-close-btn:hover { color: rgba(255,255,255,0.7) !important; }
                .chat-chip:hover { background: rgba(108,99,255,0.22) !important; }
                .chat-send-btn:hover { opacity: 0.82 !important; }
                .chat-input-el:focus { border-color: rgba(108,99,255,0.55) !important; }
                .chat-messages-el::-webkit-scrollbar { width: 4px; }
                .chat-messages-el::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.1); border-radius: 4px; }
            `}</style>

            <div style={styles.panel}>
                {/* Header */}
                <div style={styles.header}>
                    <div style={styles.avatar}>
                        🤖
                        <div style={styles.dot} />
                    </div>
                    <div>
                        <div style={styles.headerTitle}>JobSathi AI</div>
                        <div style={styles.headerStatus}>● Online · resume expert</div>
                    </div>
                    <button
                        className="chat-close-btn"
                        style={styles.closeBtn}
                        onClick={onClose}
                    >×</button>
                </div>

                {/* Messages */}
                <div className="chat-messages-el" style={styles.messages}>
                    {messages.map((msg, i) => (
                        <div key={i} style={msg.role === "bot" ? styles.msgBot : styles.msgUser}>
                            <div style={msg.role === "bot" ? styles.bubbleBot : styles.bubbleUser}>
                                {msg.text}
                            </div>
                            <div style={{ ...styles.msgTime, textAlign: msg.role === "user" ? "right" : "left" }}>
                                {msg.time}
                            </div>
                        </div>
                    ))}
                    {loading && (
                        <div style={styles.msgBot}>
                            <div style={styles.bubbleBot}><TypingDots /></div>
                        </div>
                    )}
                    <div ref={bottomRef} />
                </div>

                {/* Quick chips */}
                {chipsVisible && (
                    <div style={styles.chips}>
                        {QUICK_CHIPS.map(c => (
                            <span
                                key={c}
                                className="chat-chip"
                                style={styles.chip}
                                onClick={() => sendMessage(c)}
                            >{c}</span>
                        ))}
                    </div>
                )}

                {/* Footer */}
                <div style={styles.footer}>
                    <input
                        ref={inputRef}
                        className="chat-input-el"
                        style={styles.input}
                        value={input}
                        placeholder="Ask about your resume..."
                        onChange={e => setInput(e.target.value)}
                        onKeyDown={e => e.key === "Enter" && sendMessage()}
                    />
                    <button
                        className="chat-send-btn"
                        style={styles.sendBtn}
                        onClick={() => sendMessage()}
                    >↑</button>
                </div>
            </div>
        </>
    );
}