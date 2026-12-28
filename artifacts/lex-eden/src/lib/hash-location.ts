import { useSyncExternalStore } from "react";

// Pages live after the "#" so reloading one works on static hosting. Setting
// location.hash also works in sandboxed previews, where history calls fail.
const subscribe = (onChange: () => void) => {
  addEventListener("hashchange", onChange);
  return () => removeEventListener("hashchange", onChange);
};
const read = () => "/" + location.hash.replace(/^#?\/?/, "");
const navigate = (to: string) => {
  location.hash = to;
};

export const useHashLocation = (): [string, (to: string) => void] => [
  useSyncExternalStore(subscribe, read),
  navigate,
];
useHashLocation.hrefs = (href: string) => "#" + href;
