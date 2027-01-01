# AGENTS.md

`README.md` says what is here, what belongs here and how to run it. `CLAUDE.md` only imports this
file.

- **Contract first.** dashiOS owns every `dev.dashi.*` interface (`docs/hardware.md` there). Change
  it there, publish the SDK, then bump `@dashios/sdk` here.
- **`kit/` runs inside a root service that sets CPU voltage** (`dashi-hardware`). It changes only
  for something two services need, and dashiOS then moves its pinned commit.
- **Never touch real hardware in a test.** Services take `--sysfs-root` and answer from `fixtures/`.
- **An applet only asks its driver.** It runs in Dashi's sandbox with the permissions in its
  `applet.json`; what a device can do, and every check, stays in the driver. Colours and sizes come
  from `@dashios/ui`, and a visible change gets a mockup the owner has seen first.
- **A driver leaves the device as it came** when it is stopped or removed.
- A device is reached through an allowlist of calls, never raw: no firmware, no pairing, no
  persistent writes.
- No `unwrap()` outside tests; every `unsafe` says why it is sound. Input from a device, a file or
  the bus never panics.
- A unit scores 5.0 or better on `systemd-analyze security`, with only the devices it uses.
- MIT, permissive dependencies only. Nothing is copied or ported from GPL code (Solaar).
- Files stay under 300 lines; comments say only what code can't.
- Raise the version in a driver's `Cargo.toml` when its behaviour changes; builds of one version
  sort by commit time.

Decisions are in dashiOS's `docs/decisions.md`: D1670 to D1679 (the mouse), D1820 to D1825 (its
package), D1833 on (this repository).
