import { useState, useRef, useEffect } from "react";
import { useForm } from "react-hook-form";
import axiosClient from "../utils/axiosClient";
import {
  Send,
  Bot,
  User,
  MessageCircle,
} from "lucide-react";

function ChatAi({ problem }) {
  const [messages, setMessages] = useState([
    {
      role: "model",
      parts: [
        {
          text: "Hi! 👋 I'm CodePlacement AI. How can I help you with this problem?",
        },
      ],
    },
  ]);

  const [isLoading, setIsLoading] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm();

  const messagesEndRef = useRef(null);

  // Auto scroll to latest message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, [messages, isLoading]);

  const onSubmit = async (data) => {
    const userMessage = {
      role: "user",
      parts: [
        {
          text: data.message,
        },
      ],
    };

    // IMPORTANT:
    // setMessages async hota hai, isliye updatedMessages
    // pehle create kar rahe hain
    const updatedMessages = [...messages, userMessage];

    setMessages(updatedMessages);
    reset();
    setIsLoading(true);

    try {
      const response = await axiosClient.post("/ai/chat", {
        messages: updatedMessages,

        title: problem?.title || "",

        description: problem?.description || "",

        testCases: problem?.visibleTestCases || [],

        startCode: problem?.startCode || [],
      });

      const aiMessage = {
        role: "model",
        parts: [
          {
            text:
              response?.data?.message ||
              "AI did not return any response.",
          },
        ],
      };

      setMessages((prev) => [...prev, aiMessage]);
    } catch (error) {
      console.error("API Error:", error);

      const errorMessage =
        error?.response?.data?.message ||
        "Unable to connect with AI Chatbot. Please check if backend is running.";

      setMessages((prev) => [
        ...prev,
        {
          role: "model",
          parts: [
            {
              text: errorMessage,
            },
          ],
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full min-h-[500px] max-h-[80vh] bg-[#080d1b] text-slate-200">

      {/* ================= PROBLEM CONTEXT ================= */}
      {problem?.title && (
        <div className="px-5 py-3 border-b border-slate-800 bg-[#0a1020]">
          <div className="flex items-center gap-2 text-xs">

            <MessageCircle
              size={14}
              className="text-blue-400"
            />

            <span className="text-slate-500">
              Discussing:
            </span>

            <span className="text-slate-300 font-medium truncate">
              {problem.title}
            </span>
          </div>
        </div>
      )}

      {/* ================= MESSAGES ================= */}
      <div className="flex-1 overflow-y-auto px-4 md:px-5 py-5 space-y-5">

        {messages.map((msg, index) => {
          const isUser = msg.role === "user";

          return (
            <div
              key={index}
              className={`flex items-start gap-3 ${
                isUser ? "flex-row-reverse" : ""
              }`}
            >

              {/* Avatar */}
              <div
                className={`flex-shrink-0 w-8 h-8 rounded-lg flex items-center justify-center ${
                  isUser
                    ? "bg-blue-500/10 border border-blue-500/20"
                    : "bg-violet-500/10 border border-violet-500/20"
                }`}
              >
                {isUser ? (
                  <User
                    size={16}
                    className="text-blue-400"
                  />
                ) : (
                  <Bot
                    size={16}
                    className="text-violet-400"
                  />
                )}
              </div>

              {/* Message Content */}
              <div
                className={`max-w-[85%] md:max-w-[75%] flex flex-col ${
                  isUser ? "items-end" : "items-start"
                }`}
              >

                {/* Small Label */}
                <span className="text-[10px] uppercase tracking-wider text-slate-600 mb-1.5 px-1">
                  {isUser
                    ? "You"
                    : "CodePlacement AI"}
                </span>

                {/* Message Bubble */}
                <div
                  className={`px-4 py-3 rounded-2xl text-sm leading-6 whitespace-pre-wrap break-words ${
                    isUser
                      ? "bg-gradient-to-br from-blue-600 to-blue-500 text-white rounded-tr-md shadow-lg shadow-blue-500/10"
                      : "bg-[#111827] border border-slate-800 text-slate-300 rounded-tl-md"
                  }`}
                >
                  {msg?.parts?.[0]?.text || ""}
                </div>
              </div>
            </div>
          );
        })}

        {/* ================= AI TYPING ================= */}
        {isLoading && (
          <div className="flex items-start gap-3">

            <div className="w-8 h-8 rounded-lg bg-violet-500/10 border border-violet-500/20 flex items-center justify-center">
              <Bot
                size={16}
                className="text-violet-400"
              />
            </div>

            <div>
              <span className="text-[10px] uppercase tracking-wider text-slate-600 px-1">
                CodePlacement AI
              </span>

              <div className="mt-1.5 px-4 py-3 rounded-2xl rounded-tl-md bg-[#111827] border border-slate-800">

                <div className="flex items-center gap-1.5">

                  <span className="w-2 h-2 rounded-full bg-slate-500 animate-bounce" />

                  <span
                    className="w-2 h-2 rounded-full bg-slate-500 animate-bounce"
                    style={{
                      animationDelay: "0.15s",
                    }}
                  />

                  <span
                    className="w-2 h-2 rounded-full bg-slate-500 animate-bounce"
                    style={{
                      animationDelay: "0.3s",
                    }}
                  />

                </div>
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* ================= INPUT AREA ================= */}
      <div className="p-4 border-t border-slate-800 bg-[#0b1220]">

        <form onSubmit={handleSubmit(onSubmit)}>

          <div
            className={`flex items-center gap-2 p-1.5 rounded-xl border bg-[#080d1b] transition ${
              errors.message
                ? "border-red-500/40"
                : "border-slate-700 focus-within:border-blue-500/50 focus-within:ring-1 focus-within:ring-blue-500/20"
            }`}
          >

            {/* Input */}
            <input
              type="text"
              placeholder="Ask CodePlacement AI..."
              autoComplete="off"
              disabled={isLoading}
              className="flex-1 bg-transparent px-3 py-2.5 text-sm text-slate-200 placeholder:text-slate-600 outline-none disabled:opacity-50"
              {...register("message", {
                required: "Message is required",

                minLength: {
                  value: 2,
                  message:
                    "Message must be at least 2 characters",
                },
              })}
            />

            {/* Send Button */}
            <button
              type="submit"
              disabled={
                !!errors.message ||
                isLoading
              }
              className="w-10 h-10 flex-shrink-0 rounded-lg bg-gradient-to-r from-blue-600 to-violet-600 flex items-center justify-center text-white transition hover:from-blue-500 hover:to-violet-500 disabled:opacity-40 disabled:cursor-not-allowed shadow-lg shadow-blue-500/10"
            >

              {isLoading ? (
                <span className="loading loading-spinner loading-sm" />
              ) : (
                <Send size={17} />
              )}

            </button>
          </div>

          {/* Validation Error */}
          {errors.message && (
            <p className="text-red-400 text-xs mt-2 px-2">
              {errors.message.message}
            </p>
          )}

          {/* Footer Hint */}
          <p className="text-[10px] text-slate-600 text-center mt-2">
            AI can make mistakes. Verify important solutions.
          </p>

        </form>
      </div>
    </div>
  );
}

export default ChatAi;