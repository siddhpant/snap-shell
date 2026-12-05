import Gio from 'gi://Gio';

const IFACE: string = `<node>
  <interface name="me.siddh.SnapShell">
    <method name="FocusLeft"/>
    <method name="FocusRight"/>
    <method name="FocusUp"/>
    <method name="FocusDown"/>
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

    constructor() {
        this.dbus = Gio.DBusExportedObject.wrapJSObject(IFACE, this);
    }

    /** Exports the service and claims its bus name. */
    start() {
        if (this.id !== null) return;

        const onBusAcquired = (conn: any) => {
            this.dbus.export(conn, '/me/siddh/SnapShell');
            this.exported = true;
        };

        this.id = Gio.bus_own_name(
            Gio.BusType.SESSION,
            'me.siddh.SnapShell',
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
