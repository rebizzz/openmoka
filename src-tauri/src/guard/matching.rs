const BROWSER_APP_TOKENS: &[&str] = &[
    "brave",
    "chrome",
    "chromium",
    "firefox",
    "zen",
    "librewolf",
    "vivaldi",
    "msedge",
    "edge",
    "safari",
    "arc",
    "opera",
    "thorium",
    "floorp",
    "waterfox",
    "helium",
];

const BROWSER_TITLE_SUFFIXES: &[&str] = &[
    " - brave",
    " - google chrome",
    " - chromium",
    " - mozilla firefox",
    " - firefox",
    " - zen browser",
    " - zen",
    " - librewolf",
    " - vivaldi",
    " - microsoft edge",
    " - edge",
    " - safari",
    " - arc",
    " - opera",
];

fn is_browser_identity(app_l: &str, title_l: &str) -> bool {
    if app_l.is_empty() || app_l == title_l {
        return BROWSER_TITLE_SUFFIXES.iter().any(|s| title_l.ends_with(s));
    }
    app_l
        .split(|c: char| !c.is_ascii_alphanumeric())
        .filter(|t| !t.is_empty())
        .any(|tok| BROWSER_APP_TOKENS.contains(&tok))
}

fn contains_token(haystack: &str, needle: &str) -> bool {
    if needle.is_empty() {
        return false;
    }
    for (idx, _) in haystack.match_indices(needle) {
        let before_ok = haystack[..idx]
            .chars()
            .next_back()
            .map(|c| !c.is_ascii_alphanumeric())
            .unwrap_or(true);
        let after_ok = haystack[idx + needle.len()..]
            .chars()
            .next()
            .map(|c| !c.is_ascii_alphanumeric())
            .unwrap_or(true);
        if before_ok && after_ok {
            return true;
        }
    }
    false
}

fn normalized_host(raw: &str) -> String {
    let mut s = raw.trim().to_lowercase();
    if let Some((_, rest)) = s.split_once("://") {
        s = rest.to_string();
    }
    let s = s.split(['/', '?', '#']).next().unwrap_or("").to_string();
    let s = s.split('@').next_back().unwrap_or(&s).to_string();
    let s = s.split(':').next().unwrap_or(&s).to_string();
    s.strip_prefix("www.").unwrap_or(&s).to_string()
}

fn site_stem(host: &str) -> Option<&str> {
    let parts: Vec<&str> = host.split('.').filter(|p| !p.is_empty()).collect();
    if parts.len() < 2 {
        return None;
    }
    let mut idx = parts.len() - 2;
    if parts.len() >= 3
        && matches!(parts[parts.len() - 1], "uk" | "au" | "nz" | "jp" | "br")
        && matches!(parts[idx], "co" | "com" | "net" | "org" | "ac" | "gov")
    {
        idx = parts.len() - 3;
    }
    let stem = parts[idx];
    (stem.len() >= 3).then_some(stem)
}

pub fn matches_distraction(app_id: &str, title: &str, sites: &[String]) -> bool {
    let app_l = app_id.to_lowercase();
    let title_l = title.to_lowercase();
    if !is_browser_identity(&app_l, &title_l) {
        return false;
    }
    for site in sites {
        let host = normalized_host(site);
        if host.is_empty() {
            continue;
        }
        if contains_token(&title_l, &host) {
            return true;
        }
        if let Some(stem) = site_stem(&host)
            && contains_token(&title_l, stem)
        {
            return true;
        }
        if host == "x.com"
            && (title_l.contains(" / x")
                || title_l.contains("on x:")
                || title_l.starts_with("x / ")
                || title_l == "x")
        {
            return true;
        }
    }
    false
}

#[cfg(test)]
mod tests {
    use super::matches_distraction;

    #[test]
    fn guard_normalizes_custom_sites_and_matches_registrable_labels() {
        let sites = vec!["https://www.youtube.com/feed".into()];
        assert!(matches_distraction(
            "chrome",
            "Cats - YouTube - Google Chrome",
            &sites
        ));
        let yn = vec!["news.ycombinator.com".into()];
        assert!(matches_distraction(
            "brave-browser",
            "News - ycombinator - Brave",
            &yn
        ));
        assert!(!matches_distraction(
            "chrome",
            "Google News - Google Chrome",
            &yn
        ));
    }

    #[test]
    fn guard_does_not_false_positive_on_substrings_or_non_browsers() {
        let sites = vec!["youtube.com".into(), "x.com".into(), "reddit.com".into()];
        assert!(!matches_distraction(
            "firefox",
            "Rust Documentation - Mozilla Firefox",
            &sites
        ));
        assert!(!matches_distraction(
            "code",
            "Knowledge Base (edge) - youtube-notes.md",
            &sites
        ));
        assert!(!matches_distraction(
            "nvim",
            "Binary Search - reddit parser",
            &sites
        ));
        assert!(!matches_distraction(
            "chrome",
            "Accredited Institutions - Google Chrome",
            &sites
        ));
        assert!(matches_distraction(
            "firefox",
            "Home / X - Mozilla Firefox",
            &sites
        ));
        assert!(matches_distraction(
            "brave-browser",
            "Funny Cats - YouTube - Brave",
            &sites
        ));
        assert!(!matches_distraction("kitty", "youtube.com - vim", &sites));
        // Short browser-token words embedded in a title must never identify a browser.
        assert!(!matches_distraction(
            "search",
            "Search results - YouTube",
            &sites
        ));
        assert!(!matches_distraction(
            "knowledge",
            "Knowledge base - YouTube",
            &sites
        ));
        assert!(!matches_distraction(
            "research on youtube api.py",
            "research on youtube api.py",
            &sites
        ));
        // Process/class identities on Windows and Linux are matched by token.
        assert!(matches_distraction(
            "chrome.exe chrome_widgetwin_1",
            "Cats - YouTube - Google Chrome",
            &sites
        ));
        assert!(matches_distraction(
            "msedge.exe chromiumwidgetwin_1",
            "Reddit - Microsoft Edge",
            &sites
        ));
        assert!(matches_distraction(
            "mozilla firefox",
            "Home - YouTube",
            &sites
        ));
    }
}
