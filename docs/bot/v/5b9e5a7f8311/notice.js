// Use the 100-character limit shown by the user's Spoon mobile app.
export function normalizeLiveNotice(value = "") {
  if (typeof value !== "string") throw new Error("라이브 공지를 글자로 입력해 주세요.");
  const notice = value.replace(/\r\n?/g, "\n");
  if (notice.length > 100) throw new Error("라이브 공지는 100자 이내로 입력해 주세요.");
  return notice.trim() ? notice : "";
}
