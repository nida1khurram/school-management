"use client";

import { useAuth } from "@/hooks/useAuth";
import Navbar from "@/components/ui/navbar";
import { createClient } from "@/lib/supabase/client";
import { useEffect, useState, useCallback } from "react";
import {
  Send, Loader2, Mail, MailOpen,
  Trash2, X, ChevronLeft, School,
} from "lucide-react";

interface Message {
  id: string;
  subject: string | null;
  message: string;
  is_read: boolean;
  created_at: string;
  sender: { name: string; role: string } | null;
}

interface Contact {
  id: string;
  name: string;
  role: string;
}

export default function ParentMessages() {
  const supabase = createClient();
  const { profile } = useAuth();
  const [activeTab, setActiveTab] = useState<"inbox" | "compose">("inbox");
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  // Compose state
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [composeForm, setComposeForm] = useState({ receiver_id: "", subject: "", message: "" });
  const [sending, setSending] = useState(false);

  // Detail view
  const [selectedMessage, setSelectedMessage] = useState<Message | null>(null);

  const fetchMessages = useCallback(async () => {
    if (!profile?.id) return;
    setLoading(true);
    const { data } = await supabase
      .from("messages")
      .select("id, subject, message, is_read, created_at, sender:profiles!sender_id(name, role)")
      .eq("receiver_id", profile.id)
      .order("created_at", { ascending: false });
    if (data) setMessages(data as unknown as Message[]);
    setLoading(false);
  }, [profile?.id]);

  useEffect(() => { fetchMessages(); }, [fetchMessages]);

  // Fetch contacts (admins and teachers)
  useEffect(() => {
    if (!profile?.id) return;
    supabase
      .from("profiles")
      .select("id, name, role")
      .in("role", ["admin", "teacher"])
      .neq("id", profile.id)
      .eq("is_active", true)
      .order("name")
      .then(({ data }) => {
        if (data) setContacts(data);
      });
  }, [profile?.id]);

  const markAsRead = async (msgId: string) => {
    await supabase.from("messages").update({ is_read: true }).eq("id", msgId);
    setMessages((prev) =>
      prev.map((m) => (m.id === msgId ? { ...m, is_read: true } : m))
    );
  };

  const openMessage = (msg: Message) => {
    setSelectedMessage(msg);
    if (!msg.is_read) markAsRead(msg.id);
  };

  const sendMessage = async () => {
    if (!composeForm.receiver_id || !composeForm.message.trim()) {
      setError("Recipient and message are required");
      return;
    }
    if (!profile?.id) return;
    setSending(true);
    setError("");

    const { error: sendErr } = await supabase.from("messages").insert({
      sender_id: profile.id,
      receiver_id: composeForm.receiver_id,
      subject: composeForm.subject || null,
      message: composeForm.message.trim(),
    });

    if (sendErr) {
      setError("Failed to send message");
    } else {
      setSuccess("Message sent successfully!");
      setComposeForm({ receiver_id: "", subject: "", message: "" });
      setTimeout(() => setSuccess(""), 3000);
    }
    setSending(false);
  };

  const deleteMessage = async (msgId: string) => {
    if (!confirm("Delete this message?")) return;
    await supabase.from("messages").delete().eq("id", msgId);
    setMessages((prev) => prev.filter((m) => m.id !== msgId));
    if (selectedMessage?.id === msgId) setSelectedMessage(null);
  };

  const unreadCount = messages.filter((m) => !m.is_read).length;

  return (
    <div className="min-h-screen bg-surface-muted">
      <Navbar />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-text">Messages</h1>
          <p className="text-sm text-text-muted">
            {unreadCount > 0 ? `${unreadCount} unread message${unreadCount > 1 ? "s" : ""}` : "No unread messages"}
          </p>
        </div>

        {success && <div className="mb-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700">{success}</div>}
        {error && <div className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</div>}

        {/* Tabs */}
        <div className="mb-6 flex gap-1 rounded-lg border border-border bg-surface p-1">
          {[
            { key: "inbox" as const, label: `Inbox${unreadCount > 0 ? ` (${unreadCount})` : ""}`, icon: Mail },
            { key: "compose" as const, label: "Compose", icon: Send },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.key}
                onClick={() => { setError(""); setActiveTab(tab.key); setSelectedMessage(null); }}
                className={`flex items-center justify-center gap-2 flex-1 rounded-md px-4 py-2 text-sm font-medium transition-colors ${
                  activeTab === tab.key ? "bg-primary text-white shadow-sm" : "text-text-muted hover:text-text"
                }`}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Inbox */}
        {activeTab === "inbox" && (
          <div className="grid gap-4 lg:grid-cols-3">
            {/* Message List */}
            <div className={`${selectedMessage ? "hidden lg:block" : ""} lg:col-span-1`}>
              <div className="card overflow-hidden">
                {loading ? (
                  <div className="flex justify-center py-16"><Loader2 className="h-8 w-8 animate-spin text-primary" /></div>
                ) : messages.length === 0 ? (
                  <div className="py-16 text-center">
                    <Mail className="mx-auto mb-3 h-10 w-10 text-text-muted" />
                    <p className="text-text-muted">No messages yet</p>
                  </div>
                ) : (
                  <div className="divide-y divide-border">
                    {messages.map((msg) => (
                      <button
                        key={msg.id}
                        onClick={() => openMessage(msg)}
                        className={`flex w-full items-start gap-3 px-4 py-3 text-left transition-colors hover:bg-surface-muted ${
                          !msg.is_read ? "bg-primary/5" : ""
                        } ${selectedMessage?.id === msg.id ? "bg-primary/10" : ""}`}
                      >
                        <div className="mt-1">
                          {msg.is_read ? (
                            <MailOpen className="h-4 w-4 text-text-muted" />
                          ) : (
                            <Mail className="h-4 w-4 text-primary" />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className={`truncate text-sm ${!msg.is_read ? "font-semibold text-text" : "text-text"}`}>
                            {msg.sender?.name || "Unknown"}
                          </p>
                          <p className="truncate text-xs text-text-muted">
                            {msg.subject || "(No subject)"}
                          </p>
                          <p className="mt-1 text-xs text-text-muted">
                            {new Date(msg.created_at).toLocaleDateString()}
                          </p>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Message Detail */}
            <div className={`${!selectedMessage ? "hidden lg:block" : ""} lg:col-span-2`}>
              {selectedMessage ? (
                <div className="card">
                  <div className="flex items-center justify-between border-b border-border px-4 py-3">
                    <button
                      onClick={() => setSelectedMessage(null)}
                      className="flex items-center gap-1 text-sm text-text-muted hover:text-text lg:hidden"
                    >
                      <ChevronLeft className="h-4 w-4" /> Back
                    </button>
                    <button
                      onClick={() => deleteMessage(selectedMessage.id)}
                      className="rounded-lg p-1.5 text-text-muted hover:bg-surface-muted hover:text-danger"
                      title="Delete"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                  <div className="p-4">
                    <div className="mb-4 flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-primary/10">
                        <School className="h-5 w-5 text-primary" />
                      </div>
                      <div>
                        <p className="font-semibold text-text">{selectedMessage.sender?.name || "Unknown"}</p>
                        <p className="text-xs text-text-muted capitalize">
                          {selectedMessage.sender?.role || ""} • {new Date(selectedMessage.created_at).toLocaleString()}
                        </p>
                      </div>
                    </div>
                    {selectedMessage.subject && (
                      <h3 className="mb-3 text-lg font-semibold text-text">{selectedMessage.subject}</h3>
                    )}
                    <p className="whitespace-pre-wrap text-sm leading-relaxed text-text">
                      {selectedMessage.message}
                    </p>
                  </div>
                </div>
              ) : (
                <div className="card flex items-center justify-center py-20">
                  <div className="text-center">
                    <Mail className="mx-auto mb-3 h-12 w-12 text-text-muted" />
                    <p className="text-text-muted">Select a message to read</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Compose */}
        {activeTab === "compose" && (
          <div className="mx-auto max-w-2xl">
            <div className="card p-6">
              <h2 className="mb-6 text-lg font-semibold text-text">Send Message</h2>
              <div className="space-y-4">
                <div>
                  <label className="label">To</label>
                  <select
                    value={composeForm.receiver_id}
                    onChange={(e) => setComposeForm({ ...composeForm, receiver_id: e.target.value })}
                    className="input-field"
                  >
                    <option value="">Select recipient</option>
                    {contacts.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} ({c.role})
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="label">Subject (optional)</label>
                  <input
                    type="text"
                    value={composeForm.subject}
                    onChange={(e) => setComposeForm({ ...composeForm, subject: e.target.value })}
                    className="input-field"
                    placeholder="Message subject..."
                  />
                </div>
                <div>
                  <label className="label">Message</label>
                  <textarea
                    value={composeForm.message}
                    onChange={(e) => setComposeForm({ ...composeForm, message: e.target.value })}
                    className="input-field min-h-[150px] resize-y"
                    placeholder="Write your message here..."
                    rows={6}
                  />
                </div>
              </div>
              <div className="mt-6 flex justify-end">
                <button
                  onClick={sendMessage}
                  disabled={sending || !composeForm.receiver_id || !composeForm.message.trim()}
                  className="btn-primary"
                >
                  {sending ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4" />
                  )}
                  Send Message
                </button>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
