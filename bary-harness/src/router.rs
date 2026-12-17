#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Zone {
    Local,
    Weaver,
    Cloud,
}

#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum TempMode {
    Stabilize,
    Weave,
    Ignite,
}

#[derive(Debug, Clone, Copy)]
pub struct Profile {
    pub score: f32,
    pub is_code: bool,
    pub is_reasoning: bool,
    pub is_creative: bool,
    pub zone: Zone,
    pub temp: TempMode,
}

pub fn analyze(goal: &str, depth: usize) -> Profile {
    let lower = goal.to_lowercase();
    let questions = goal.chars().filter(|ch| *ch == '?').count();
    let signals = [
        goal.len() > 500,
        depth > 6,
        contains_any(&lower, &["analyze", "compare", "design", "architect", "explain why", "refactor"]),
        contains_any(&lower, &["implement", "write a function", "create a class"]) || has_word(&lower, "build"),
        questions > 2,
        contains_any(&lower, &["best practice", "trade-off", "pros and cons"]),
        depth > 10,
        goal.contains("```"),
    ];
    let hits = signals.iter().filter(|flag| **flag).count();
    let score = hits as f32 / signals.len() as f32;
    let is_code = contains_any(
        &lower,
        &["code", "function", "implement", "fix", "debug", "compile", "syntax", "html", "css", "component"],
    ) || goal.contains("```");
    let is_reasoning = contains_any(
        &lower,
        &["why", "explain", "analyze", "compare", "evaluate", "strategy", "design", "plan", "architecture"],
    );
    let is_creative = contains_any(
        &lower,
        &["brainstorm", "idea", "creative", "imagine", "what if", "alternative", "explore"],
    );
    let zone = if score < crate::LOCAL_CEILING {
        Zone::Local
    } else if score > crate::CLOUD_FLOOR {
        Zone::Cloud
    } else {
        Zone::Weaver
    };
    Profile {
        score,
        is_code,
        is_reasoning,
        is_creative,
        zone,
        temp: detect_temp(&lower),
    }
}

pub fn detect_temp(lower: &str) -> TempMode {
    if contains_any(lower, &["fix", "bug", "error", "compile", "exact", "specific"]) {
        TempMode::Stabilize
    } else if contains_any(lower, &["brainstorm", "idea", "creative", "explore", "what if", "imagine", "alternative"]) {
        TempMode::Ignite
    } else {
        TempMode::Weave
    }
}

/// Same weights as the bench. Cloud when the weight reaches 0.5.
pub fn weave_prefers_cloud(profile: &Profile, prefer_local_for_code: bool) -> bool {
    let mut cloud = 0.0;
    let range = crate::CLOUD_FLOOR - crate::LOCAL_CEILING;
    if range > 0.0 {
        cloud += ((profile.score - crate::LOCAL_CEILING) / range) * 0.4;
    }
    if profile.is_code && prefer_local_for_code {
        cloud -= 0.15;
    }
    if profile.is_reasoning {
        cloud += 0.15;
    }
    if profile.is_creative {
        cloud += 0.1;
    }
    cloud >= 0.5
}

fn contains_any(hay: &str, needles: &[&str]) -> bool {
    needles.iter().any(|needle| hay.contains(needle))
}

fn has_word(hay: &str, word: &str) -> bool {
    hay.split(|ch: char| !ch.is_ascii_alphanumeric()).any(|part| part == word)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_small_fix_stays_local_and_cool() {
        let profile = analyze("fix the bug in the parser", 1);
        assert_eq!(profile.zone, Zone::Local);
        assert_eq!(profile.temp, TempMode::Stabilize);
        assert!(profile.is_code);
    }

    #[test]
    fn architecture_crosses_into_cloud() {
        let goal = format!(
            "design the architecture and explain why we should refactor. compare the trade-off and the best practice? why this? why not? ```\n{}",
            "x".repeat(520)
        );
        let profile = analyze(&goal, 12);
        assert_eq!(profile.zone, Zone::Cloud);
        assert!(profile.score > crate::CLOUD_FLOOR);
    }

    #[test]
    fn code_in_the_weaver_zone_leans_local() {
        let mut profile = analyze("implement the parser", 1);
        profile.score = 0.45;
        profile.zone = Zone::Weaver;
        profile.is_code = true;
        profile.is_reasoning = false;
        assert!(!weave_prefers_cloud(&profile, true));
    }
}
