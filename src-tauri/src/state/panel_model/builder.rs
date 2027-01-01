use serde_json::Value;

#[derive(Debug, Clone)]
pub enum MenuAction {
    ToggleTimer,
    ResetTimer,
    SkipTimer,
    SetMode(&'static str),
    ToggleShowCat,
    ToggleHideFullscreen,
    SetSize(&'static str),
    SetTheme(&'static str),
    MoveCatCorner,
    SetCoat(&'static str),
    SetAccessory(&'static str, &'static str),
    ClearAccessories,
    SetDesk(&'static str, &'static str),
    SetLength(&'static str, u32),
    ApplyPreset(u32, u32, u32),
    SavePreset,
    RemoveCustomPresets,
    ToggleSetting(&'static str),
    SetKbSound(&'static str),
    ChooseCustomKbSound,
    SetAmbientOff(&'static str),
    ToggleAmbientFocusOnly,
    AmbientAllOff,
    ToggleShortcuts,
    ToggleGuard,
    SetGuardStyle(&'static str),
    OpenEditSites,
    SetDailyGoal(u32),
    ToggleOpenAtLogin,
    OpenPermissionHelp(&'static str),
    Quit,
}

/// Constructs panel JSON items alongside their action path index table atomically
/// so section indices and registered routes cannot drift out of sync.
pub(super) struct MenuBuilder {
    items: Vec<Value>,
    actions: Vec<(Vec<usize>, MenuAction)>,
}

impl MenuBuilder {
    pub(super) fn new() -> Self {
        Self {
            items: Vec::new(),
            actions: Vec::new(),
        }
    }

    pub(super) fn push_label(&mut self, item: Value) {
        self.items.push(item);
    }

    pub(super) fn push_action(&mut self, item: Value, act: MenuAction) {
        let idx = self.items.len();
        self.actions.push((vec![idx], act));
        self.items.push(item);
    }

    pub(super) fn next_index(&self) -> usize {
        self.items.len()
    }

    pub(super) fn bind_path(&mut self, path: Vec<usize>, act: MenuAction) {
        self.actions.push((path, act));
    }

    pub(super) fn finish(self) -> (Value, Vec<(Vec<usize>, MenuAction)>) {
        (Value::Array(self.items), self.actions)
    }
}
