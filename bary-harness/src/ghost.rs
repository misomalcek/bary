#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum GhostKind {
    Decision,
    Failure,
    Emergence,
    Preference,
    Success,
    Project,
}

#[derive(Debug, Clone)]
pub struct GhostEntry {
    pub kind: GhostKind,
    pub content: String,
}

impl GhostKind {
    fn critical(self) -> bool {
        matches!(self, GhostKind::Decision | GhostKind::Failure | GhostKind::Emergence)
    }

    fn label(self) -> &'static str {
        match self {
            GhostKind::Decision => "decision",
            GhostKind::Failure => "failure",
            GhostKind::Emergence => "emergence",
            GhostKind::Preference => "preference",
            GhostKind::Success => "success",
            GhostKind::Project => "project",
        }
    }
}

/// Decisions, failures, and emergence never decay. Everything else is the last 15.
pub fn weighted_context(entries: &[GhostEntry], max_chars: usize) -> String {
    let mut out = String::from("Project memory:\n");
    let mut push = |entry: &GhostEntry| -> bool {
        let line = format!("- {}: {}\n", entry.kind.label(), entry.content.trim());
        if out.len() + line.len() > max_chars {
            return false;
        }
        out.push_str(&line);
        true
    };
    for entry in entries.iter().filter(|entry| entry.kind.critical()) {
        if !push(entry) {
            break;
        }
    }
    let rest: Vec<&GhostEntry> = entries.iter().filter(|entry| !entry.kind.critical()).collect();
    let start = rest.len().saturating_sub(15);
    for entry in &rest[start..] {
        if !push(entry) {
            break;
        }
    }
    out.trim().to_string()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn decisions_survive_a_flood_of_preferences() {
        let mut entries = vec![GhostEntry {
            kind: GhostKind::Decision,
            content: "Keep the palette warm and copper.".into(),
        }];
        for n in 0..30 {
            entries.push(GhostEntry {
                kind: GhostKind::Preference,
                content: format!("noise {n} {}", "word ".repeat(8)),
            });
        }
        let text = weighted_context(&entries, 180);
        assert!(text.contains("decision: Keep the palette warm and copper."));
        assert!(text.len() <= 180);
    }
}
