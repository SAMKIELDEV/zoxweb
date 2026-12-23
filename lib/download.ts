/**
 * Saves data from the page as a file on the person's device. Browser only:
 * call it from a click handler, never while rendering.
 */

/** Saves `data` as a readable JSON file named `filename`. */
export function saveJson(data: unknown, filename: string): void {
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
  const link = document.createElement("a");
  link.href = url;
  // The download attribute also tells RouteProgress this is not a page change.
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  // Give the browser a moment to start the download before the data is let go.
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
