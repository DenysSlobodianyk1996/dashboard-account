const whole = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });
const oneDecimal = new Intl.NumberFormat('en-US', {
  minimumFractionDigits: 1,
  maximumFractionDigits: 1,
});

const KB_PER_MB = 1024;

/** Such as "842 KB" or "1.2 MB". */
export function formatFileSize(sizeKb: number): string {
  return sizeKb < KB_PER_MB
    ? `${whole.format(sizeKb)} KB`
    : `${oneDecimal.format(sizeKb / KB_PER_MB)} MB`;
}
