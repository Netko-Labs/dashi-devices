# Built by scripts/build-rpms, which sets driver_version and driver_source.
%global debug_package %{nil}

Name:           dashi-logitech
Version:        %{driver_version}
Release:        1%{?dist}
Summary:        Logitech mice for Dashi
License:        MIT AND Unicode-3.0
URL:            https://github.com/Netko-Labs/dashi-devices
Source0:        %{driver_source}.tar.gz
ExclusiveArch:  x86_64 aarch64

BuildRequires:  cargo >= 1.88
BuildRequires:  rust >= 1.88
BuildRequires:  systemd-rpm-macros

Requires:       polkit
%{?systemd_requires}

%description
dashi-logitech sets up a Logitech mouse for Dashi: its speed, its wheel, its
buttons (the gesture button is Overview) and Easy-Switch, over HID++ through a
Bolt or Unifying receiver or Bluetooth. It is a system-bus service
(dev.dashi.Mice1), D-Bus activated. Dashi works without it: the mouse is then
as it came.

%prep
%autosetup -n %{driver_source}

%build
# Network is needed for the crates (no vendored sources).
cargo build --release --locked -p dashi-logitech

%check
# The tests talk to a fake mouse, never to /dev/hidraw*.
cargo test --release --locked -p dashi-logitech

%install
install -Dm0755 target/release/dashi-logitech %{buildroot}%{_libexecdir}/dashi/dashi-logitech
install -Dm0644 logitech/packaging/usr/lib/systemd/system/dashi-logitech.service %{buildroot}%{_unitdir}/dashi-logitech.service
install -Dm0644 logitech/packaging/usr/share/dbus-1/system.d/dev.dashi.Mice1.conf %{buildroot}%{_datadir}/dbus-1/system.d/dev.dashi.Mice1.conf
install -Dm0644 logitech/packaging/usr/share/dbus-1/system-services/dev.dashi.Mice1.service %{buildroot}%{_datadir}/dbus-1/system-services/dev.dashi.Mice1.service
install -Dm0644 logitech/packaging/usr/share/polkit-1/actions/dev.dashi.mice.policy %{buildroot}%{_datadir}/polkit-1/actions/dev.dashi.mice.policy

# D-Bus starts it, so nothing is enabled. A stop gives the mice their buttons back.
%post
%systemd_post dashi-logitech.service

%preun
%systemd_preun dashi-logitech.service

%postun
%systemd_postun_with_restart dashi-logitech.service
# The shell looks for the mice every five seconds, which may have started it
# again while its files went. Now nothing can: stop that one too.
if [ $1 -eq 0 ] && [ -d /run/systemd/system ]; then
  systemctl stop dashi-logitech.service >/dev/null 2>&1 || :
fi

%files
%license LICENSE THIRD-PARTY-NOTICES.md
%license logitech/packaging/usr/share/licenses/dashi-logitech/LICENSE.dependencies
%{_libexecdir}/dashi/dashi-logitech
%{_unitdir}/dashi-logitech.service
%{_datadir}/dbus-1/system.d/dev.dashi.Mice1.conf
%{_datadir}/dbus-1/system-services/dev.dashi.Mice1.service
%{_datadir}/polkit-1/actions/dev.dashi.mice.policy

%changelog
* Mon Dec 28 2026 PejeDev <hi@peje.dev> - 0.10.0
- Built from its own repository, dashi-devices.

* Mon Dec 21 2026 PejeDev <hi@peje.dev> - 0.10.0
- Logitech mice, moved out of dashi-hardware into a package of their own.
