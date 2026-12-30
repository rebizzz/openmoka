// Static keyboard layout + keycode mappings for the desk keyboard rig.

export const KB_ROWS: [string, number][][] = [
  [['Backquote', 1], ['Digit1', 1], ['Digit2', 1], ['Digit3', 1], ['Digit4', 1], ['Digit5', 1], ['Digit6', 1], ['Digit7', 1], ['Digit8', 1], ['Digit9', 1], ['Digit0', 1], ['Minus', 1], ['Equal', 1], ['Backspace', 1.5]],
  [['Tab', 1.5], ['KeyQ', 1], ['KeyW', 1], ['KeyE', 1], ['KeyR', 1], ['KeyT', 1], ['KeyY', 1], ['KeyU', 1], ['KeyI', 1], ['KeyO', 1], ['KeyP', 1], ['BracketLeft', 1], ['BracketRight', 1], ['Backslash', 1]],
  [['CapsLock', 1.75], ['KeyA', 1], ['KeyS', 1], ['KeyD', 1], ['KeyF', 1], ['KeyG', 1], ['KeyH', 1], ['KeyJ', 1], ['KeyK', 1], ['KeyL', 1], ['Semicolon', 1], ['Quote', 1], ['Enter', 1.75]],
  [['ShiftLeft', 2.25], ['KeyZ', 1], ['KeyX', 1], ['KeyC', 1], ['KeyV', 1], ['KeyB', 1], ['KeyN', 1], ['KeyM', 1], ['Comma', 1], ['Period', 1], ['Slash', 1], ['ShiftRight', 2.25]],
  [['Fn', 1], ['ControlLeft', 1], ['AltLeft', 1], ['MetaLeft', 1.25], ['Space', 5], ['MetaRight', 1.25], ['AltRight', 1], ['ArrowLeft', 1], ['ArrowUp', 1], ['ArrowRight', 1]],
];

export const ALIAS: Record<string, string> = {
  ArrowDown: 'ArrowUp', Escape: 'Backquote', Delete: 'Backspace', NumpadEnter: 'Enter', ControlRight: 'ControlLeft', IntlBackslash: 'Backquote',
  F1: 'Digit1', F2: 'Digit2', F3: 'Digit3', F4: 'Digit4', F5: 'Digit5', F6: 'Digit6', F7: 'Digit7', F8: 'Digit8', F9: 'Digit9', F10: 'Digit0', F11: 'Minus', F12: 'Equal',
  Numpad0: 'Digit0', Numpad1: 'Digit1', Numpad2: 'Digit2', Numpad3: 'Digit3', Numpad4: 'Digit4', Numpad5: 'Digit5', Numpad6: 'Digit6', Numpad7: 'Digit7', Numpad8: 'Digit8', Numpad9: 'Digit9',
  NumpadAdd: 'Equal', NumpadSubtract: 'Minus', NumpadMultiply: 'Digit8', NumpadDivide: 'Slash', NumpadDecimal: 'Period', NumpadEqual: 'Equal',
  Home: 'ArrowLeft', End: 'ArrowRight', PageUp: 'ArrowUp', PageDown: 'ArrowUp', Insert: 'Backspace', IntlYen: 'Backslash', IntlRo: 'Slash',
};

export const ANY_KEYS = ['KeyQ', 'KeyW', 'KeyE', 'KeyR', 'KeyT', 'KeyY', 'KeyU', 'KeyI', 'KeyO', 'KeyP', 'KeyA', 'KeyS', 'KeyD', 'KeyF', 'KeyG', 'KeyH', 'KeyJ', 'KeyK', 'KeyL', 'KeyZ', 'KeyX', 'KeyC', 'KeyV', 'KeyB', 'KeyN', 'KeyM'];

export const KEY_LABELS: Record<string, string> = {
  Space: 'space', Enter: 'return', NumpadEnter: 'return', Backspace: 'delete', Delete: 'delete', Tab: 'tab', CapsLock: 'caps',
  ShiftLeft: 'shift', ShiftRight: 'shift', MetaLeft: '⌘', MetaRight: '⌘', AltLeft: '⌥', AltRight: '⌥', ControlLeft: '⌃', ControlRight: '⌃',
  Fn: 'fn', Escape: 'esc', Home: 'home', End: 'end', PageUp: 'pg up', PageDown: 'pg dn', ArrowLeft: '←', ArrowRight: '→', ArrowUp: '↑', ArrowDown: '↓', Backquote: '`', Minus: '-', Equal: '=',
  BracketLeft: '[', BracketRight: ']', Backslash: '\\', Semicolon: ';', Quote: "'", Comma: ',', Period: '.', Slash: '/',
};
