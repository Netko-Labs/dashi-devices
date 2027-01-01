//! A node's events: a diverted button pressed, held with movement, or let
//! go, and the diverted thumb wheel's steps, passed on to the driving
//! session; a button that steps the speed; a mouse waking, connecting or
//! leaving; the battery. Nothing but what a diverted control did is passed on.

use serde_json::json;

use super::Worker;
use crate::mice::caps::Battery;
use crate::mice::engine::Inner;
use crate::mice::events::{self, Event};
use crate::mice::features::Feature;
use crate::mice::report::Report;
use crate::mice::settings::{MouseSettings, control_key};
use crate::mice::steps;

impl Worker<'_> {
    pub(super) fn event(&mut self, report: &Report) {
        if let Some(Event::Link { device, online }) = events::link(report) {
            return self.link(device, online);
        }
        let device = report.device;
        let Some(event) = self
            .mice
            .get(&device)
            .and_then(|l| l.mouse.as_ref())
            .and_then(|m| events::decode(m, report))
        else {
            return;
        };
        match event {
            Event::Held(now) => self.held(device, now),
            Event::Moved { dx, dy } => self.moved(device, dx, dy),
            Event::Rolled(rotation) => self.rolled(device, rotation),
            Event::Reconfigure => {
                let key = self
                    .mice
                    .get(&device)
                    .map(|l| l.key.clone())
                    .unwrap_or_default();
                self.connect(device, key);
            }
            Event::Battery { unified, reply } => {
                if let Some(mouse) = self.mice.get_mut(&device).and_then(|l| l.mouse.as_mut()) {
                    mouse.caps.battery = Some(if unified {
                        Battery::unified(&reply)
                    } else {
                        Battery::legacy(&reply)
                    });
                }
                self.publish(device);
            }
            Event::Link { .. } => {}
        }
    }

    /// A receiver's device came or went: connect it (it woke), or let its buttons go up.
    fn link(&mut self, device: u8, online: bool) {
        let Some(key) = self.mice.get(&device).map(|l| l.key.clone()) else {
            return;
        };
        if online {
            return self.connect(device, key);
        }
        self.held(device, Vec::new());
        if let Some(live) = self.mice.get_mut(&device) {
            live.mouse = None;
            live.silent = true;
        }
        self.publish(device);
    }

    fn held(&mut self, device: u8, now: Vec<u16>) {
        let Some(live) = self.mice.get_mut(&device) else {
            return;
        };
        let changes = events::presses(&live.held, &now);
        live.held = now;
        for (cid, down) in changes {
            self.send(device, cid, if down { "down" } else { "up" }, 0, 0);
        }
    }

    fn moved(&mut self, device: u8, dx: i16, dy: i16) {
        let Some(live) = self.mice.get(&device) else {
            return;
        };
        let Some(cid) = live
            .held
            .iter()
            .copied()
            .find(|cid| live.diverted.raw_xy.contains(cid))
        else {
            return;
        };
        self.send(device, cid, "move", dx, dy);
    }

    /// The thumb wheel's rotation as steps, each one a press of its direction's action.
    fn rolled(&mut self, device: u8, rotation: i16) {
        let Some(live) = self.mice.get_mut(&device) else {
            return;
        };
        let wheel = live.mouse.as_ref().and_then(|m| m.caps.thumb_wheel);
        let roll = saved(self.inner, &live.key).roll();
        let (true, Some(wheel), Some(roll)) = (live.diverted.thumb_wheel, wheel, roll) else {
            return;
        };
        let steps = live.turned.take(wheel.forward(rotation), wheel.turn, roll);
        let action = if steps > 0 { roll.forward } else { roll.back };
        for _ in 0..steps.unsigned_abs() {
            self.tell(device, Feature::ThumbWheel.id(), action, "down", 0, 0);
        }
    }

    /// What a diverted button did, and nothing else.
    fn send(&self, device: u8, cid: u16, phase: &str, dx: i16, dy: i16) {
        let Some(live) = self.mice.get(&device) else {
            return;
        };
        if !live.diverted.buttons.contains(&cid) {
            return;
        }
        let settings = saved(self.inner, &live.key);
        let action = settings.action(cid);
        match steps::speeds(action) {
            Some(speeds) if phase == "down" => self.next_speed(device, &settings, &speeds),
            Some(_) => {}
            None => self.tell(device, cid, action, phase, dx, dy),
        }
    }

    /// Set the speed after the present one, as `Set` would: saved, sent, and said in `Changed`.
    fn next_speed(&self, device: u8, settings: &MouseSettings, speeds: &[u16]) {
        let Some(live) = self.mice.get(&device) else {
            return;
        };
        let Some(dpi) = live.mouse.as_ref().and_then(|m| m.caps.dpi.as_ref()) else {
            return;
        };
        let offered: Vec<u16> = speeds
            .iter()
            .map(|speed| dpi.nearest(i64::from(*speed)))
            .collect();
        let next = steps::next_speed(&offered, settings.dpi.unwrap_or(dpi.value));
        let set = self.inner.change(&live.key, |settings| {
            settings.dpi = next;
            Ok(())
        });
        if let Err(error) = set {
            eprintln!("dashi-logitech: {}: the next speed: {error}", live.key);
        }
    }

    fn tell(&self, device: u8, control: u16, action: &str, phase: &str, dx: i16, dy: i16) {
        let Some(live) = self.mice.get(&device) else {
            return;
        };
        let dpi = live
            .mouse
            .as_ref()
            .and_then(|m| m.caps.dpi.as_ref())
            .map(|d| d.value);
        self.inner.button(&json!({
            "mouse": live.key,
            "control": control_key(control),
            "action": action,
            "phase": phase,
            "dx": dx,
            "dy": dy,
            "dpi": dpi,
        }));
    }
}

fn saved(inner: &Inner, key: &str) -> MouseSettings {
    inner.state().settings.get(key).cloned().unwrap_or_default()
}
