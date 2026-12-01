/** Returns the item at `index`, or fails the test with a clear message if there is none. */
export function itemAt<T>(items: readonly T[], index: number): T {
  const item = items[index];
  if (item === undefined) {
    throw new Error(`Expected an item at index ${index}, but there are ${items.length} items.`);
  }
  return item;
}
