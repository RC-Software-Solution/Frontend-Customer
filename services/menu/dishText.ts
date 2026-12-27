/**
 * What is in a dish, from its free-text description. Staff may write a sentence or put one item on each line; only the
 * line breaks are read. Commas are left alone: "A tasty, spicy meal" is not a list.
 */
export const dishLines = (description?: string | null): string[] =>
  (description ?? '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

const ON_CARD = 3;

/** The card's line of text, and how many listed items it leaves out. */
export function dishSummary(description?: string | null): { text: string; more: number } {
  const lines = dishLines(description);
  return { text: lines.slice(0, ON_CARD).join(', '), more: Math.max(0, lines.length - ON_CARD) };
}

export const dishPrice = (price: string): string => `Rs. ${parseFloat(price).toFixed(2)}`;
