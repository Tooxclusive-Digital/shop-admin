const CONTROLS =
  "a,button,input,select,textarea,label,[role='button'],[role='menuitem'],[role='checkbox'],[role='switch'],[contenteditable='true']";

/**
 * Whether a click on a list row should open the row. Not when it landed on
 * something with its own job (a link, a button, a tick box), nor in a menu
 * or dialog opened from the row: those render elsewhere on the page, but
 * React still passes their clicks up through the row. Nor when the click
 * ended a drag that selected some text to copy.
 */
export function opensRow(e: React.MouseEvent<HTMLElement>): boolean {
  const target = e.target as Element;
  const row = e.currentTarget;
  if (!row.contains(target)) return false;
  const control = target.closest(CONTROLS);
  if (control && control !== row && row.contains(control)) return false;
  return window.getSelection()?.type !== "Range";
}
