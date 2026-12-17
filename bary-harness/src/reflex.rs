#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Reflex {
    Proceed,
    Nudge,
    Stop,
}

/// Empty replies get one nudge. A third tool error, or a second empty reply, stops
/// the loop so a 100-request day is not spent spinning.
pub fn next_reflex(action_count: usize, already_nudged: bool, consecutive_errors: u32) -> Reflex {
    if consecutive_errors >= 3 {
        return Reflex::Stop;
    }
    if action_count == 0 && !already_nudged {
        return Reflex::Nudge;
    }
    if action_count == 0 && already_nudged {
        return Reflex::Stop;
    }
    Reflex::Proceed
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn one_nudge_then_stop() {
        assert_eq!(next_reflex(0, false, 0), Reflex::Nudge);
        assert_eq!(next_reflex(0, true, 0), Reflex::Stop);
        assert_eq!(next_reflex(2, true, 0), Reflex::Proceed);
        assert_eq!(next_reflex(1, false, 3), Reflex::Stop);
    }
}
