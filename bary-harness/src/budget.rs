#[derive(Debug, Clone, Copy)]
pub struct FreeCap {
    pub provider: &'static str,
    pub rpm: u32,
    pub rpd: u32,
    pub tpm: u32,
    pub tpd: u32,
    pub neurons_per_day: u32,
}

/// Checked 17 Dec 2026. Groq's free plan was tightened to 10/min and 100/day
/// on gpt-oss and Qwen. OpenRouter `:free` is 20/min and 50/day until $10 of
/// credits. Cloudflare Workers AI is 300/min and 10_000 neurons/day.
pub const FREE_CAPS: &[FreeCap] = &[
    FreeCap { provider: "groq", rpm: 10, rpd: 100, tpm: 8_000, tpd: 200_000, neurons_per_day: 0 },
    FreeCap { provider: "openrouter", rpm: 20, rpd: 50, tpm: 0, tpd: 0, neurons_per_day: 0 },
    FreeCap { provider: "cloudflare", rpm: 300, rpd: 0, tpm: 0, tpd: 0, neurons_per_day: 10_000 },
];

pub fn openrouter_rpd(bought_credits: bool) -> u32 {
    if bought_credits { 1_000 } else { 50 }
}

#[derive(Debug, Clone, Copy, Default)]
pub struct Stamp {
    pub at_ms: u64,
    pub tokens: u32,
    pub neurons: f32,
}

#[derive(Debug, Clone, Default)]
pub struct Usage {
    pub requests: u32,
    pub tokens: u32,
    pub neurons: f32,
    pub stamps: Vec<Stamp>,
}

#[derive(Debug, Clone, Copy)]
pub struct Limits {
    pub rpm: u32,
    pub rpd: u32,
    pub tpm: u32,
    pub tpd: u32,
    pub neurons_per_day: f32,
}

pub fn allow(usage: &Usage, limits: Limits, est_tokens: u32, est_neurons: f32, now_ms: u64) -> Result<(), &'static str> {
    let recent = usage.stamps.iter().filter(|stamp| now_ms.saturating_sub(stamp.at_ms) < 60_000);
    let mut recent_count = 0u32;
    let mut recent_tokens = 0u32;
    for stamp in recent {
        recent_count += 1;
        recent_tokens += stamp.tokens;
    }
    if limits.rpm > 0 && recent_count >= limits.rpm {
        return Err("minute request cap");
    }
    if limits.rpd > 0 && usage.requests >= limits.rpd {
        return Err("daily request cap");
    }
    if limits.tpm > 0 && recent_tokens.saturating_add(est_tokens) > limits.tpm {
        return Err("minute token cap");
    }
    if limits.tpd > 0 && usage.tokens.saturating_add(est_tokens) > limits.tpd {
        return Err("daily token cap");
    }
    if limits.neurons_per_day > 0.0 && usage.neurons + est_neurons > limits.neurons_per_day {
        return Err("neuron cap");
    }
    Ok(())
}

pub fn record(usage: &mut Usage, tokens: u32, neurons: f32, now_ms: u64) {
    usage.requests += 1;
    usage.tokens += tokens;
    usage.neurons += neurons;
    usage.stamps.retain(|stamp| now_ms.saturating_sub(stamp.at_ms) < 60_000);
    usage.stamps.push(Stamp { at_ms: now_ms, tokens, neurons });
}

#[cfg(test)]
mod tests {
    use super::*;

    fn groq() -> Limits {
        let cap = FREE_CAPS.iter().find(|cap| cap.provider == "groq").unwrap();
        Limits { rpm: cap.rpm, rpd: cap.rpd, tpm: cap.tpm, tpd: cap.tpd, neurons_per_day: 0.0 }
    }

    #[test]
    fn renewed_groq_cap_is_the_tighter_one() {
        let cap = FREE_CAPS.iter().find(|cap| cap.provider == "groq").unwrap();
        assert_eq!(cap.rpm, 10);
        assert_eq!(cap.rpd, 100);
        assert_eq!(cap.tpd, 200_000);
        assert_eq!(openrouter_rpd(false), 50);
        assert_eq!(openrouter_rpd(true), 1_000);
    }

    #[test]
    fn rpm_stops_the_eleventh_call_inside_a_minute() {
        let mut usage = Usage::default();
        let limits = groq();
        for n in 0..10 {
            assert!(allow(&usage, limits, 100, 0.0, 1_000 + n).is_ok());
            record(&mut usage, 100, 0.0, 1_000 + n);
        }
        assert_eq!(allow(&usage, limits, 100, 0.0, 1_500).unwrap_err(), "minute request cap");
        assert!(allow(&usage, limits, 100, 0.0, 70_000).is_ok());
    }

    #[test]
    fn daily_cap_is_one_hundred() {
        let mut usage = Usage { requests: 100, ..Usage::default() };
        assert_eq!(allow(&usage, groq(), 10, 0.0, 5_000).unwrap_err(), "daily request cap");
        usage.requests = 99;
        assert!(allow(&usage, groq(), 10, 0.0, 5_000).is_ok());
    }
}
