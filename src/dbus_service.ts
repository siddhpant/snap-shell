import Gio from 'gi://Gio';

const IFACE: string = `<node>
  <interface name="com.System76.PopShell">
    <method name="FocusLeft"/>
    <method name="FocusRight"/>
    <method name="FocusUp"/>
    <method name="FocusDown"/>
    <method name="Launcher"/>
    <method name="WindowFocus">
        <arg type="(uu)" direction="in" name="window"/>
    </method>
    <method name="WindowList">
        <arg type="a((uu)sss)" direction="out" name="args"/>
    </method>
    <method name="WindowQuit">
        <arg type="(uu)" direction="in" name="window"/>
    </method>
  </interface>
</node>`;

export class Service {
    dbus: any;
    id: number | null = null;
    exported: boolean = false;

    FocusLeft: () => void = () => {};
    FocusRight: () => void = () => {};
    FocusUp: () => void = () => {};
    FocusDown: () => void = () => {};
    Launcher: () => void = () => {};
    WindowFocus: (window: [number, number]) => void = () => {};
    WindowList: () => Array<[[number, number], string, string, string]> = () => [];
    WindowQuit: (window: [number, number]) => void = () => {};

    constructor() {
        this.dbus = Gio.DBusExportedObject.wrapJSObject(IFACE, this);
    }

    /** Exports the service and claims its bus name. */
    start() {
        if (this.id !== null) return;

        const onBusAcquired = (conn: any) => {
            this.dbus.export(conn, '/com/System76/PopShell');
            this.exported = true;
        };

        this.id = Gio.bus_own_name(
            Gio.BusType.SESSION,
            'com.System76.PopShell',
            Gio.BusNameOwnerFlags.NONE,
            onBusAcquired,
            () => {},
            () => {},
        );
    }

    /** Releases the bus name and unexports the service. */
    stop() {
        if (this.id !== null) {
            Gio.bus_unown_name(this.id);
            this.id = null;
        }

        if (this.exported) {
            this.dbus.unexport();
            this.exported = false;
        }
    }
}
