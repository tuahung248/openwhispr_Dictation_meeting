import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { formatHotkeyLabelForPlatform, isDoubleTapHotkey } from "../src/utils/hotkeys.ts";
import { validateHotkey } from "../src/utils/hotkeyValidator.ts";

describe("DoubleControl hotkey", () => {
  it("recognizes DoubleControl and formats as Ctrl Ctrl", () => {
    assert.equal(isDoubleTapHotkey("DoubleControl"), true);
    assert.equal(formatHotkeyLabelForPlatform("DoubleControl", "darwin"), "Ctrl Ctrl");
  });

  it("validates DoubleControl on darwin and rejects on non-darwin", () => {
    assert.deepEqual(validateHotkey("DoubleControl", "darwin"), { valid: true });
    const winResult = validateHotkey("DoubleControl", "win32");
    assert.equal(winResult.valid, false);
  });
});
