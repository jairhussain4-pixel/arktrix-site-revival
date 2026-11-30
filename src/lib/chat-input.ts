/**
 * Converts a browser-supplied conversation into AI input where only the server
 * speaks as the assistant: earlier assistant turns become quoted, user-role context,
 * so a caller cannot fabricate the model's own replies.
 */
export interface ChatTurn { role: "user" | "assistant"; content: string }

export function toSafeChatInput(turns: readonly ChatTurn[]): { role: "user"; content: string }[] {
  return turns.map((t) => ({
    role: "user" as const,
    content: t.role === "assistant" ? `[Earlier reply shown in this chat, for context only]: ${t.content}` : t.content,
  }));
}
