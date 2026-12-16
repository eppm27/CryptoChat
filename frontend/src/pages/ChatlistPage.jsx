import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { getAllChats, getChatMessages } from "../services/userAPI";
import DeleteChatModal from "../components/DeleteChatModal";
import { Button, Card, Skeleton, BitMessage } from "../components/ui/index";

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
    <div className="mx-auto max-w-4xl space-y-4 px-4 py-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1>Your Chats</h1>
          <p className="mt-1 text-muted">{"// continue your crypto conversations."}</p>
        </div>
        <Button onClick={handleNewChat}>Start New Chat</Button>
      </div>

      {error && (
        <Card title="Error">
          <BitMessage mood="error" title="Couldn't load chats">
            {error}
          </BitMessage>
        </Card>
      )}

      <Card focus title="Sessions" titleRight={chats ? `${chats.length} saved` : "loading"}>
        {chats ? (
          chats.length === 0 ? (
            <BitMessage mood="empty" title="No chats yet">
              Start your first conversation with Bit!
            </BitMessage>
          ) : (
            <ul className="divide-y divide-rule">
              {chats.map((chat) => (
                <li key={chat._id} className="group flex items-start gap-2 hover:bg-selected">
                  <button
                    type="button"
                    onClick={() => handleChatClick(chat._id)}
                    className="min-w-0 flex-1 px-3 py-3 text-left"
                  >
                    <span className="flex flex-wrap items-baseline gap-x-3">
                      <strong className="truncate text-cream group-hover:text-amber">
                        {chat.title || "Untitled Chat"}
                      </strong>
                      <span className="text-xs text-muted tabular">{formatWhen(chat.updatedAt)}</span>
                    </span>
                    <span className="mt-1 line-clamp-1 block text-sm text-muted">
                      <span className="text-bit">BIT&gt;</span> {chat.lastMessage || "No messages yet"}
                    </span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setChatToDelete(chat);
                      setShowDeleteModal(true);
                    }}
                    className="m-2 px-2 py-1 text-xs uppercase text-muted hover:text-down focus-visible:text-down"
                    title="Delete Chat"
                    aria-label={`Delete chat ${chat.title || "Untitled Chat"}`}
                  >
                    [Del]
                  </button>
                </li>
              ))}
            </ul>
          )
        ) : (
          <div className="space-y-2 p-3">
            {[...Array(4)].map((_, index) => (
              <Skeleton key={index} className="h-12 w-full" />
            ))}
          </div>
        )}
      </Card>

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
