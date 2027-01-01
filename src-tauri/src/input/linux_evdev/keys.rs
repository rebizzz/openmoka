use evdev::KeyCode;

pub fn evdev_key_to_js(key: KeyCode) -> Option<&'static str> {
    Some(match key {
        KeyCode::KEY_A => "KeyA",
        KeyCode::KEY_B => "KeyB",
        KeyCode::KEY_C => "KeyC",
        KeyCode::KEY_D => "KeyD",
        KeyCode::KEY_E => "KeyE",
        KeyCode::KEY_F => "KeyF",
        KeyCode::KEY_G => "KeyG",
        KeyCode::KEY_H => "KeyH",
        KeyCode::KEY_I => "KeyI",
        KeyCode::KEY_J => "KeyJ",
        KeyCode::KEY_K => "KeyK",
        KeyCode::KEY_L => "KeyL",
        KeyCode::KEY_M => "KeyM",
        KeyCode::KEY_N => "KeyN",
        KeyCode::KEY_O => "KeyO",
        KeyCode::KEY_P => "KeyP",
        KeyCode::KEY_Q => "KeyQ",
        KeyCode::KEY_R => "KeyR",
        KeyCode::KEY_S => "KeyS",
        KeyCode::KEY_T => "KeyT",
        KeyCode::KEY_U => "KeyU",
        KeyCode::KEY_V => "KeyV",
        KeyCode::KEY_W => "KeyW",
        KeyCode::KEY_X => "KeyX",
        KeyCode::KEY_Y => "KeyY",
        KeyCode::KEY_Z => "KeyZ",
        KeyCode::KEY_1 => "Digit1",
        KeyCode::KEY_2 => "Digit2",
        KeyCode::KEY_3 => "Digit3",
        KeyCode::KEY_4 => "Digit4",
        KeyCode::KEY_5 => "Digit5",
        KeyCode::KEY_6 => "Digit6",
        KeyCode::KEY_7 => "Digit7",
        KeyCode::KEY_8 => "Digit8",
        KeyCode::KEY_9 => "Digit9",
        KeyCode::KEY_0 => "Digit0",
        KeyCode::KEY_GRAVE => "Backquote",
        KeyCode::KEY_LEFTBRACE => "BracketLeft",
        KeyCode::KEY_RIGHTBRACE => "BracketRight",
        KeyCode::KEY_BACKSLASH => "Backslash",
        KeyCode::KEY_CAPSLOCK => "CapsLock",
        KeyCode::KEY_LEFTMETA => "MetaLeft",
        KeyCode::KEY_RIGHTMETA => "MetaRight",
        KeyCode::KEY_SPACE => "Space",
        KeyCode::KEY_ENTER => "Enter",
        KeyCode::KEY_KPENTER => "NumpadEnter",
        KeyCode::KEY_BACKSPACE => "Backspace",
        KeyCode::KEY_DELETE => "Delete",
        KeyCode::KEY_TAB => "Tab",
        KeyCode::KEY_ESC => "Escape",
        KeyCode::KEY_LEFTSHIFT => "ShiftLeft",
        KeyCode::KEY_RIGHTSHIFT => "ShiftRight",
        KeyCode::KEY_LEFTCTRL => "ControlLeft",
        KeyCode::KEY_RIGHTCTRL => "ControlRight",
        KeyCode::KEY_LEFTALT => "AltLeft",
        KeyCode::KEY_RIGHTALT => "AltRight",
        KeyCode::KEY_COMMA => "Comma",
        KeyCode::KEY_DOT => "Period",
        KeyCode::KEY_SLASH => "Slash",
        KeyCode::KEY_SEMICOLON => "Semicolon",
        KeyCode::KEY_APOSTROPHE => "Quote",
        KeyCode::KEY_MINUS => "Minus",
        KeyCode::KEY_EQUAL => "Equal",
        KeyCode::KEY_UP => "ArrowUp",
        KeyCode::KEY_DOWN => "ArrowDown",
        KeyCode::KEY_LEFT => "ArrowLeft",
        KeyCode::KEY_RIGHT => "ArrowRight",
        KeyCode::KEY_HOME => "Home",
        KeyCode::KEY_END => "End",
        KeyCode::KEY_PAGEUP => "PageUp",
        KeyCode::KEY_PAGEDOWN => "PageDown",
        KeyCode::KEY_F1 => "F1",
        KeyCode::KEY_F2 => "F2",
        KeyCode::KEY_F3 => "F3",
        KeyCode::KEY_F4 => "F4",
        KeyCode::KEY_F5 => "F5",
        KeyCode::KEY_F6 => "F6",
        KeyCode::KEY_F7 => "F7",
        KeyCode::KEY_F8 => "F8",
        KeyCode::KEY_F9 => "F9",
        KeyCode::KEY_F10 => "F10",
        KeyCode::KEY_F11 => "F11",
        KeyCode::KEY_F12 => "F12",
        _ => return None,
    })
}

pub fn is_modifier_key(key: KeyCode) -> bool {
    matches!(
        key,
        KeyCode::KEY_LEFTCTRL
            | KeyCode::KEY_RIGHTCTRL
            | KeyCode::KEY_LEFTSHIFT
            | KeyCode::KEY_RIGHTSHIFT
            | KeyCode::KEY_LEFTALT
            | KeyCode::KEY_RIGHTALT
            | KeyCode::KEY_LEFTMETA
            | KeyCode::KEY_RIGHTMETA
            | KeyCode::KEY_CAPSLOCK
    )
}

pub fn evdev_shortcut_char(key: KeyCode) -> Option<char> {
    match key {
        KeyCode::KEY_P => Some('P'),
        KeyCode::KEY_N => Some('N'),
        KeyCode::KEY_D => Some('D'),
        KeyCode::KEY_S => Some('S'),
        KeyCode::KEY_R => Some('R'),
        KeyCode::KEY_C => Some('C'),
        KeyCode::KEY_O => Some('O'),
        _ => None,
    }
}
