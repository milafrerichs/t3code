import * as Effect from "effect/Effect";
import * as Schema from "effect/Schema";
import * as Electron from "electron";

class ClipboardWriteError extends Schema.TaggedError<ClipboardWriteError>()("ClipboardWriteError", {
  cause: Schema.Defect(),
}) {
  override get message(): string {
    return "Could not write to the clipboard.";
  }
}

// Electron 43 has no ClipboardItem, so a copied file needs the native macOS type.
const MAC_FILE_FORMAT = "public.file-url";

export const windowFocused = Effect.callback<void>((resume) => {
  if (Electron.BrowserWindow.getFocusedWindow()) return resume(Effect.void);
  const onFocus = () => resume(Effect.void);
  Electron.app.once("browser-window-focus", onFocus);
  return Effect.sync(() => Electron.app.removeListener("browser-window-focus", onFocus));
});

const attempt = <A>(evaluate: () => A) =>
  Effect.try({ try: evaluate, catch: (cause) => new ClipboardWriteError({ cause }) });

export const writeClipboardFile = Effect.fn("ElectronClipboard.writeFile")(function* (formats: {
  readonly "text/uri-list": string;
}) {
  yield* attempt(() =>
    Electron.clipboard.writeBuffer(MAC_FILE_FORMAT, Buffer.from(formats["text/uri-list"])),
  );
});

export const clipboardHoldsFile = attempt(() => Electron.clipboard.has(MAC_FILE_FORMAT));

export const writeClipboardPng = Effect.fn("ElectronClipboard.writePng")(function* (
  png: Uint8Array,
) {
  yield* attempt(() =>
    Electron.clipboard.writeImage(Electron.nativeImage.createFromBuffer(Buffer.from(png))),
  );
});
