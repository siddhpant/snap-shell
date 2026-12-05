#!/bin/sh
#
# Carry an existing Pop Shell setup over to Snap Shell: copy its settings and
# floating window exceptions, then disable Pop Shell so the two don't fight
# over the same windows and shortcuts.
#
# Pop Shell's own settings and files are left as they are, and nothing which
# Snap Shell already has is overwritten, so this is safe to run again.

set -e

POP_UUID=pop-shell@system76.com
POP_DCONF=/org/gnome/shell/extensions/pop-shell/
SNAP_DCONF=/org/gnome/shell/extensions/snap-shell/
SCHEMA="$(dirname "$0")/../schemas/org.gnome.shell.extensions.snap-shell.gschema.xml"
CONFIG_HOME="${XDG_CONFIG_HOME:-$HOME/.config}"

if [ -n "$(dconf list "$POP_DCONF")" ] && [ -z "$(dconf list "$SNAP_DCONF")" ]; then
    echo "Importing Pop Shell's settings"

    # Rename the pop-workspace-* and pop-monitor-* keys, and drop the ones
    # Snap Shell doesn't have (such as the launcher's).
    keys=$(sed -n 's/.*<key .*name="\([^"]*\)".*/\1/p' "$SCHEMA" | tr '\n' ' ')

    dconf dump "$POP_DCONF" | awk -v keys="$keys" '
        BEGIN { split(keys, k); for (i in k) known[k[i]] = 1 }
        /^\[/ { top = ($0 == "[/]"); if (top) print; next }
        top && (eq = index($0, "=")) {
            key = substr($0, 1, eq - 1)
            if (key ~ /^pop-(workspace|monitor)-/) sub(/^pop-/, "move-", key)
            if (key in known) print key substr($0, eq)
        }
    ' | dconf load "$SNAP_DCONF"
fi

if [ -d "$CONFIG_HOME/pop-shell" ] && [ ! -e "$CONFIG_HOME/snap-shell" ]; then
    echo "Copying $CONFIG_HOME/pop-shell to $CONFIG_HOME/snap-shell"
    cp -r "$CONFIG_HOME/pop-shell" "$CONFIG_HOME/snap-shell"
fi

if gsettings get org.gnome.shell enabled-extensions | grep -qF "'$POP_UUID'"; then
    echo "Disabling Pop Shell ($POP_UUID), which is left installed"
    gnome-extensions disable "$POP_UUID"
fi
