# Retrieve the UUID from ``metadata.json``
UUID = $(shell grep -E '^[ ]*"uuid":' ./metadata.json | sed 's@^[ ]*"uuid":[ ]*"\(.\+\)",[ ]*@\1@')

ifeq ($(XDG_DATA_HOME),)
XDG_DATA_HOME = $(HOME)/.local/share
endif

ifeq ($(strip $(DESTDIR)),)
INSTALLBASE = $(XDG_DATA_HOME)/gnome-shell/extensions
else
INSTALLBASE = $(DESTDIR)/usr/share/gnome-shell/extensions
endif
INSTALLNAME = $(UUID)

# GNOME Settings only lists the extension's shortcuts from system data
# directories (never ~/.local/share), and needs the settings schema to be
# installed alongside them, or its shortcuts dialog crashes.
PREFIX ?= /usr/local
KEYBINDINGS_DIR = $(DESTDIR)$(PREFIX)/share/gnome-control-center/keybindings
SCHEMAS_DIR = $(DESTDIR)$(PREFIX)/share/glib-2.0/schemas

PROJECTS = floating_exceptions

$(info UUID is "$(UUID)")

.PHONY: all clean install uninstall install-keybindings uninstall-keybindings migrate zip-file

sources = src/*.ts *.css

all: depcheck compile

clean:
	rm -rf _build target tsconfig.tsbuildinfo

# Configure local settings on system
configure:
	sh scripts/configure.sh

# Bring over Pop Shell's settings and floating window exceptions, and disable it
migrate:
	sh scripts/migrate.sh

compile: $(sources) clean
	env PROJECTS="$(PROJECTS)" ./scripts/transpile.sh

# Rebuild, install, reconfigure local settings, restart shell, and listen to journalctl logs
debug: depcheck compile install migrate configure enable restart-shell listen

depcheck:
	@echo depcheck
	@if ! command -v tsc >/dev/null; then \
		echo \
		echo 'You must install TypeScript >= 3.8 to transpile: (node-typescript on Debian systems)'; \
		exit 1; \
	fi

enable:
	gnome-extensions enable "$(UUID)"

disable:
	gnome-extensions disable "$(UUID)"

listen:
	journalctl -o cat -n 0 -f "$$(which gnome-shell)" | grep -v warning

local-install: depcheck compile install migrate configure restart-shell enable

install:
	rm -rf $(INSTALLBASE)/$(INSTALLNAME)
	mkdir -p $(INSTALLBASE)/$(INSTALLNAME)
	cp -r _build/* $(INSTALLBASE)/$(INSTALLNAME)/
ifeq ($(strip $(DESTDIR)),)
	@echo "To list the shortcuts in GNOME Settings, run: sudo make install-keybindings"
else
	$(MAKE) install-keybindings PREFIX=/usr
endif

uninstall:
	rm -rf $(INSTALLBASE)/$(INSTALLNAME)
ifneq ($(strip $(DESTDIR)),)
	$(MAKE) uninstall-keybindings PREFIX=/usr
endif

# Lists the shortcuts in GNOME Settings > Keyboard > Keyboard Shortcuts.
install-keybindings:
	install -d $(KEYBINDINGS_DIR) $(SCHEMAS_DIR)
	install -m 644 keybindings/*.xml $(KEYBINDINGS_DIR)/
	install -m 644 schemas/*.gschema.xml $(SCHEMAS_DIR)/
ifeq ($(strip $(DESTDIR)),)
	glib-compile-schemas $(SCHEMAS_DIR)
endif

uninstall-keybindings:
	rm -f $(addprefix $(KEYBINDINGS_DIR)/,$(notdir $(wildcard keybindings/*.xml)))
	rm -f $(addprefix $(SCHEMAS_DIR)/,$(notdir $(wildcard schemas/*.gschema.xml)))
ifeq ($(strip $(DESTDIR)),)
	glib-compile-schemas $(SCHEMAS_DIR)
endif

restart-shell:
	@echo "Restart shell!"
ifneq ($(WAYLAND_DISPLAY),) # Don't restart if WAYLAND_DISPLAY is set
	@echo "WAYLAND_DISPLAY is set, not restarting shell";
else
	gnome-session-quit --logout
	sleep 3
endif

# Bundle for extensions.gnome.org, written to $(UUID).shell-extension.zip.
# GNOME Shell compiles the schema itself when installing it from there, so
# only the schema source goes in.
zip-file: all
	gnome-extensions pack _build --force --out-dir=. \
		$(addprefix --schema=,$(wildcard schemas/*.gschema.xml)) \
		--extra-source=floating_exceptions \
		$(addprefix --extra-source=,$(filter-out extension.js prefs.js,$(notdir $(wildcard _build/*.js))))

.NOTPARALLEL: debug local-install
