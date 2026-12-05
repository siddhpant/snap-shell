# Snap Shell

Snap Shell is a keyboard-driven tiling window management extension for GNOME Shell. It combines GNOME's regular stacking windows with an opt-in, i3-like auto-tiling mode.

It is a maintained fork of Pop Shell, basically making it work on my Debian testing machine (i.e. working on the GNOME version it has). It depends on nothing but GNOME Shell, and is not affiliated with or endorsed by System76.

Notable changes from upstream:

- A lot of bugs fixed.
- Wayland only, with X11-only code removed.
- The launcher and other Pop!_OS integrations are removed.
- The active hint, window management highlight, drag overlay and active stack tab use GNOME's accent colour by default, with an option for classic orange.

---

## Table of Contents

- [Installation](#installation)
- [Shared Features](#shared-features): Behaviors shared between stacking and auto-tiling modes
- [Floating Mode](#floating-mode): Behaviors specific to the floating mode
- [Tiling Mode](#tiling-mode): Behaviors specific to the auto-tiling mode
- [Developers](#developers): Guide for getting started with development
- [License](#license)

---

## Installation

The supported GNOME Shell versions are listed under `shell-version` in [`metadata.json`](metadata.json). GNU Make and TypeScript (`node-typescript` on Debian) are required to build the project.

Proper functionality requires modifying GNOME's default keyboard shortcuts. For a local installation, run `make local-install`.

If you are coming from Pop Shell, `make local-install` carries your setup over: it copies Pop Shell's settings and floating window exceptions (`~/.config/pop-shell`) to Snap Shell, and disables Pop Shell so the two don't conflict. Pop Shell's own settings and files are left untouched, and anything Snap Shell already has is never overwritten. To run only this step, use `make migrate`.

The extension registers its own shortcuts. To also list them in GNOME Settings > Keyboard > Keyboard Shortcuts, run `sudo make install-keybindings`. GNOME Settings only reads these from system directories, so this installs them, together with the settings schema they need, under `/usr/local` (set `PREFIX` to change it).

To build a bundle for [extensions.gnome.org](https://extensions.gnome.org), run `make zip-file`, which writes `snap-shell@siddh.me.shell-extension.zip`.

To uninstall, run `make uninstall` (and `sudo make uninstall-keybindings` if you installed them), then open the "Keyboard Shortcuts" panel in GNOME Settings and select the "Reset All.." button in the header bar.

> Note that if you are packaging for your Linux distribution, many features will not work out of the box because they require changes to GNOME's default keyboard shortcuts. A local install is necessary if you aren't packaging your GNOME session with these default keyboard shortcuts unset or changed.

---

## Shared Features

Features that are shared between stacking and auto-tiling modes.

### Directional Keys

These are key to many of the shortcuts utilized by tiling window managers. This document will henceforth refer to these keys as `<Direction>`, which default to the following keys:

- `Left` or `h`
- `Down` or `j`
- `Up` or `k`
- `Right` or `l`

### Overridden GNOME Shortcuts

- `Super` + `q`: Close window
- `Super` + `m`: Maximize the focused window
- `Super` + `,`: Minimize the focused window
- `Super` + `Esc`: Lock screen
- `Super` + `f`: Files
- `Super` + `e`: Email
- `Super` + `b`: Web Browser
- `Super` + `t`: Terminal

### Window Management Mode

> This mode is activated with `Super` + `Return`.

Window management mode activates additional keyboard control over the size and location of the currently-focused window. The behavior of this mode changes slightly based on whether you are in auto-tile mode, or in the default stacking mode. In the default mode, an overlay is displayed snapped to a grid, which represents a possible future location and size of your focused window. This behavior changes slightly in auto-tiling mode, where resizes are performed immediately and overlays are only shown when swapping windows.

Activating this enables the following behaviors:

- `<Direction>`
  - In default mode, this will move the displayed overlay around based on a grid
  - In auto-tile mode, this will resize the window
- `Shift` + `<Direction>`
  - In default mode, this will resize the overlay
  - In auto-tile mode, this will do nothing
- `Ctrl` + `<Direction>`
  - Selects a window in the given direction of the overlay
  - When `Return` is pressed, window positions will be swapped
- `Shift` + `Ctrl` + `<Direction>`
  - In auto-tile mode, this resizes in the opposite direction
- `O`: Toggles between horizontal and vertical tiling in auto-tile mode
- `~`: Toggles between floating and tiling in auto-tile mode
- `Return`: Applies the changes that have been requested
- `Esc`: Cancels any changes that were requested

### Window Focus Switching

When not in window management mode, pressing `Super` + `<Direction>` will shift window focus to a window in the given direction. This is calculated based on the distance between the center of the side of the focused window that the window is being shifted from, and the opposite side of windows surrounding it.

Switching focus to the left will calculate from the center of the east side of the focused window to the center of the west side of all other windows. The window with the least distance is the window we pick.

### Inner and Outer Gaps

Gaps improve the aesthetics of tiled windows and make it easier to grab the edge of a specific window. They are configurable in the extension's popup menu.

---

## Floating Mode

This is the default mode, which combines traditional stacking window management with optional tiling window management features.

### Display Grid

In this mode, displays are split into a grid of columns and rows. When entering tile mode, windows are snapped to this grid as they are placed. The size of the grid cells is set by the `column-size` and `row-size` settings.

### Snap-to-Grid

An optional feature to improve your tiling experience is the ability to snap windows to the grid when using your mouse to move and resize them. This provides the same precision as entering window management mode to position a window with your keyboard, but with the convenience and familiarity of a mouse. This feature can be enabled in the extension's preferences.

---

## Tiling Mode

Disabled by default, this mode manages windows using a tree-based tiling window manager. Similar to i3, each node of the tree represents two branches. A branch may be a window, a fork containing more branches, or a stack that contains many windows. Each branch represents a rectangular area of space on the screen, and can be subdivided by creating more branches inside of a branch. As windows are created, they are assigned to the window or stack that is actively focused, which creates a new fork on a window, or attaches the window to the focused stack. As windows are destroyed, the opposite is performed to compress the tree and rearrange windows to their new dimensions.

### Keyboard Shortcuts

- `Super` + `O`
  - Toggles the orientation of a fork's tiling orientation
- `Super` + `G`
  - Toggles a window between floating and tiling.
  - See [#customizing the window float list](#customizing-the-floating-window-list)

### Customizing the Floating Window List
There is file `$XDG_CONFIG_HOME/snap-shell/config.json` where you can add the following structure:
```
{
  class: "<WM_CLASS String>",
  title: "<Optional Window Title>"
}
```
You can find a window's WM_CLASS in Looking Glass (press `Alt` + `F2`, run `lg`, and open the Windows tab). For example, GNOME Settings has the WM_CLASS `org.gnome.Settings`. The `title` field is optional.

After applying changes in `config.json`, you can reload the tiling if it doesn't work the first time.

## Developers

Due to the risky nature of plain JavaScript, this GNOME Shell extension is written in [TypeScript](https://www.typescriptlang.org/). In addition to supplying static type-checking and self-documenting classes and interfaces, it allows us to write modern JavaScript syntax whilst supporting the generation of code for older targets.

Please install the following as dependencies when developing:

- [`Node.js`](https://nodejs.org/en/) LTS+ (v12+)
- Latest `npm` (comes with NodeJS)
- `npm install typescript@latest`

While working on the shell, you can recompile, reconfigure, reinstall, and restart GNOME Shell with logging with `make debug`. Note that GNOME Shell cannot be restarted in place on Wayland, so the restart is skipped when run from inside the session; log out and back in to load the changes.

## License

Licensed under the GNU General Public License, Version 3.0, ([LICENSE](LICENSE) or https://www.gnu.org/licenses/gpl-3.0.en.html)

Snap Shell is derived from [Pop Shell](https://github.com/pop-os/shell), Copyright 2020 System76, licensed under the GNU GPLv3.

### Contribution

Any contribution intentionally submitted for inclusion in the work by you shall be licensed under the GNU GPLv3.
