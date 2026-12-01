export interface History<T> {
  past: T[];
  present: T;
  future: T[];
}
export function historyStep<T>(
  history: History<T>,
  action: { type: "change"; value: T } | { type: "undo" } | { type: "redo" },
): History<T> {
  if (action.type === "change")
    return action.value === history.present
      ? history
      : {
          past: [...history.past, history.present].slice(-50),
          present: action.value,
          future: [],
        };
  if (action.type === "undo")
    return history.past.length
      ? {
          past: history.past.slice(0, -1),
          present: history.past.at(-1)!,
          future: [history.present, ...history.future],
        }
      : history;
  return history.future.length
    ? {
        past: [...history.past, history.present],
        present: history.future[0],
        future: history.future.slice(1),
      }
    : history;
}
