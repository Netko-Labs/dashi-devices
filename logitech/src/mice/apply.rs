//! Sending the saved settings to a connected mouse: each one set, and only
//! those; the buttons with an action diverted (the gesture button with its
//! movement, so the pointer stays put while it is held) and the thumb wheel
//! once it is given one, the others left to the mouse. A failed write is logged and the rest still go.

use std::collections::BTreeSet;

use super::caps::{ThumbWheel, Wheel};
use super::device::Mouse;
use super::features::{
    Feature, REPORT_DIVERT, REPORT_DIVERT_VALID, REPORT_RAW_XY, REPORT_RAW_XY_VALID, WHEEL_TO_HIDPP,
};
use super::session::{HidppError, Session};
use super::settings::MouseSettings;

/// What Dashi diverted on one mouse: the controls, which of them send movement, and the thumb wheel.
#[derive(Clone, Debug, Default, PartialEq, Eq)]
pub(crate) struct Diverted {
    pub(crate) buttons: BTreeSet<u16>,
    pub(crate) raw_xy: BTreeSet<u16>,
    pub(crate) thumb_wheel: bool,
}

fn log(name: &str, what: &str, result: Result<[u8; 16], HidppError>) {
    if let Err(error) = result {
        eprintln!("dashi-logitech: {name}: {what} not set: {error:?}");
    }
}

/// Send `settings` to `mouse`; returns what is diverted now.
pub(crate) fn apply(
    session: &mut Session,
    mouse: &mut Mouse,
    settings: &MouseSettings,
    was: &Diverted,
) -> Diverted {
    let name = mouse.name.clone();
    if let Some(dpi) = settings.dpi
        && mouse.caps.dpi.is_some()
    {
        let [hi, lo] = dpi.to_be_bytes();
        let result = mouse.call(session, Feature::Dpi, 3, &[0, hi, lo]);
        if result.is_ok()
            && let Some(caps) = mouse.caps.dpi.as_mut()
        {
            caps.value = dpi;
        }
        log(&name, "DPI", result);
    }
    apply_wheel(session, mouse, settings);
    let thumb_wheel = apply_thumb_wheel(session, mouse, settings, was.thumb_wheel);
    Diverted {
        thumb_wheel,
        ..apply_buttons(session, mouse, settings, was)
    }
}

/// The thumb wheel's direction and who hears it; returns whether it is diverted now.
fn apply_thumb_wheel(
    session: &mut Session,
    mouse: &mut Mouse,
    settings: &MouseSettings,
    was: bool,
) -> bool {
    let Some(wheel) = mouse.caps.thumb_wheel else {
        return false;
    };
    let divert = settings.roll().is_some();
    if !divert && !was && settings.invert_thumb_wheel.is_none() {
        return false; // the mouse's own, and never touched by Dashi
    }
    let inverted = settings.invert_thumb_wheel.unwrap_or(wheel.inverted);
    let params = [u8::from(divert), u8::from(inverted), 0];
    let result = mouse.call(session, Feature::ThumbWheel, 2, &params);
    let ok = result.is_ok();
    if ok {
        mouse.caps.thumb_wheel = Some(ThumbWheel { inverted, ..wheel });
    }
    log(&mouse.name, "the thumb wheel", result);
    if ok { divert } else { was }
}

/// SmartShift, the ratchet, and the wheel's resolution and direction.
fn apply_wheel(session: &mut Session, mouse: &mut Mouse, settings: &MouseSettings) {
    let name = mouse.name.clone();
    if let Some(shift) = mouse.caps.smart_shift
        && (settings.smart_shift.is_some() || settings.free_spin.is_some())
    {
        // 0 in a field leaves it as it is.
        let mode = settings
            .free_spin
            .map_or(0, |free| if free { 1 } else { 2 });
        let threshold = settings
            .smart_shift
            .map_or(0, |n| if n == 0 { 0xFF } else { n });
        let (feature, function) = if shift.enhanced {
            (Feature::SmartShiftEnhanced, 2)
        } else {
            (Feature::SmartShift, 1)
        };
        let result = mouse.call(session, feature, function, &[mode, threshold, 0]);
        if result.is_ok()
            && let Some(caps) = mouse.caps.smart_shift.as_mut()
        {
            caps.free_spin = settings.free_spin.unwrap_or(caps.free_spin);
            caps.threshold = if threshold == 0 {
                caps.threshold
            } else {
                threshold
            };
        }
        log(&name, "SmartShift", result);
    }
    if let Some(wheel) = mouse.caps.wheel
        && (settings.hi_res_scroll.is_some() || settings.invert_scroll.is_some())
    {
        let mut byte = wheel.mode[0] & !WHEEL_TO_HIDPP;
        let mut set = |bit: u8, on: Option<bool>| match on {
            Some(true) => byte |= bit,
            Some(false) => byte &= !bit,
            None => {}
        };
        set(Wheel::HI_RES, settings.hi_res_scroll);
        set(Wheel::INVERT, settings.invert_scroll);
        let mode = [byte, wheel.mode[1], wheel.mode[2]];
        let result = mouse.call(session, Feature::HiResWheel, 2, &mode);
        if result.is_ok() {
            mouse.caps.wheel = Some(Wheel { mode });
        }
        log(&name, "the wheel", result);
    }
}

fn apply_buttons(
    session: &mut Session,
    mouse: &Mouse,
    settings: &MouseSettings,
    was: &Diverted,
) -> Diverted {
    let mut now = Diverted::default();
    for control in mouse.caps.controls.iter().filter(|c| c.settable()) {
        let action = settings.action(control.cid);
        let divert = action != "native";
        let raw = divert && action == "overview" && control.raw_xy;
        let had = was.buttons.contains(&control.cid);
        let had_raw = was.raw_xy.contains(&control.cid);
        if !divert && !had {
            continue; // the mouse's own, and never touched by Dashi
        }
        let mut flags = REPORT_DIVERT_VALID | if divert { REPORT_DIVERT } else { 0 };
        if raw || had_raw {
            flags |= REPORT_RAW_XY_VALID | if raw { REPORT_RAW_XY } else { 0 };
        }
        let [hi, lo] = control.cid.to_be_bytes();
        let result = mouse.call(session, Feature::Controls, 3, &[hi, lo, flags, 0, 0]);
        let ok = result.is_ok();
        log(&mouse.name, &format!("control {:x}", control.cid), result);
        if (ok && divert) || (!ok && had) {
            now.buttons.insert(control.cid);
        }
        if (ok && raw) || (!ok && had_raw) {
            now.raw_xy.insert(control.cid);
        }
    }
    now
}

/// Give every button Dashi diverted, and the thumb wheel, back to the mouse (Dashi stops driving it).
pub(crate) fn release(session: &mut Session, mouse: &Mouse, was: &Diverted) {
    for cid in &was.buttons {
        let mut flags = REPORT_DIVERT_VALID;
        if was.raw_xy.contains(cid) {
            flags |= REPORT_RAW_XY_VALID;
        }
        let [hi, lo] = cid.to_be_bytes();
        log(
            &mouse.name,
            &format!("control {cid:x} given back"),
            mouse.call(session, Feature::Controls, 3, &[hi, lo, flags, 0, 0]),
        );
    }
    if let (true, Some(wheel)) = (was.thumb_wheel, mouse.caps.thumb_wheel) {
        let params = [0, u8::from(wheel.inverted), 0];
        log(
            &mouse.name,
            "the thumb wheel given back",
            mouse.call(session, Feature::ThumbWheel, 2, &params),
        );
    }
}
