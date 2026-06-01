export function splitModeLabel(label: string): { lane: string; anchors: string[] } {
  const normalized = label.includes(" - ") ? label.split(" - ", 2)[1] : label;
  const anchors = normalized
    .split("/")
    .map((part) => part.trim())
    .filter(Boolean);

  return {
    lane: "",
    anchors,
  };
}

export function compactModeLabel(label: string): string {
  const { anchors } = splitModeLabel(label);
  return anchors.length > 0 ? anchors.join(" / ") : label;
}
