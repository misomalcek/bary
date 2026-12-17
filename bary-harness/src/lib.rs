//! Policy core shared with the Bary bench.
//! Routing zones, the free-tier governor, weighted ghost memory, and the reflex cap.
//! No network and no filesystem — the bench applies these decisions.

mod budget;
mod ghost;
mod reflex;
mod router;

pub use budget::{allow, openrouter_rpd, record, Usage, FREE_CAPS};
pub use ghost::{weighted_context, GhostEntry, GhostKind};
pub use reflex::{next_reflex, Reflex};
pub use router::{analyze, weave_prefers_cloud, Profile, TempMode, Zone};

pub const LOCAL_CEILING: f32 = 0.25;
pub const CLOUD_FLOOR: f32 = 0.65;
