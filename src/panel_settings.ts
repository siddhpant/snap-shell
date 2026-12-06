import type { Ext } from './extension.js';

import Clutter from 'gi://Clutter';
import Gio from 'gi://Gio';
import St from 'gi://St';

import {
    PopupBaseMenuItem,
    PopupMenuItem,
    PopupSeparatorMenuItem,
    PopupSwitchMenuItem,
} from 'resource:///org/gnome/shell/ui/popupMenu.js';
import { Button } from 'resource:///org/gnome/shell/ui/panelMenu.js';
import GLib from 'gi://GLib';

export class Indicator {
    button: any;

    toggle_tiled: any;
    toggle_active: any;
    border_radius: any;
    toggle_classic_color: any;

    entry_gaps: any;

    private close_menu_id: SignalID | null = null;

    constructor(ext: Ext) {
        this.button = new Button(0.0, _('Snap Shell Settings'));

        ext.button = this.button;
        ext.button_gio_icon_auto_on = new Gio.ThemedIcon({ name: 'view-grid-symbolic' });
        ext.button_gio_icon_auto_off = new Gio.ThemedIcon({ name: 'focus-windows-symbolic' });

        let button_icon_auto_on = new St.Icon({
            gicon: ext.button_gio_icon_auto_on,
            style_class: 'system-status-icon',
        });
        let button_icon_auto_off = new St.Icon({
            gicon: ext.button_gio_icon_auto_off,
            style_class: 'system-status-icon',
        });

        if (ext.settings.tile_by_default()) {
            this.button.icon = button_icon_auto_on;
        } else {
            this.button.icon = button_icon_auto_off;
        }

        this.button.add_child(this.button.icon);

        let bm = this.button.menu;

        this.toggle_tiled = tiled(ext);

        this.toggle_active = toggle(_('Show Active Hint'), ext.settings.active_hint(), (toggle) => {
            ext.settings.set_active_hint(toggle.state);
        });

        this.entry_gaps = number_entry(_('Gaps'), ext.settings.gap_inner(), (value) => {
            ext.settings.set_gap_inner(value);
            ext.settings.set_gap_outer(value);
        });

        this.border_radius = number_entry(
            _('Active Border Radius'),
            {
                value: ext.settings.active_hint_border_radius(),
                min: 0,
                max: 30,
            },
            (value) => {
                ext.settings.set_active_hint_border_radius(value);
            },
        );

        this.toggle_classic_color = toggle(_('Classic Orange Accent'), ext.settings.classic_accent_color(), (t) => {
            if (ext.settings.classic_accent_color() !== t.state) {
                ext.settings.set_classic_accent_color(t.state);
            }
        });

        bm.addMenuItem(this.toggle_tiled);
        bm.addMenuItem(floating_window_exceptions(ext, () => this.close_menu_later()));

        bm.addMenuItem(menu_separator(''));
        bm.addMenuItem(shortcuts());
        bm.addMenuItem(menu_separator(''));

        bm.addMenuItem(this.toggle_active);
        bm.addMenuItem(this.border_radius);
        bm.addMenuItem(this.toggle_classic_color);

        bm.addMenuItem(this.entry_gaps);
    }

    /** Closes the menu after a short delay */
    close_menu_later() {
        if (this.close_menu_id !== null) GLib.source_remove(this.close_menu_id);

        this.close_menu_id = GLib.timeout_add(GLib.PRIORITY_LOW, 300, () => {
            this.close_menu_id = null;
            this.button.menu.close();
            return false;
        });
    }

    destroy() {
        if (this.close_menu_id !== null) {
            GLib.source_remove(this.close_menu_id);
            this.close_menu_id = null;
        }

        this.button.destroy();
    }
}

function menu_separator(text: any): any {
    return new PopupSeparatorMenuItem(text);
}

function floating_window_exceptions(ext: Ext, close_menu: () => void): any {
    let label = new St.Label({ text: 'Floating Window Exceptions' });
    label.set_x_expand(true);

    let icon = new St.Icon({ icon_name: 'go-next-symbolic', icon_size: 16 });

    let widget = new St.BoxLayout({ orientation: Clutter.Orientation.HORIZONTAL });
    widget.add_child(label);
    widget.add_child(icon);
    widget.set_x_expand(true);

    let base = new PopupBaseMenuItem();
    base.add_child(widget);
    base.connect('activate', () => {
        ext.exception_dialog();
        close_menu();
    });

    return base;
}

