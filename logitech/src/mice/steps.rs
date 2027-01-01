//! What Dashi counts out itself: the thumb wheel's rotation, one action for
//! each step of it, and the DPIs a button steps through. Names as in
//! dashiOS's docs/hardware.md, "Mice".

/// The thumb wheel given something other than scrolling.
#[derive(Debug, PartialEq, Eq)]
pub(crate) struct Roll {
    pub(crate) name: &'static str,
    /// Steps in a whole turn: fewer where each one does more.
    per_turn: u16,
    pub(crate) forward: &'static str,
    pub(crate) back: &'static str,
}

/// The wheel's own: sideways scrolling, sent by the mouse.
pub(crate) const SCROLL: &str = "scroll";

const ROLLS: [Roll; 4] = [
    Roll {
        name: "desktops",
        per_turn: 5,
        forward: "desktop-next",
        back: "desktop-previous",
    },
    Roll {
        name: "volume",
        per_turn: 20,
        forward: "volume-up",
        back: "volume-down",
    },
    Roll {
        name: "zoom",
        per_turn: 10,
        forward: "shortcut:ctrl+equal",
        back: "shortcut:ctrl+minus",
    },
    Roll {
        name: "tabs",
        per_turn: 10,
        forward: "shortcut:ctrl+Tab",
        back: "shortcut:ctrl+shift+Tab",
    },
];

pub(crate) fn roll(name: &str) -> Option<&'static Roll> {
    ROLLS.iter().find(|roll| roll.name == name)
}

/// A valid thumb wheel action, or why not.
pub(crate) fn check_roll(name: &str) -> Result<(), String> {
    if name == SCROLL || roll(name).is_some() {
        return Ok(());
    }
    let names: Vec<&str> = ROLLS.iter().map(|roll| roll.name).collect();
    Err(format!(
        "“{name}” is not something the thumb wheel does ({SCROLL}, {})",
        names.join(", ")
    ))
}

/// The most steps one report may make: a wild value from the device must not
/// become thousands of key presses.
const MOST_STEPS: i32 = 5;

/// Rotation not yet worth a step.
#[derive(Debug, Default)]
pub(crate) struct Turned(i32);

impl Turned {
    /// Add `by` increments (`turn` of them make a whole turn) and take the
    /// steps they complete: forward above 0, back below. Turning round starts over.
    pub(crate) fn take(&mut self, by: i32, turn: u16, roll: &Roll) -> i32 {
        let step = i32::from((turn / roll.per_turn).max(1));
        if self.0.signum() == -by.signum() {
            self.0 = 0;
        }
        self.0 = self.0.saturating_add(by);
        let steps = self.0 / step;
        self.0 %= step;
        steps.clamp(-MOST_STEPS, MOST_STEPS)
    }
}

/// A button that steps the speed: `speed-next:400,1000,2400`.
pub(crate) const SPEED_NEXT: &str = "speed-next:";

/// The DPIs of a `speed-next:` action, or None when it isn't a valid one.
pub(crate) fn speeds(action: &str) -> Option<Vec<u16>> {
    let dpis = action
        .strip_prefix(SPEED_NEXT)?
        .split(',')
        .map(|part| {
            let plain = !part.starts_with('0') && part.bytes().all(|b| b.is_ascii_digit());
            plain.then(|| part.parse().ok()).flatten()
        })
        .collect::<Option<Vec<u16>>>()?;
    (2..=8).contains(&dpis.len()).then_some(dpis)
}

/// The next speed up from `now`, else the lowest.
pub(crate) fn next_speed(speeds: &[u16], now: u16) -> Option<u16> {
    let above = speeds.iter().filter(|dpi| **dpi > now).min();
    above.or_else(|| speeds.iter().min()).copied()
}
