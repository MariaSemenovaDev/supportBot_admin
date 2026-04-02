import Link from "next/link";

import { supabase } from "../lib/supabase";

type Message = {
  id: string;
  username?: string | null;
  text: string;
  created_at: string;
  telegram_chat_id: number;
};

type ChatGroup = {
  chatId: number;
  displayName: string;
  messages: Message[];
};

type PageProps = {
  searchParams?: Promise<{
    chat?: string;
  }>;
};

function formatMessageDate(value: string) {
  return new Intl.DateTimeFormat("ru-RU", {
    dateStyle: "short",
    timeStyle: "short",
  }).format(new Date(value));
}

function getDisplayName(message: Message) {
  return message.username || `Chat ${message.telegram_chat_id}`;
}

export default async function Home({ searchParams }: PageProps) {
  const params = (await searchParams) ?? {};

  const { data: messages, error } = await supabase
    .from("messages")
    .select("*")
    .order("created_at", { ascending: false });

  const typedMessages = (messages ?? []) as Message[];
  const chats = typedMessages.reduce<Map<number, ChatGroup>>((acc, message) => {
    const existing = acc.get(message.telegram_chat_id);

    if (existing) {
      existing.messages.push(message);
      return acc;
    }

    acc.set(message.telegram_chat_id, {
      chatId: message.telegram_chat_id,
      displayName: getDisplayName(message),
      messages: [message],
    });

    return acc;
  }, new Map());

  const sortedChats = Array.from(chats.values()).sort((a, b) =>
    a.displayName.localeCompare(b.displayName, "ru", { sensitivity: "base" }),
  );

  const totalMessages = typedMessages.length;
  const totalChats = sortedChats.length;
  const selectedChatId = Number(params.chat);
  const selectedChat =
    sortedChats.find((chat) => chat.chatId === selectedChatId) ?? sortedChats[0] ?? null;

  return (
    <main className="min-h-screen bg-zinc-100 px-4 py-10 text-zinc-900 sm:px-6">
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
        <header className="rounded-2xl bg-white px-6 py-5 shadow-sm ring-1 ring-zinc-200">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
            <div>
              <h1 className="text-3xl font-bold tracking-tight">
                Superadmin Bot - SupportBot
              </h1>
              <p className="mt-2 text-sm text-zinc-500">
                Справа список чатов, слева полный диалог выбранного пользователя.
              </p>
            </div>

            <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center">
              <div className="flex flex-wrap gap-2 text-sm">
                <span className="rounded-full bg-zinc-100 px-3 py-1 text-zinc-700 ring-1 ring-zinc-200">
                  Чатов: {totalChats}
                </span>
                <span className="rounded-full bg-zinc-100 px-3 py-1 text-zinc-700 ring-1 ring-zinc-200">
                  Сообщений: {totalMessages}
                </span>
              </div>

              <Link
                href={selectedChat ? `/?chat=${selectedChat.chatId}` : "/"}
                className="rounded-xl bg-zinc-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-zinc-700"
              >
                Обновить
              </Link>
            </div>
          </div>
        </header>

        {error ? (
          <section className="rounded-2xl border border-red-200 bg-red-50 px-6 py-5 text-sm text-red-700">
            Не удалось загрузить сообщения: {error.message}
          </section>
        ) : null}

        {!error && sortedChats.length === 0 ? (
          <section className="rounded-2xl bg-white px-6 py-10 text-center text-sm text-zinc-500 shadow-sm ring-1 ring-zinc-200">
            Сообщений пока нет.
          </section>
        ) : null}

        {selectedChat ? (
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
            <section className="rounded-2xl bg-white px-6 py-5 shadow-sm ring-1 ring-zinc-200">
              <div className="border-b border-zinc-200 pb-4">
                <h2 className="text-2xl font-bold">{selectedChat.displayName}</h2>
                <div className="mt-2 flex flex-col gap-1 text-sm text-zinc-500 sm:flex-row sm:gap-4">
                  <p>Chat ID: {selectedChat.chatId}</p>
                  <p>Сообщений: {selectedChat.messages.length}</p>
                </div>
              </div>

              <div className="mt-5 flex flex-col gap-4">
                {selectedChat.messages.map((message) => (
                  <article
                    key={message.id}
                    className="rounded-xl bg-zinc-50 px-5 py-4 ring-1 ring-zinc-200"
                  >
                    <div className="grid gap-2 text-sm text-zinc-600 sm:grid-cols-2">
                      <p>
                        <span className="font-semibold text-zinc-900">ID:</span>{" "}
                        {message.id}
                      </p>
                      <p>
                        <span className="font-semibold text-zinc-900">Время:</span>{" "}
                        {formatMessageDate(message.created_at)}
                      </p>
                      <p>
                        <span className="font-semibold text-zinc-900">Имя:</span>{" "}
                        {getDisplayName(message)}
                      </p>
                      <p>
                        <span className="font-semibold text-zinc-900">Chat ID:</span>{" "}
                        {message.telegram_chat_id}
                      </p>
                    </div>

                    <p className="mt-4 rounded-lg bg-white px-4 py-3 text-sm leading-6 text-zinc-700 ring-1 ring-zinc-200">
                      {message.text}
                    </p>
                  </article>
                ))}
              </div>
            </section>


            <aside className="rounded-2xl bg-white px-4 py-5 shadow-sm ring-1 ring-zinc-200">
              <h2 className="px-2 text-lg font-bold">Чаты</h2>
              <div className="mt-4 flex flex-col gap-2">
                {sortedChats.map((chat) => {
                  const isActive = chat.chatId === selectedChat.chatId;

                  return (
                    <Link
                      key={chat.chatId}
                      href={`/?chat=${chat.chatId}`}
                      className={
                        isActive
                          ? "rounded-xl bg-zinc-900 px-4 py-3 text-white"
                          : "rounded-xl bg-zinc-50 px-4 py-3 text-zinc-900 ring-1 ring-zinc-200 transition hover:bg-zinc-100"
                      }
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="font-semibold">{chat.displayName}</p>
                          <p className={isActive ? "text-xs text-zinc-300" : "text-xs text-zinc-500"}>
                            Chat ID: {chat.chatId}
                          </p>
                        </div>
                        <span
                          className={
                            isActive
                              ? "rounded-full bg-white/15 px-2 py-1 text-xs"
                              : "rounded-full bg-zinc-200 px-2 py-1 text-xs text-zinc-700"
                          }
                        >
                          {chat.messages.length}
                        </span>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </aside>
          </div>
        ) : null}
      </div>
    </main>
  );
}