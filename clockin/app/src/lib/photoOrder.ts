/** Photos in the chosen order. Ones that aren't in it go last. The backend does the same. */
export function arrange(images: string[], order: string[] = []): string[] {
  const place = (url: string) => (order.includes(url) ? order.indexOf(url) : order.length);
  return [...images].sort((a, b) => place(a) - place(b));
}
