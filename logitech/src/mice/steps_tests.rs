//! The thumb wheel given something to do, and the button that steps the
//! speed, through the fake 3S.

use super::engine_tests::{Rig, online, rig, until};
use super::settings::{self, Input, MouseSettings};
use super::steps::{Turned, next_speed, roll, speeds};
use std::time::Duration;

const MOUSE: &str = "046d:b034";

/// The thumb wheel turned by `rotation` increments (0x2150 is at index 0x10 on the 3S).
fn turn(rig: &Rig, rotation: i16) {
    let [hi, lo] = rotation.to_be_bytes();
    rig.fake.send(&[0x11, 0xFF, 0x10, 0x00, hi, lo]);
}

fn actions(rig: &Rig) -> Vec<String> {
    let heard = rig.buttons.lock().unwrap();
    heard
        .iter()
        .map(|(_, e)| e["action"].as_str().unwrap().to_owned())
        .collect()
}

fn driven() -> Rig {
    let rig = rig(false);
    rig.mice.drive(":1.42", "").unwrap();
    until(|| online(&rig));
    rig
}

fn give(rig: &Rig, name: &str) {
    let values = [("thumbWheel".to_owned(), Input::Text(name.to_owned()))];
    rig.mice.set(MOUSE, &values).unwrap();
}

#[test]
fn the_thumb_wheel_scrolls_until_it_is_given_something_and_is_given_back() {
    let rig = driven();
    assert_eq!(rig.mice.json()["mice"][0]["thumbWheel"], "scroll");
    assert_eq!(rig.fake.state().thumb_diverted, 0);
    give(&rig, "volume");
    until(|| rig.fake.state().thumb_diverted == 1);
    assert_eq!(rig.mice.json()["mice"][0]["thumbWheel"], "volume");
    // A twentieth of a turn forward, the same in two halves, then back.
    turn(&rig, 6);
    turn(&rig, 3);
    turn(&rig, 3);
    turn(&rig, -6);
    until(|| actions(&rig).len() == 3);
    assert_eq!(actions(&rig), ["volume-up", "volume-up", "volume-down"]);
    {
        let heard = rig.buttons.lock().unwrap();
        let (owner, event) = &heard[0];
        assert_eq!(
            (owner.as_str(), &event["control"]),
            (":1.42", &"2150".into())
        );
        assert_eq!(event["phase"], "down");
    }
    give(&rig, "scroll");
    until(|| rig.fake.state().thumb_diverted == 0);
}

#[test]
fn a_service_that_stops_leaves_the_thumb_wheel_scrolling() {
    let rig = driven();
    let reverse = [("invertThumbWheel".to_owned(), Input::Bool(true))];
    rig.mice.set(MOUSE, &reverse).unwrap();
    give(&rig, "tabs");
    until(|| rig.fake.state().thumb_diverted == 1);
    assert!(rig.mice.leave(Duration::from_secs(1)));
    let state = rig.fake.state();
    assert_eq!((state.thumb_diverted, state.thumb), (0, 1));
}

#[test]
fn rotation_becomes_steps_and_turning_round_starts_over() {
    let desktops = roll("desktops").unwrap();
    let mut turned = Turned::default();
    assert_eq!(turned.take(23, 120, desktops), 0);
    assert_eq!(turned.take(-1, 120, desktops), 0);
    assert_eq!(turned.take(-23, 120, desktops), -1);
    assert_eq!(turned.take(30, 120, desktops), 1);
    assert_eq!(turned.take(18, 120, desktops), 1);
    // A wild value, or a wheel that says it has hardly any increments, is no flood.
    assert_eq!(turned.take(i32::from(i16::MAX), 1, desktops), 5);
    assert_eq!(turned.take(i32::from(i16::MIN), 1, desktops), -5);
}

#[test]
fn a_button_steps_the_speed_and_the_shell_hears_nothing_of_it() {
    let rig = driven();
    rig.mice
        .set_button(MOUSE, "c4", "speed-next:400,1000,2400")
        .unwrap();
    until(|| rig.fake.state().reporting.contains(&(0xC4, 0x03)));
    for dpi in [2400, 400, 1000] {
        rig.fake.send(&[0x11, 0xFF, 0x09, 0x00, 0x00, 0xC4]);
        rig.fake.send(&[0x11, 0xFF, 0x09, 0x00]);
        until(|| rig.fake.state().dpi == dpi);
        assert_eq!(rig.mice.json()["mice"][0]["dpi"]["value"], dpi);
    }
    assert!(actions(&rig).is_empty());
}

#[test]
fn speeds_are_two_to_eight_whole_dpis() {
    assert_eq!(speeds("speed-next:400,1000"), Some(vec![400, 1000]));
    for bad in [
        "speed-next:",
        "speed-next:400",
        "speed-next:400,",
        "speed-next:400,+800",
        "speed-next:0,400",
        "speed-next:400,99999",
        "speed-next:1,2,3,4,5,6,7,8,9",
        "400,1000",
    ] {
        assert_eq!(speeds(bad), None, "{bad}");
        assert!(settings::check_action(bad).is_err(), "{bad}");
    }
    assert_eq!(next_speed(&[2400, 400, 1000], 1000), Some(2400));
    assert_eq!(next_speed(&[2400, 400, 1000], 2400), Some(400));
    assert_eq!(next_speed(&[2400, 400, 1000], 1200), Some(2400));
}

#[test]
fn a_thumb_wheel_action_dashi_doesnt_know_is_refused_and_dropped_when_saved() {
    let rig = driven();
    for input in [Input::Text("reboot".into()), Input::Int(1)] {
        assert!(
            rig.mice
                .set(MOUSE, &[("thumbWheel".into(), input)])
                .is_err()
        );
    }
    let text = Input::Text("1000".into());
    assert!(rig.mice.set(MOUSE, &[("dpi".into(), text)]).is_err());
    let saved = MouseSettings {
        dpi: Some(1600),
        thumb_wheel: Some("reboot".into()),
        ..MouseSettings::default()
    };
    let read = saved.sanitized();
    assert_eq!((read.dpi, read.thumb_wheel()), (Some(1600), "scroll"));
}
