/** Finds the room code in what a player typed or pasted: a code, "123 456" or an invite link. */
export function readRoomCode(text: string): string {
  const invited = /[?&]code=(\d{6})(?!\d)/.exec(text);
  return invited ? invited[1] : text.replace(/\D/g, "").slice(0, 6);
}
