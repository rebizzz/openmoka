use serde::{Deserialize, Serialize};
use std::collections::HashMap;

pub const THEMES: &[(&str, &str)] = &[
    ("paper", "Paper"),
    ("midnight", "Midnight"),
    ("ocean", "Ocean"),
];

pub const COATS: &[(&str, &str)] = &[
    ("black", "Black"),
    ("tuxedo", "Tuxedo"),
    ("ginger", "Ginger"),
    ("tabby", "Grey tabby"),
    ("white", "White"),
    ("siamese", "Siamese"),
    ("blue", "Russian Blue"),
    ("calico", "Calico"),
    ("tortoiseshell", "Tortoiseshell"),
    ("longhair", "Fluffy longhair"),
];

pub const HEADWEAR: &[(&str, &str)] = &[
    ("", "None"),
    ("beret", "Berry beret"),
    ("flower", "Daisy clip"),
    ("crown", "Honey crown"),
    ("tophat", "Tiny top hat"),
    ("beanie", "Cable-knit beanie"),
    ("bucket", "Bucket hat"),
    ("chef", "Chef hat"),
    ("sunhat", "Straw sunhat"),
];

pub const EYEWEAR: &[(&str, &str)] = &[
    ("", "None"),
    ("glasses", "Round glasses"),
    ("square", "Tortoiseshell frames"),
    ("shades", "Ink sunglasses"),
    ("catseye", "Cherry cat-eyes"),
    ("hexframes", "Lilac hex frames"),
    ("monocle", "Brass monocle"),
    ("goggles", "Aviator goggles"),
    ("eyepatch", "Pirate eyepatch"),
];

pub const NECKWEAR: &[(&str, &str)] = &[
    ("", "None"),
    ("bow", "Rose bow"),
    ("bandana", "Denim bandana"),
    ("scarf", "Striped scarf"),
    ("bell", "Bell collar"),
    ("tie", "Pinstripe tie"),
    ("pearls", "Pearl necklace"),
    ("moon", "Crescent pendant"),
    ("sailor", "Sailor collar"),
];

pub const KB_STYLES: &[(&str, &str)] = &[
    ("classic", "Classic"),
    ("snow", "Snow"),
    ("sakura", "Sakura"),
    ("matcha", "Matcha"),
    ("ocean", "Ocean"),
    ("retro", "Retro"),
    ("carbon", "Carbon"),
    ("lavender", "Lavender"),
];

pub const MOUSE_STYLES: &[(&str, &str)] = &[
    ("classic", "Classic"),
    ("black", "Black"),
    ("pink", "Pink"),
    ("mint", "Mint"),
    ("blue", "Blue"),
    ("lilac", "Lilac"),
    ("navy", "Navy"),
    ("peach", "Peach"),
];

pub const CLOCK_STYLES: &[(&str, &str)] = &[
    ("classic", "Classic"),
    ("ocean", "Ocean"),
    ("alarm", "Alarm clock"),
    ("wood", "Wooden"),
    ("night", "Night"),
    ("mint", "Mint"),
    ("lavender", "Lavender"),
    ("cat", "Cat ears"),
];

pub const AMBIENT_GROUPS: &[(&str, &[(&str, &str)])] = &[
    (
        "Nature",
        &[
            ("rain", "Rain"),
            ("thunder", "Thunder"),
            ("ocean", "Ocean waves"),
            ("birds", "Birdsong"),
            ("grass", "Grassland"),
            ("paddy", "Paddy field"),
            ("stream", "Stream"),
            ("fire", "Fireplace"),
        ],
    ),
    (
        "Noise",
        &[("white", "White noise"), ("brown", "Brown noise")],
    ),
];

pub const DEFAULT_GUARD_SITES: &[&str] = &[
    "youtube.com",
    "instagram.com",
    "tiktok.com",
    "reddit.com",
    "x.com",
    "twitter.com",
    "facebook.com",
    "twitch.tv",
];

fn default_live_total() -> u32 {
    25 * 60
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LiveCatState {
    pub time: String,
    pub mode: String,
    pub running: bool,
    pub fresh: bool,
    #[serde(default = "default_live_total")]
    pub total: u32,
}

impl Default for LiveCatState {
    fn default() -> Self {
        Self {
            time: "25:00".into(),
            mode: "focus".into(),
            running: false,
            fresh: true,
            total: default_live_total(),
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(default)]
pub struct DesktopConfig {
    pub show_cat: bool,
    pub hide_fullscreen: bool,
    pub shortcuts: bool,
    pub open_at_login: bool,
    pub daily_goal: u32,
    pub kb_sound: String,
    pub custom_sound_path: Option<String>,
    pub ambient_levels: HashMap<String, u32>,
    pub ambient_focus_only: bool,
    pub guard_enabled: bool,
    pub guard_style: String,
    pub guard_sites: Vec<String>,
    pub custom_presets: Vec<(String, u32, u32, u32)>,
    pub cat_margin_right: i32,
    pub cat_margin_bottom: i32,
    pub cat_monitor: Option<String>,
    pub onboarded: bool,
}

impl Default for DesktopConfig {
    fn default() -> Self {
        Self {
            show_cat: true,
            hide_fullscreen: true,
            shortcuts: true,
            open_at_login: false,
            daily_goal: 4,
            kb_sound: "classic".into(),
            custom_sound_path: None,
            ambient_levels: HashMap::new(),
            ambient_focus_only: false,
            guard_enabled: true,
            guard_style: "warn".into(),
            guard_sites: DEFAULT_GUARD_SITES.iter().map(|s| s.to_string()).collect(),
            custom_presets: Vec::new(),
            cat_margin_right: 24,
            cat_margin_bottom: 24,
            cat_monitor: None,
            onboarded: false,
        }
    }
}

pub fn cat_window_dims(size: &str) -> (f64, f64) {
    match size {
        "small" => (192.0, 189.0),
        "large" => (300.0, 295.0),
        _ => (240.0, 236.0),
    }
}

#[cfg(test)]
mod tests {
    use super::cat_window_dims;

    #[test]
    fn window_dims_match_scales() {
        assert_eq!(cat_window_dims("small"), (192.0, 189.0));
        assert_eq!(cat_window_dims("medium"), (240.0, 236.0));
        assert_eq!(cat_window_dims("large"), (300.0, 295.0));
    }
}
