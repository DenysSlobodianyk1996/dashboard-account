import { formatFileSize } from './file-size';

describe('formatFileSize', () => {
  it.each([
    [74, '74 KB'],
    [1_023, '1,023 KB'],
    [1_024, '1.0 MB'],
    [1_229, '1.2 MB'],
    [12_595, '12.3 MB'],
  ])('writes %i KB as "%s"', (sizeKb, expected) => {
    expect(formatFileSize(sizeKb)).toBe(expected);
  });
});
