import { pendingTrade, type Receipt, type SocialState } from "./model.ts"

/** Count operations, not protocol receipts: a prepared exchange is one pending item. */
export const socialActivity = (state: SocialState) => {
  const trade = pendingTrade(state)
  const coveredByTrade = (r: Receipt) =>
    Boolean(trade && (r.id === trade.id || (r.event.kind === "trade-ready" && r.event.tradeId === trade.id)))
  // Old saves can have several gifts from one friend. Show the oldest until claimed.
  const giftSenders = new Set<string>()
  const incoming = Object.values(state.inbox)
    .sort((a, b) => a.createdAt - b.createdAt)
    .filter((r) => r.state === "pending" && r.event.kind !== "trade-cancel" && !coveredByTrade(r))
    .filter((receipt) => {
      if (receipt.event.kind !== "gift") return true
      if (giftSenders.has(receipt.code)) return false
      giftSenders.add(receipt.code)
      return true
    })
  const outgoing = Object.values(state.outbox).filter(
    (r) =>
      r.state === "pending" &&
      ["invite", "gift", "trade-offer", "decision"].includes(r.event.kind) &&
      !(r.event.kind === "gift" && r.delivery === "delivered") &&
      !coveredByTrade(r) &&
      !(
        r.event.kind === "trade-offer" &&
        Object.values(state.inbox).some(
          (receipt) =>
            receipt.event.kind === "trade-ready" && receipt.event.tradeId === r.id && receipt.state === "pending",
        )
      ),
  )
  return { incoming, outgoing, trade, count: incoming.length + outgoing.length + (trade ? 1 : 0) }
}
