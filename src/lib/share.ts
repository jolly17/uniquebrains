// phones get the native share sheet, desktops keep the menu
export const canNativeShare = () =>
  typeof navigator !== "undefined" &&
  typeof navigator.share === "function" &&
  typeof window !== "undefined" &&
  typeof window.matchMedia === "function" &&
  window.matchMedia("(pointer: coarse)").matches;

export const nativeShare = (data: ShareData) => navigator.share(data).catch(() => {});
