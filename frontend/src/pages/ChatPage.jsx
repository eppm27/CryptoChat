import React, {
  useState,
  useRef,
  useEffect,
  useCallback,
  useMemo,
} from "react";
import ReactMarkdown from "react-markdown";
import { useLocation, useParams, useNavigate } from "react-router-dom";
import {
  createChat,
  getChatMessages,
  addPromptToSaved,
  reportMessage,
  serverError,
} from "../services/userAPI";
import { message } from "antd";
import ChatChart from "../components/ChatChart";
import promptList from "../components/PromptList";
import { Button, Skeleton, BottomSheet, BitFace } from "../components/ui/index";
import { cn } from "../utils/cn";
import { isDemoMode, recordDemoMessages } from "../demo/demoStore";
import { demoReply } from "../demo/demoChat";

// One line of the session log: YOU> or BIT>, then the text and its actions.
const MessageBubble = React.memo(
  ({ message, onSavePrompt, onReport, isStreaming, isThinking }) => {
    const isUser = message.role === "user";
    const isBot = message.role === "chatBot";
    const [copied, setCopied] = useState(false);

    const downloadResponse = () => {
      const url = URL.createObjectURL(new Blob([message.content], { type: "text/plain" }));
      const link = document.createElement("a");
      link.href = url;
      link.download = "cryptochat-response.txt";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    };

    const copyResponse = async () => {
      try {
        await navigator.clipboard.writeText(message.content);
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      } catch {
        setCopied(false);
      }
    };

    const visualizationData = useMemo(() => {
      if (!message.visualization) return null;
      return Array.isArray(message.visualization)
        ? message.visualization[0]
        : message.visualization;
    }, [message.visualization]);

    const time = new Date(
      message.timestamp || message.createdAt || new Date()
    ).toLocaleTimeString("en-AU", { hour: "2-digit", minute: "2-digit", hour12: false });

    const action = "px-1 uppercase text-muted hover:text-amber focus-visible:text-amber";

    return (
      <div className={cn("grid grid-cols-[3.5rem,1fr] gap-x-2 py-3 md:grid-cols-[4rem,1fr]", isUser && "bg-panel")}>
        <span
          className={cn(
            "pl-2 font-bold",
            isUser ? "text-amber" : message.isError ? "text-down" : "text-bit"
          )}
          aria-hidden="true"
        >
          {isUser ? "YOU>" : "BIT>"}
        </span>
        <div className="min-w-0 pr-2">
          <span className="sr-only">{isUser ? "You said:" : "Bit said:"}</span>
          {message.isError && <BitFace mood="error" className="mr-2 text-down" />}
          <div
            className={cn(
              "chat-markdown max-w-none break-words",
              isUser && "text-cream",
              message.isError && "inline text-down"
            )}
          >
            {message.content ? (
              <ReactMarkdown>{message.content}</ReactMarkdown>
            ) : isBot && isThinking ? (
              <p className="text-muted">
                <BitFace mood="thinking" className="mr-2 text-bit" />
                thinking
                <span className="term-cursor" aria-hidden="true" />
              </p>
            ) : null}
            {isStreaming && isBot && message.content && (
              <span className="term-cursor" aria-hidden="true" />
            )}
          </div>

          {message.visualization && (
            <div className="mt-3 border border-rule">
              <ChatChart visualization={visualizationData} />
            </div>
          )}

          <div className="mt-2 flex flex-wrap items-center gap-x-2 text-xs text-muted">
            <time>{time}</time>
            {isBot && !message.isError && message.content && (
              <>
                <span aria-hidden="true">·</span>
                <button type="button" onClick={copyResponse} className={action}>
                  {copied ? "[Copied]" : "[Copy]"}
                </button>
                <button
                  type="button"
                  onClick={() => onSavePrompt(message.content)}
                  aria-label="Save prompt"
                  className={action}
                >
                  [Save]
                </button>
                <button
                  type="button"
                  onClick={downloadResponse}
                  aria-label="Download bot response"
                  className={action}
                >
                  [.txt]
                </button>
                {onReport && (
                  <button
                    type="button"
                    onClick={() => onReport(message.content)}
                    aria-label="Report this answer"
                    title="Report this answer as wrong or unhelpful"
                    className="px-1 uppercase text-muted hover:text-down"
                  >
                    [Report]
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      </div>
    );
  }
);

MessageBubble.displayName = "MessageBubble";

const ChatPage = () => {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const chatContainerRef = useRef(null);
  const [currentChatId, setCurrentChatId] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isStreaming, setIsStreaming] = useState(false);
  const [activeBotMessageId, setActiveBotMessageId] = useState(null);

  const [showPrompts, setShowPrompts] = useState(false);
  const location = useLocation();
  const { chatId } = useParams();
  const navigate = useNavigate();
  const hasUserSentMessage = useRef(false);
  const skipNextFetchRef = useRef(false);
  const createdChatIdRef = useRef(null);
  const hasProcessedInitialPrompt = useRef(false);
  const lastChatParamRef = useRef(chatId);
  const inputRef = useRef(null);

  // Generate unique message ID
  const generateMessageId = () =>
    `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

  const getWelcomeMsg = () => [
    {
      id: "welcome-msg",
      content:
        "Hello! I'm **Bit**, CryptoChat's crypto assistant.\n\nAsk me about:\n- live prices and market data\n- technical analysis and trends\n- strategies and risk\n- the news and what it means\n\nTry *What's the current price of Bitcoin?* or *Show me the top trending coins.*",
      role: "chatBot",
      isError: false,
      visualization: null,
      timestamp: new Date().toISOString(),
    },
  ];

  // Initialize chat messages when entering a conversation
  useEffect(() => {
    const loadChatMessages = async (id) => {
      try {
        setIsLoading(true);
        const chatData = await getChatMessages(id);

        if (chatData.messages && chatData.messages.length > 0) {
          const messagesWithIds = chatData.messages.map((msg) => ({
            ...msg,
            id: msg._id || msg.id || generateMessageId(),
            timestamp:
              msg.createdAt || msg.timestamp || new Date().toISOString(),
          }));
          setMessages(messagesWithIds);
          hasUserSentMessage.current = true;
        } else {
          setMessages(getWelcomeMsg());
          hasUserSentMessage.current = false;
        }
      } catch (error) {
        console.error("Error loading chat messages:", error);
        setMessages(getWelcomeMsg());
        hasUserSentMessage.current = false;
      } finally {
        setIsLoading(false);
      }
    };

    if (chatId && chatId !== "new") {
      setCurrentChatId(chatId);
      if (skipNextFetchRef.current) {
        skipNextFetchRef.current = false;
        return;
      }
      loadChatMessages(chatId);
    } else {
      setCurrentChatId(null);
      setMessages(getWelcomeMsg());
      hasUserSentMessage.current = false;
      setIsLoading(false);
      setIsStreaming(false);
      setActiveBotMessageId(null);
    }
  }, [chatId]);

  useEffect(() => {
    if (lastChatParamRef.current !== chatId) {
      lastChatParamRef.current = chatId;
      hasProcessedInitialPrompt.current = false;
    }
  }, [chatId]);

  const handleSendMessage = useCallback(
    async (messageText = null) => {
      const rawText = messageText ?? input;
      const textToSend = rawText.trim();
      if (!textToSend || isLoading) return;

      setIsLoading(true);

      let chatIdToUse = currentChatId;

      try {
        if (!chatIdToUse) {
          const chatData = await createChat(textToSend);
          chatIdToUse = chatData?.chat?._id;

          if (!chatIdToUse) {
            throw new Error("Failed to create chat");
          }

          setCurrentChatId(chatIdToUse);
          createdChatIdRef.current = chatIdToUse;
        }

        const userMessage = {
          id: generateMessageId(),
          content: textToSend,
          role: "user",
          timestamp: new Date().toISOString(),
        };

        setMessages((prev) => [...prev, userMessage]);
        if (!messageText) {
          setInput("");
        }

        hasUserSentMessage.current = true;

        if (isDemoMode()) {
          // Sample answer, revealed a few words at a time like the live stream.
          const { content, visualization } = demoReply(textToSend);
          const botMessageId = generateMessageId();
          const words = content.split(/(\s+)/);
          setActiveBotMessageId(botMessageId);
          setIsStreaming(true);
          setMessages((prev) => [...prev, {
            id: botMessageId,
            content: "",
            role: "chatBot",
            isError: false,
            visualization: null,
            timestamp: new Date().toISOString(),
          }]);
          for (let i = 0; i < words.length; i += 6) {
            await new Promise((resolve) => setTimeout(resolve, 40));
            const shown = words.slice(0, i + 6).join("");
            setMessages((prev) => prev.map((m) => (m.id === botMessageId ? { ...m, content: shown } : m)));
          }
          setMessages((prev) => prev.map((m) => (
            m.id === botMessageId
              ? { ...m, content, visualization, isVisualization: Boolean(visualization) }
              : m
          )));
          recordDemoMessages(
            chatIdToUse,
            { ...userMessage, _id: userMessage.id, createdAt: userMessage.timestamp },
            {
              _id: botMessageId,
              role: "chatBot",
              content,
              visualization,
              isVisualization: Boolean(visualization),
              createdAt: new Date().toISOString(),
            }
          );
          setIsStreaming(false);
          setActiveBotMessageId(null);
          return;
        }

        const response = await fetch(`/api/chat/${chatIdToUse}/messages`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          credentials: "include",
          body: JSON.stringify({ content: textToSend }),
        });

        if (!response.ok) throw await serverError(response, "Failed to send message");

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        const botMessageId = generateMessageId();
        setActiveBotMessageId(botMessageId);
        let botMessage = {
          id: botMessageId,
          content: "",
          role: "chatBot",
          isError: false,
          visualization: null,
          timestamp: new Date().toISOString(),
        };

        setMessages((prev) => [...prev, botMessage]);

        // Throttle updates to reduce flickering during streaming
        let updateTimeout = null;
        const updateBotMessage = () => {
          setMessages((prev) => {
            const updated = [...prev];
            const targetIndex = updated.findIndex(
              (msg) => msg.id === botMessageId || msg.id === botMessage.id
            );
            if (targetIndex !== -1) {
              updated[targetIndex] = { ...botMessage };
            }
            return updated;
          });
        };

        while (true) {
          const { done, value } = await reader.read();
          if (done) {
            if (updateTimeout) clearTimeout(updateTimeout);
            updateBotMessage();
            break;
          }

          const chunk = decoder.decode(value);
          const lines = chunk.split("\n");

          for (const line of lines) {
            if (line.startsWith("data: ")) {
              try {
                const data = JSON.parse(line.slice(6));

                if (data.type === "content") {
                  botMessage.content += data.content;
                  setIsStreaming(true);
                  if (updateTimeout) clearTimeout(updateTimeout);
                  updateTimeout = setTimeout(updateBotMessage, 25);
                } else if (data.type === "visualization") {
                  botMessage.visualization = data.visualization;
                  updateBotMessage();
                } else if (data.type === "complete") {
                  if (data.llmMessage) {
                    botMessage = {
                      ...botMessage,
                      id: data.llmMessage._id || botMessage.id,
                      content:
                        data.llmMessage.content ||
                        data.llmMessage.text ||
                        botMessage.content,
                      visualization:
                        data.llmMessage.visualization ||
                        botMessage.visualization,
                      timestamp:
                        data.llmMessage.createdAt || botMessage.timestamp,
                      isVisualization:
                        data.llmMessage.isVisualization ||
                        botMessage.visualization != null,
                    };
                  } else {
                    botMessage.content = data.text || botMessage.content;
                  }
                  if (updateTimeout) clearTimeout(updateTimeout);
                  updateBotMessage();
                  setIsStreaming(false);
                  setActiveBotMessageId(null);
                }
              } catch (e) {
                console.error("Error parsing SSE data:", e);
              }
            }
          }
        }
      } catch (error) {
        console.error("Error sending message:", error);
        setActiveBotMessageId(null);
        setMessages((prev) => [
          ...prev,
          {
            id: generateMessageId(),
            content: error.showToUser
              ? error.message
              : "Sorry, I encountered an error. Please try again.",
            role: "chatBot",
            isError: true,
            timestamp: new Date().toISOString(),
          },
        ]);
      } finally {
        setIsLoading(false);
        setIsStreaming(false);
        setActiveBotMessageId(null);
      }
    },
    [input, isLoading, currentChatId]
  );

  // Auto-send prompt passed through navigation state (e.g., quick prompts)
  useEffect(() => {
    const initialPrompt = location.state?.initialPrompt;

    if (
      chatId === "new" &&
      initialPrompt &&
      !hasProcessedInitialPrompt.current &&
      !isLoading
    ) {
      hasProcessedInitialPrompt.current = true;
      handleSendMessage(initialPrompt);

      const { initialPrompt: _ignored, ...restState } = location.state || {};
      navigate(location.pathname, { replace: true, state: restState });
    }
  }, [chatId, handleSendMessage, isLoading, location.pathname, location.state, navigate]);

  // Replace `/chat/new` with the real chat ID once the first exchange completes
  useEffect(() => {
    if (
      chatId === "new" &&
      currentChatId &&
      !isLoading &&
      !isStreaming &&
      createdChatIdRef.current === currentChatId
    ) {
      skipNextFetchRef.current = true;
      const {  ...restState } = location.state || {};
      navigate(`/chat/${currentChatId}`, { replace: true, state: restState });
      createdChatIdRef.current = null;
    }
  }, [chatId, currentChatId, isLoading, isStreaming, navigate, location.state]);

  const handleSavePrompt = useCallback(async (content) => {
    try {
      await addPromptToSaved(content);
      message.success("Prompt saved successfully!");
    } catch (error) {
      console.error("Error saving prompt:", error);
      message.error("Failed to save prompt");
    }
  }, []);

  const handleReport = useCallback(
    async (content) => {
      if (!currentChatId) return;
      try {
        const result = await reportMessage(currentChatId, content);
        message.success(result.message || "Thanks, the answer was reported");
      } catch (error) {
        message.error(error.showToUser ? error.message : "Couldn't report the answer");
      }
    },
    [currentChatId]
  );

  // Memoized input handlers to prevent re-renders
  const handleInputChange = useCallback((e) => {
    setInput(e.target.value);
  }, []);

  const handleKeyDown = useCallback(
    (e) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        handleSendMessage();
      }
    },
    [handleSendMessage]
  );

  // Auto-scroll to bottom - optimized to reduce flickering
  const previousMessageCount = useRef(0);
  useEffect(() => {
    if (
      chatContainerRef.current &&
      messages.length > previousMessageCount.current
    ) {
      requestAnimationFrame(() => {
        if (chatContainerRef.current) {
          chatContainerRef.current.scrollTop =
            chatContainerRef.current.scrollHeight;
        }
      });
    }
    previousMessageCount.current = messages.length;
  }, [messages]);

  // The chat log fills the space under the header, so measure where it starts.
  const shellRef = useRef(null);
  const [shellTop, setShellTop] = useState(0);
  useEffect(() => {
    const measure = () => {
      if (shellRef.current) {
        setShellTop(shellRef.current.getBoundingClientRect().top + window.scrollY);
      }
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  const userTurns = messages.filter((m) => m.role === "user").length;

  return (
    <div
      ref={shellRef}
      className="mx-auto flex max-w-5xl flex-col px-2 pt-3 [--chat-gap:5rem] md:px-4 md:[--chat-gap:2rem]"
      style={{ height: `calc(100dvh - ${shellTop}px - var(--chat-gap))`, minHeight: "22rem" }}
    >
      <div className="term-panel-focus flex min-h-0 flex-1 flex-col">
        <div className="term-title-focus flex items-center justify-between gap-3">
          <h1 className="truncate">
            Bit · Session {currentChatId ? currentChatId.slice(-6) : "new"}
          </h1>
          <div className="flex shrink-0 items-center gap-3">
            <span className="hidden sm:inline">{userTurns} asked</span>
            <button
              type="button"
              onClick={() => setShowPrompts(true)}
              className="hover:underline"
            >
              [P] Prompts
            </button>
            <button
              type="button"
              onClick={() => {
                setMessages(getWelcomeMsg());
                setCurrentChatId(null);
                hasUserSentMessage.current = false;
              }}
              className="hover:underline"
            >
              Clear Chat
            </button>
          </div>
        </div>

        <div
          ref={chatContainerRef}
          className="min-h-0 flex-1 divide-y divide-rule/60 overflow-y-auto"
          style={{ scrollBehavior: "smooth" }}
          aria-live="polite"
        >
          <span className="sr-only">Hello! I&apos;m Bit, your crypto assistant.</span>
          {isLoading && messages.length === 0 ? (
            <div className="space-y-3 p-3">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : (
            messages.map((message) => {
              const isActiveBotMessage =
                activeBotMessageId && message.id === activeBotMessageId;
              return (
                <MessageBubble
                  key={message.id || message.timestamp}
                  message={message}
                  onSavePrompt={handleSavePrompt}
                  onReport={currentChatId ? handleReport : undefined}
                  isStreaming={Boolean(isActiveBotMessage && isStreaming)}
                  isThinking={Boolean(isActiveBotMessage && isLoading)}
                />
              );
            })
          )}
        </div>

        <form
          className="flex items-end gap-2 border-t border-amber p-2"
          onSubmit={(event) => {
            event.preventDefault();
            handleSendMessage();
          }}
        >
          <label htmlFor="chat-input" className="py-2 pl-1 font-bold text-amber">
            YOU&gt;
          </label>
          <textarea
            id="chat-input"
            ref={inputRef}
            data-command-input
            value={input}
            onChange={handleInputChange}
            onKeyDown={handleKeyDown}
            placeholder="Ask me anything about crypto…"
            maxLength={2000}
            rows={1}
            className="max-h-32 min-h-[40px] min-w-0 flex-1 resize-none bg-transparent py-2 text-cream focus:outline-none"
          />
          <Button
            type="submit"
            size="sm"
            disabled={!input.trim() || isLoading}
            aria-label="Send message"
            className="shrink-0"
          >
            Send
          </Button>
        </form>
      </div>
      <p className="flex justify-between px-1 pt-1 text-xs text-muted">
        <span className="hidden md:inline">[Enter] send · [Shift+Enter] new line · [/] jump here</span>
        <span className="md:hidden">Enter to send</span>
        <span className="tabular">{input.length}/2000</span>
      </p>

      <BottomSheet
        isOpen={showPrompts}
        onClose={() => setShowPrompts(false)}
        title="Quick Start Prompts"
      >
        <ul className="max-h-80 overflow-y-auto">
          {promptList.map((prompt, index) => (
            <li key={index}>
              <button
                type="button"
                onClick={() => {
                  handleSendMessage(prompt);
                  setShowPrompts(false);
                }}
                className="w-full px-2 py-2 text-left text-bit hover:bg-selected"
              >
                &gt; {prompt}
              </button>
            </li>
          ))}
        </ul>
      </BottomSheet>
    </div>
  );
};

export default ChatPage;
