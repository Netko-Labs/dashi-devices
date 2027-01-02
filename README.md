# dashi-devices

Hardware drivers for [Dashi](https://github.com/Netko-Labs/dashiOS). Each one is a package you can
install or remove on its own: a small system-bus service that speaks one maker's protocol, so the
rest of Dashi doesn't have to.

| Folder | What it is |
| --- | --- |
| [`logitech/`](logitech/README.md) | `dashi-logitech`: Logitech mice over HID++ |
| [`logitech/applet/`](logitech/applet/README.md) | Logitech Control: the Dashi applet that sets those mice |
| `kit/` | `dashi-device-kit`: the sysfs tree, request errors and the polkit check every service shares. dashiOS's `dashi-hardware` uses it too, pinned to a commit |

## What belongs here

Code that speaks a maker's private protocol. Kernel interfaces, open standards (DDC/CI) and plain
data stay in dashiOS, whoever made the hardware.

The D-Bus interface a driver answers belongs to dashiOS, whose shell and SDK call it:
[`docs/hardware.md`](https://github.com/Netko-Labs/dashiOS/blob/main/docs/hardware.md). Each driver
runs its replies through the parser in `@dashios/sdk`, so the two can't drift apart unnoticed.

A driver's controls live beside it, in `<driver>/applet/`: a Dashi applet, sandboxed, that asks the
driver over that same interface and knows nothing of the hardware's protocol.

## Work on it

Fedora 44, with `rust cargo clippy rustfmt rpm-build systemd-rpm-macros` and Bun.

```sh
bun install
bun run check        # what CI runs, before it builds and installs the RPMs
bun run applets      # only the applets: manifest, types and Dashi's design rules
bun run fix          # format
scripts/build-rpms   # every driver's RPM from HEAD, into ~/rpmbuild/RPMS
```

## Add a driver

1. Give it a folder with its crate and `packaging/<package>.spec`, its units under
   `packaging/usr/`, and add it to `Cargo.toml`'s `members`.
2. Run `scripts/license-dependencies.ts` and commit the file it writes.
3. Test it against a recorded device in `fixtures/`, never a real one.

The checks and `scripts/build-rpms` find it by its spec.

Its applet is a Bun workspace: a folder `applet/` with an `applet.json` and a `check` script is all
`bun run applets` needs to find it.
