# dashi-logitech

Logitech mice that speak HID++ 2.0 (the MX line; built on an MX Master 3S), on a Logi Bolt or
Unifying receiver or straight over Bluetooth: speed, wheel, buttons, battery and Easy-Switch.

It answers `dev.dashi.Mice1`, whose methods, signals and JSON are in dashiOS's
[`docs/hardware.md`, "Mice"](https://github.com/Netko-Labs/dashiOS/blob/main/docs/hardware.md#mice).
Its controls are an applet, [`applet/`](applet/README.md).

| | |
| --- | --- |
| Binary | `/usr/libexec/dashi/dashi-logitech` (`serve` for the service, anything else is the CLI) |
| Unit | `dashi-logitech.service` (system), `Type=dbus`, D-Bus activated |
| Polkit | `dev.dashi.mice.change`: the active session without a password, no one else |
| Settings | `/var/lib/dashi-logitech/mice.json`, by model |

Until something is saved there it reads `/var/lib/dashi-hardware/mice.json`, where the settings
were before it was a package, and never writes or removes that one.

**Stopped or removed,** it first gives each mouse back the buttons it diverted, and its thumb wheel. It waits three
seconds at most: a mouse that doesn't answer gets them back when it next reconnects.

## Which nodes

A hidraw node whose device is a Bolt (`046d:c548`) or Unifying (`046d:c52b`, `046d:c532`) receiver,
or a Bluetooth Logitech device, and whose report descriptor declares HID++'s long report. Wired USB
mice are not supported. The kernel's `hid-logitech-hidpp` keeps driving the mice: it turns on
hi-res scrolling itself, so `hiResScroll: false` may slow the wheel down.

## The allowlist

The HID++ features and, of each, the functions the service may call. The request builder refuses
anything else, and `src/mice/wire_tests.rs` holds it:

| Feature | Functions |
| --- | --- |
| 0x0000 Root | getFeature (only of the features below), ping |
| 0x0005 Device name and type | count, name, type |
| 0x1000 Battery, 0x1004 Unified battery | status, capabilities |
| 0x1814 Change host, 0x1815 Hosts info | info, set current host; info, host info |
| 0x1B04 Reprogrammable controls | count, control info, get and set reporting (divert and raw XY only: never persistent, never a remap) |
| 0x1D4B Wireless status | its event (the mouse woke or reconnected) |
| 0x2110, 0x2111 SmartShift | get and set the ratchet |
| 0x2121 Hi-res wheel | capabilities, get and set the mode (never the wheel to HID++) |
| 0x2150 Thumb wheel | info, get and set (inverted, and diverted once it is given something to do) |
| 0x2201 Adjustable DPI | sensors, the DPI list, get and set |

The receiver is asked only its pairing register's entries (0xB5, slots 1 to 6), read-only.
**Never**, by construction: firmware and its updates (0x0003, 0x00C2, 0x00C3, 0x00D0), pairing or
unpairing (no receiver register is written), onboard profiles and memory (0x8100), the report rate
(0x8060), the factory and test features (0x1602, 0x18xx, 0x1E00, 0x1E02, 0x1EB0), and a control's
persistent divert or remap. A setting is sent again when a mouse wakes or reconnects (the
receiver's connection notice, `0x1D4B`).

## Privacy and the sandbox

Only what a diverted button did, and the steps of a thumb wheel given something other than
scrolling, leave the service, and only to the session that drives the mice. Ordinary clicks,
movement and scrolling are never read as such: a receiver's DJ input reports
(report ids 0x20 and 0x21, keystrokes included) on the same node are dropped unread, and nothing is
logged.

`/dev/hidraw*` is root's, so it runs as root, with no capability, no network, no other device and
nothing to write but its own state. It opens a node only once the session drives the mice.

## By hand

`dashi-logitech [set ID KEY=VALUE… | button ID CONTROL ACTION | host ID N]`, as root, drives the
mice for a moment and prints `List()`, changing one first when told to (`set 046d:b034 dpi=1600
thumbWheel=volume`).
It gives the buttons back as it ends, and the session takes them again within five seconds.

`--sysfs-root logitech/fixtures/mx-master-3s` answers from a recorded 3S instead of a real mouse;
[its README](fixtures/mx-master-3s/README.md) says how to press its buttons.
