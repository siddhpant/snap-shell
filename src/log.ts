import type { Settings } from './settings.js';

// simplified log4j levels
export enum LOG_LEVELS {
    OFF,
    ERROR,
    WARN,
    INFO,
    DEBUG,
}

/** The extension's settings while it is enabled, which hold the log level */
let settings: Settings | null = null;

/** Sets the settings to read the log level from, or with null, stops logging */
export function set_settings(value: Settings | null) {
    settings = value;
}

/**
 * parse level at runtime so we don't have to restart Snap Shell
 */
export function log_level(): number {
    return settings ? settings.get_uint('log-level') : LOG_LEVELS.OFF;
}

export function log(text: string) {
    (globalThis as any).log('snap-shell: ' + text);
}

export function error(text: string) {
    if (log_level() > LOG_LEVELS.OFF) log('[ERROR] ' + text);
}

export function warn(text: string) {
    if (log_level() > LOG_LEVELS.ERROR) log('[WARN] ' + text);
}

export function info(text: string) {
    if (log_level() > LOG_LEVELS.WARN) log('[INFO] ' + text);
}

export function debug(text: string) {
    if (log_level() > LOG_LEVELS.INFO) log('[DEBUG] ' + text);
}
