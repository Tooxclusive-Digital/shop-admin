/**
 * "Good morning, Amaka", by the clock on this device. Same wording as the
 * app's Home. Used by Overview's title and the AI Assistant's welcome.
 */
export function greeting(name?: string | null) {
  const hour = new Date().getHours();
  const part =
    hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  return name ? `${part}, ${name}` : part;
}
