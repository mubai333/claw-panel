export function formatOpenClawModeLabel(
  mode: "mock" | "gateway" | null,
  loading: boolean,
) {
  if (loading || !mode) {
    return "loading";
  }
  return mode;
}
