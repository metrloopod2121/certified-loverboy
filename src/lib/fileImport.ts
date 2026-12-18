export function canImportFiles(telegramId: string): boolean {
  const adminId = process.env.ADMIN_TG_ID?.trim();
  return !!adminId && telegramId === adminId;
}