function shortcuts(): any {
    let layout_manager = new Clutter.GridLayout({ orientation: Clutter.Orientation.HORIZONTAL });
    let widget = new St.Widget({ layout_manager, x_expand: true });

    let item = new PopupBaseMenuItem({ reactive: false });
    item.add_child(widget);

    function create_label(text: string): any {
        return new St.Label({ text });
    }

    function create_shortcut_label(text: string): any {
        let label = create_label(text);
        label.set_x_align(Clutter.ActorAlign.END);
        return label;
    }

    layout_manager.set_row_spacing(12);
    layout_manager.set_column_spacing(30);
    layout_manager.attach(create_label(_('Shortcuts')), 0, 0, 2, 1);

    [
        [_('Navigate Windows'), _('Super + Arrow Keys')],
        [_('Toggle Tiling'), _('Super + Y')],
    ].forEach((section, idx) => {
        let key = create_label(section[0]);
        key.get_clutter_text().set_margin_left(12);

        let val = create_shortcut_label(section[1]);

        layout_manager.attach(key, 0, idx + 1, 1, 1);
        layout_manager.attach(val, 1, idx + 1, 1, 1);
    });

    return item;
}

function clamp(input: number, min = 0, max = 128): number {
    return Math.min(Math.max(min, input), max);
}

function number_entry(
    label: string,
    valueOrOptions: number | { value: number; min: number; max: number },
    callback: (a: number) => void,
): any {
    let value = valueOrOptions,
        min: number,
        max: number;
    if (typeof valueOrOptions !== 'number') ({ value, min, max } = valueOrOptions);

    const entry = new St.Entry({
        text: String(value),
        input_purpose: Clutter.InputContentPurpose.NUMBER,
        x_align: Clutter.ActorAlign.CENTER,
        x_expand: false,
    });

    entry.set_style('width: 5em');

    const text = entry.clutter_text;
    text.set_max_length(2);

    const keys = new Clutter.KeyController();
    keys.connect('key-release', () => {
        const [, symbol] = keys.get_key();

        const number: number | null =
            symbol == 65293 // enter key
                ? parse_number(text.text)
                : symbol == 65361 // left key
                ? clamp(parse_number(text.text) - 1, min, max)
                : symbol == 65363 // right key
                ? clamp(parse_number(text.text) + 1, min, max)
                : null;

        if (number !== null) {
            text.set_text(String(number));
        }

        return Clutter.EVENT_PROPAGATE;
    });
    entry.add_action(keys);

    const create_icon = (icon_name: string) => {
        return new St.Icon({ icon_name, icon_size: 16 });
    };

    entry.set_primary_icon(create_icon('value-decrease'));
    entry.connect('primary-icon-clicked', () => {
        text.set_text(String(clamp(parseInt(text.get_text()) - 1, min, max)));
    });

    entry.set_secondary_icon(create_icon('value-increase'));
    entry.connect('secondary-icon-clicked', () => {
        text.set_text(String(clamp(parseInt(text.get_text()) + 1, min, max)));
    });

    text.connect('text-changed', () => {
        const input: string = text.get_text();
        let parsed = parseInt(input);

        if (isNaN(parsed)) {
            text.set_text(input.substr(0, input.length - 1));
            parsed = 0;
        }

        callback(parsed);
    });

    const item = new PopupMenuItem(label);
    item.label.get_clutter_text().set_x_expand(true);
    item.label.set_y_align(Clutter.ActorAlign.CENTER);
    item.add_child(entry);

    return item;
}

function parse_number(text: string): number {
    let number = parseInt(text, 10);
    if (isNaN(number)) {
        number = 0;
    }

    return number;
}

function toggle(desc: string, active: boolean, connect: (toggle: any, state: boolean) => void): any {
    let toggle = new PopupSwitchMenuItem(desc, active);

    toggle.label.set_y_align(Clutter.ActorAlign.CENTER);

    toggle.connect('toggled', (_: any, state: boolean) => {
        connect(toggle, state);
        return true;
    });

    return toggle;
}

function tiled(ext: Ext): any {
    let t = toggle(_('Tile Windows'), null != ext.auto_tiler, (_, shouldTile) => {
        if (shouldTile) {
            ext.auto_tile_on();
        } else {
            ext.auto_tile_off();
        }
    });
    return t;
}

