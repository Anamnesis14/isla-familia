/** Minigame ticket helpers. Players earn tickets and spend them on prizes. */

export type TicketWallet = { tickets: number; spent: number };

export function earnTickets(wallet: TicketWallet, amount: number): TicketWallet {
  if (amount <= 0) return wallet;
  return { ...wallet, tickets: wallet.tickets + amount };
}

export function spendTickets(wallet: TicketWallet, cost: number): TicketWallet | null {
  if (cost <= 0 || cost > wallet.tickets) return null;
  return { tickets: wallet.tickets - cost, spent: wallet.spent + cost };
}

export function ticketPrize(tickets: number): number {
  return Math.floor(Math.max(0, tickets) / 10);
}
