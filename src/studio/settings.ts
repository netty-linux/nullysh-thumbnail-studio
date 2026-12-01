export const setting = <T>(name: string, fallback: T): T => {
  try {
    return JSON.parse(localStorage.getItem(name) ?? "null") ?? fallback;
  } catch {
    return fallback;
  }
};
