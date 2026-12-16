import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getAllChats, getChatMessages } from "../services/userAPI";
import DeleteChatModal from "../components/DeleteChatModal";
import { Button, Skeleton, BitMessage } from "../components/ui/index";
import PageHeader from "../components/PageHeader";

const ChatListPage = () => {
  const [chats, setChats] = useState(null);
  const [error, setError] = useState(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [chatToDelete, setChatToDelete] = useState(null);

  const navigate = useNavigate();

  // Fetch all chats on component mount
  useEffect(() => {
    const fetchChats = async () => {
      try {
        const data = await getAllChats();
        setChats(data);
      } catch (err) {
        console.error("Error fetching chats:", err);
        setError("Failed to load chats. Please try again later.");
      }
    };

    fetchChats();
  }, [navigate]);

  // Handle starting a new chat
  const handleNewChat = () => {
    navigate("/chat/new", {
      state: { isNewChat: true },
    });
  };

  // Handle navigating to an existing chat
  const handleChatClick = async (chatId) => {
    try {
      const { messages } = await getChatMessages(chatId);
      const formattedMessages = messages.map((m) => ({
        text: m.content,
        sender: m.role === "user" ? "user" : "chatBot",
        isError: m.isError,
      }));

      navigate(`/chat/${chatId}`, {
        state: { existingMessages: formattedMessages },
      });
    } catch (err) {
      console.error("Error fetching messages:", err);
      setError("Failed to load chat history.");
    }
  };

  useEffect(() => {
    document.title = "Chats - CryptoChat";
  }, []);

  const formatWhen = (value) =>
    value
      ? new Date(value).toLocaleString("en-AU", {
          day: "numeric",
          month: "short",
          hour: "2-digit",
          minute: "2-digit",
          hour12: false,
        })
      : "Unknown";

  return (
    <div className="mx-auto max-w-3xl px-4 pb-16 pt-10 sm:px-6">
      <PageHeader
        title="Your chats"
        purpose="Every conversation you've had with Bit. Pick one to carry on."
        section="bit"
        actions={<Button onClick={handleNewChat}>Start New Chat</Button>}
      />

      {error && (
        <BitMessage mood="error" title="Couldn't load chats" className="border-y border-rule">
          {error}
        </BitMessage>
      )}

      {chats ? (
        chats.length === 0 ? (
          <BitMessage
            mood="empty"
            title="No chats yet"
            className="border-y border-rule"
            action={<Button onClick={handleNewChat}>Ask Bit something</Button>}
          >
            Your conversations with Bit will appear here.
          </BitMessage>
        ) : (
          <ul className="border-t border-rule">
            {chats.map((chat) => (
              <li key={chat._id} className="group flex items-start gap-2 border-b border-rule">
                <button
                  type="button"
                  onClick={() => handleChatClick(chat._id)}
                  className="min-w-0 flex-1 py-4 text-left"
                >
                  <span className="block truncate text-cream group-hover:text-amber">
                    {chat.title || "Untitled Chat"}
                  </span>
                  <span className="mt-1 line-clamp-1 block text-sm text-muted">
                    {formatWhen(chat.updatedAt)}
                    {chat.lastMessage ? ` · ${chat.lastMessage}` : ""}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setChatToDelete(chat);
                    setShowDeleteModal(true);
                  }}
                  className="mt-3 min-h-[36px] px-2 text-sm text-muted hover:text-down focus-visible:text-down"
                  title="Delete Chat"
                  aria-label={`Delete chat ${chat.title || "Untitled Chat"}`}
                >
                  Delete
                </button>
              </li>
            ))}
          </ul>
        )
      ) : (
        <div className="space-y-2">
          {[...Array(4)].map((_, index) => (
            <Skeleton key={index} className="h-14 w-full" />
          ))}
        </div>
      )}

      {showDeleteModal && chatToDelete && (
        <DeleteChatModal
          chatId={chatToDelete._id}
          closeModal={() => {
            setShowDeleteModal(false);
            setChatToDelete(null);
          }}
          onSuccess={() => {
            setChats((prev) => prev.filter((c) => c._id !== chatToDelete._id));
          }}
        />
      )}
    </div>
  );
};

export default ChatListPage;
