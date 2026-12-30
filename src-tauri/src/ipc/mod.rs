pub mod panel;
pub mod pc;
pub mod walk;

pub use panel::handle_panel_message;
pub use pc::handle_pc_message;
pub use walk::handle_walk_message;

#[cfg(test)]
mod tests {
    use super::panel::parse_strict_path;
    use super::pc::PcMessage;
    use super::walk::WalkMessage;
    use serde_json::json;

    #[test]
    fn pc_message_contract_deserializes_frontend_payloads() {
        for payload in [
            json!({"type": "state", "time": "24:59", "mode": "focus", "running": true, "fresh": false}),
            json!({"type": "save", "key": "pc-settings", "value": "{}"}),
            json!({"type": "keyboardSound"}),
            json!({"type": "openPanel", "focus": "todo"}),
            json!({"type": "through", "on": true}),
            json!({"type": "drag", "on": true}),
            json!({"type": "dragDelta", "dx": 5, "dy": -3}),
            json!({"type": "expand"}),
            json!({"type": "compact"}),
            json!({"type": "walkKit", "kit": {"coat": "black"}}),
            json!({"type": "typing", "on": true}),
            json!({"type": "pointerLocal", "x": 12.5, "y": 40.0, "over": true}),
        ] {
            serde_json::from_value::<PcMessage>(payload).expect("valid pc_message contract");
        }
        assert!(serde_json::from_value::<PcMessage>(json!({"type": "unknown"})).is_err());
    }

    #[test]
    fn walk_message_contract_deserializes_expected_variants() {
        for t in ["left", "hit", "back", "done"] {
            serde_json::from_value::<WalkMessage>(json!({"type": t})).expect("valid walk_message");
        }
        assert!(serde_json::from_value::<WalkMessage>(json!({"type": "invalid"})).is_err());
    }

    #[test]
    fn panel_path_parser_rejects_malformed_or_non_integer_arrays() {
        assert_eq!(
            parse_strict_path(&json!([1, 2])).expect("valid path"),
            vec![1, 2]
        );
        assert!(parse_strict_path(&json!([1, "x", 2])).is_err());
        assert!(parse_strict_path(&json!([])).is_err());
        assert!(parse_strict_path(&json!([1, 2, 3, 4, 5, 6, 7])).is_err());
    }
}
