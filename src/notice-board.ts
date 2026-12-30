/** Notice board helpers. Short posts for village news. */

export type Notice = { id: string; title: string; day: number; pinned: boolean };

export function post(board: Notice[], notice: Notice): Notice[] {
  if (board.some((n) => n.id === notice.id)) return board;
  return [...board, notice];
}

export function removePost(board: Notice[], id: string): Notice[] {
  return board.filter((n) => n.id !== id);
}

export function sortedBoard(board: Notice[], limit = 10): Notice[] {
  return [...board]
    .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.day - a.day)
    .slice(0, Math.max(0, limit));
}
