/**
 * Capitalizes the first letter and leaves the rest exactly as typed:
 * "milk" -> "Milk", "kraft mac and cheese" -> "Kraft mac and cheese",
 * "Costco chicken wings" stays as is, "2% milk" stays as is.
 */
export function capitalizeFirst(text: string): string {
  return text.charAt(0).toLocaleUpperCase("en-CA") + text.slice(1);
}
