/** "+244923000101" → "+244 923 000 101"; outros números ficam como estão. */
export function formatPhone(value: string | null | undefined): string {
  if (!value) return "";
  const angolan = /^\+244(\d{3})(\d{3})(\d{3})$/.exec(value);
  return angolan ? `+244 ${angolan[1]} ${angolan[2]} ${angolan[3]}` : value;
}
