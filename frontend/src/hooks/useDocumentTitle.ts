import { useEffect } from "react";

/** Updates the browser tab title cleanly on route changes. */
export function useDocumentTitle(title: string): void {
  useEffect(() => {
    document.title = title;
  }, [title]);
}
