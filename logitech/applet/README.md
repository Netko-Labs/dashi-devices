# Logitech Control

The Dashi applet that sets a Logitech mouse: a menu bar item with a popover, and a window.

![The Buttons tab: a drawn mouse with a label for each control, and what the picked one can do](screenshots/buttons-dark.png)

| | |
| --- | --- |
| Popover | Speed, how the wheel scrolls, which computer |
| Buttons | What each button and the thumb wheel do, a recorded keyboard shortcut included |
| Pointer | Speed in DPI, the wheel's modes and how hard a flick lets it go, scrolling direction |
| Device | Computers (Easy-Switch), battery and its notice at 10%, back to Dashi's defaults |

It shows a control only when the mouse says it has it, and one mouse: the first that is awake.

## What it may do

`applet.json` asks for two permissions: `hardware.mice`, which is `dev.dashi.Mice1` on the system
bus and nothing else, and `notifications`, for the battery. It has no network and no files but its
own. It never speaks to the mouse: [`dashi-logitech`](../README.md) does, from 0.11.0 on, and keeps
the mouse's settings. The applet keeps one choice, whether to tell of a low battery, in
`~/.config/logitech-control/choices.json` (in the sandbox, home is its own folder).

It can't install the driver yet. Without it, the window says which package is missing.

An applet hears no D-Bus signals, so it asks: every 2 seconds while the popover or the window
shows, every minute otherwise.

## Work on it

From this folder, after `bun install`:

```sh
bun run preview buttons         # or pointer, device, popover; --light
bun run preview no-driver       # or not-allowed, not-ready, other-app, no-mouse, away
bun run check && bun test       # manifest, types, design rules; then the tests
bun run pack                    # dist/dev.netko.logitech-control-<version>.dashi-applet
```

The preview and the tests use `test/fake.ts`, which answers as `dashi-logitech` does for the
recorded MX Master 3S in [`../fixtures`](../fixtures/mx-master-3s/README.md). To try it against the
service itself, run `dashi-logitech --sysfs-root ../fixtures/mx-master-3s serve` on a session bus of
your own, have a connection that stays open call `Drive("")`, and start the applet with
`DASHI_HARDWARE_BUS=session`.

`src/store.ts` is the one place the views read and change the mouse through. Measures the design
gives are in `src/ui/measures.ts`; `bun run check` refuses a colour or a size written anywhere else.
