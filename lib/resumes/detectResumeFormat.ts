export type ResumeFormat = 'pdf' | 'docx';

const ZIP_HEADER = [0x50, 0x4b, 0x03, 0x04];

export const detectResumeFormat = async (file: File): Promise<ResumeFormat | null> => {
  const header = Buffer.from(await file.slice(0, 1024).arrayBuffer());

  if (header.includes('%PDF-')) return 'pdf';
  if (ZIP_HEADER.every((byte, index) => header[index] === byte)) return 'docx';

  return null;
};
