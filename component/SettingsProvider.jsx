"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

const SettingsContext = createContext(null);

export const DEFAULT_SETTINGS = {
  theme: "dark",
  compactMode: false,
  animations: true,

  responseStyle: "balanced",
  securityMode: true,
  codeExamples: true,
};

const STORAGE_KEY = "sentinel-settings";
const SETTINGS_VERSION = 1;

const API_ENDPOINT = "/api/settings/preferences";

const REQUEST_TIMEOUT = 15000;

const ALLOWED_THEMES = ["dark"];

const ALLOWED_RESPONSE_STYLES = ["concise", "balanced", "detailed"];

const BOOLEAN_SETTINGS = [
  "compactMode",
  "animations",
  "securityMode",
  "codeExamples",
];

function isObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function getErrorMessage(error, fallback = "Something went wrong.") {
  if (error instanceof Error && error.message) {
    return error.message;
  }

  if (typeof error === "string" && error.trim()) {
    return error;
  }

  return fallback;
}

function normalizeSettings(input) {
  const source = isObject(input) ? input : {};

  const theme = ALLOWED_THEMES.includes(source.theme)
    ? source.theme
    : DEFAULT_SETTINGS.theme;

  const responseStyle = ALLOWED_RESPONSE_STYLES.includes(source.responseStyle)
    ? source.responseStyle
    : DEFAULT_SETTINGS.responseStyle;

  return {
    ...DEFAULT_SETTINGS,

    theme,

    responseStyle,

    compactMode:
      typeof source.compactMode === "boolean"
        ? source.compactMode
        : DEFAULT_SETTINGS.compactMode,

    animations:
      typeof source.animations === "boolean"
        ? source.animations
        : DEFAULT_SETTINGS.animations,

    securityMode:
      typeof source.securityMode === "boolean"
        ? source.securityMode
        : DEFAULT_SETTINGS.securityMode,

    codeExamples:
      typeof source.codeExamples === "boolean"
        ? source.codeExamples
        : DEFAULT_SETTINGS.codeExamples,
  };
}

function mergeSettings(settings) {
  return normalizeSettings({
    ...DEFAULT_SETTINGS,
    ...(isObject(settings) ? settings : {}),
  });
}

async function readJson(response) {
  try {
    return await response.json();
  } catch {
    return null;
  }
}

async function fetchWithTimeout(url, options = {}, timeout = REQUEST_TIMEOUT) {
  const controller = new AbortController();

  const timeoutId = setTimeout(() => {
    controller.abort();
  }, timeout);

  try {
    return await fetch(url, {
      ...options,
      signal: controller.signal,
    });
  } catch (error) {
    if (error?.name === "AbortError") {
      throw new Error("Settings request timed out. Please try again.");
    }

    throw error;
  } finally {
    clearTimeout(timeoutId);
  }
}

export function SettingsProvider({ children }) {
  const [settings, setSettingsState] = useState(DEFAULT_SETTINGS);

  const [loading, setLoading] = useState(true);

  const [saving, setSaving] = useState(false);

  const [error, setError] = useState(null);

  const settingsRef = useRef(DEFAULT_SETTINGS);

  const saveRequestIdRef = useRef(0);

  const mountedRef = useRef(false);

  /*
   * All writes are serialized.
   */
  const saveQueueRef = useRef(Promise.resolve());

  /*
   * Stores the last known server-confirmed state.
   *
   * This is important for safe rollback when multiple
   * optimistic updates are queued.
   */
  const serverSettingsRef = useRef(DEFAULT_SETTINGS);

  const setSettings = useCallback((next) => {
    const current = settingsRef.current;

    const resolved = typeof next === "function" ? next(current) : next;

    const normalized = normalizeSettings({
      ...current,
      ...(isObject(resolved) ? resolved : {}),
    });

    settingsRef.current = normalized;

    setSettingsState(normalized);

    return normalized;
  }, []);

  const applySettings = useCallback((inputSettings) => {
    if (typeof document === "undefined") {
      return;
    }

    const nextSettings = normalizeSettings(inputSettings);

    const root = document.documentElement;
    const body = document.body;

    root.dataset.theme = "dark";

    root.dataset.themePreference = nextSettings.theme;

    if (body) {
      body.dataset.bodyTheme = "dark";

      body.style.backgroundColor = "#050608";
      body.style.color = "#ffffff";
    }

    root.dataset.compact = nextSettings.compactMode ? "true" : "false";

    root.dataset.animations = nextSettings.animations ? "true" : "false";

    root.dataset.securityMode = nextSettings.securityMode ? "true" : "false";

    root.dataset.codeExamples = nextSettings.codeExamples ? "true" : "false";

    root.classList.toggle("sentinel-compact", nextSettings.compactMode);

    root.classList.toggle("sentinel-no-animations", !nextSettings.animations);

    root.classList.toggle("sentinel-security-mode", nextSettings.securityMode);

    root.style.setProperty(
      "--sentinel-animations",
      nextSettings.animations ? "1" : "0",
    );

    root.style.setProperty(
      "--sentinel-compact",
      nextSettings.compactMode ? "1" : "0",
    );
  }, []);

  const cacheSettings = useCallback((inputSettings) => {
    if (typeof window === "undefined") {
      return;
    }

    try {
      const normalized = normalizeSettings(inputSettings);

      const payload = {
        version: SETTINGS_VERSION,
        settings: normalized,
        cachedAt: Date.now(),
      };

      localStorage.setItem(STORAGE_KEY, JSON.stringify(payload));
    } catch (error) {
      console.warn("Sentinel settings cache unavailable:", error);
    }
  }, []);

  const restoreCachedSettings = useCallback(() => {
    if (typeof window === "undefined") {
      return null;
    }

    try {
      const cached = localStorage.getItem(STORAGE_KEY);

      if (!cached) {
        return null;
      }

      const parsed = JSON.parse(cached);

      if (isObject(parsed) && isObject(parsed.settings)) {
        /*
         * Reject future cache formats we don't understand.
         *
         * Version 0 / undefined remains accepted for
         * backwards compatibility.
         */
        if (
          parsed.version !== undefined &&
          parsed.version !== SETTINGS_VERSION
        ) {
          return null;
        }

        return normalizeSettings(parsed.settings);
      }

      /*
       * Backwards compatibility with the old format.
       */
      if (isObject(parsed)) {
        return normalizeSettings(parsed);
      }

      return null;
    } catch (error) {
      console.warn("Could not restore cached Sentinel settings:", error);

      return null;
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;

    let cancelled = false;

    async function loadSettings() {
      const cachedSettings = restoreCachedSettings();

      if (cachedSettings && !cancelled) {
        settingsRef.current = cachedSettings;

        setSettingsState(cachedSettings);

        applySettings(cachedSettings);
      } else {
        applySettings(DEFAULT_SETTINGS);
      }

      try {
        const response = await fetchWithTimeout(API_ENDPOINT, {
          method: "GET",
          cache: "no-store",
          headers: {
            Accept: "application/json",
          },
          credentials: "same-origin",
        });

        const data = await readJson(response);

        if (!response.ok) {
          throw new Error(
            data?.error || `Settings request failed (${response.status})`,
          );
        }

        if (!cancelled && data?.settings) {
          const serverSettings = normalizeSettings(data.settings);

          settingsRef.current = serverSettings;

          serverSettingsRef.current = serverSettings;

          setSettingsState(serverSettings);

          cacheSettings(serverSettings);

          applySettings(serverSettings);

          setError(null);
        }
      } catch (error) {
        const message = getErrorMessage(error, "Unable to load settings.");

        console.error("SettingsProvider load error:", error);

        if (!cancelled) {
          setError(message);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadSettings();

    return () => {
      cancelled = true;
      mountedRef.current = false;
    };
  }, [applySettings, cacheSettings, restoreCachedSettings]);

  const validateChanges = useCallback((changes) => {
    if (!isObject(changes)) {
      throw new Error("Invalid settings update.");
    }

    if (
      changes.theme !== undefined &&
      !ALLOWED_THEMES.includes(changes.theme)
    ) {
      throw new Error(`Invalid theme: ${changes.theme}`);
    }

    if (
      changes.responseStyle !== undefined &&
      !ALLOWED_RESPONSE_STYLES.includes(changes.responseStyle)
    ) {
      throw new Error(`Invalid response style: ${changes.responseStyle}`);
    }

    for (const key of BOOLEAN_SETTINGS) {
      if (changes[key] !== undefined && typeof changes[key] !== "boolean") {
        throw new Error(`${key} must be a boolean.`);
      }
    }

    return true;
  }, []);

  const updateSettings = useCallback(
    async (changes) => {
      validateChanges(changes);

      const previousSettings = settingsRef.current;

      const nextSettings = mergeSettings({
        ...previousSettings,
        ...changes,
      });

      const requestId = ++saveRequestIdRef.current;

      settingsRef.current = nextSettings;

      setSettingsState(nextSettings);

      applySettings(nextSettings);

      cacheSettings(nextSettings);

      setSaving(true);
      setError(null);

      /*
       * Serialize writes.
       */
      const saveOperation = saveQueueRef.current
        .catch(() => {})
        .then(async () => {
          const response = await fetchWithTimeout(API_ENDPOINT, {
            method: "PATCH",

            headers: {
              "Content-Type": "application/json",
              Accept: "application/json",
            },

            body: JSON.stringify(changes),

            credentials: "same-origin",
          });

          const data = await readJson(response);

          if (!response.ok) {
            throw new Error(
              data?.error || `Failed to save settings (${response.status})`,
            );
          }

          const savedSettings = mergeSettings(data?.settings || nextSettings);

          serverSettingsRef.current = savedSettings;

          /*
           * Only the newest request is
           * allowed to update visible UI.
           */
          if (mountedRef.current && requestId === saveRequestIdRef.current) {
            settingsRef.current = savedSettings;

            setSettingsState(savedSettings);

            applySettings(savedSettings);

            cacheSettings(savedSettings);

            setError(null);
          }

          return savedSettings;
        });

      saveQueueRef.current = saveOperation;

      try {
        return await saveOperation;
      } catch (error) {
        const message = getErrorMessage(error, "Failed to save settings.");

        console.error("Settings update error:", error);

        /*
         * Roll back only the newest request.
         *
         * Roll back to the last server-confirmed
         * state rather than another optimistic state.
         */
        if (mountedRef.current && requestId === saveRequestIdRef.current) {
          const rollback = serverSettingsRef.current;

          settingsRef.current = rollback;

          setSettingsState(rollback);

          applySettings(rollback);

          cacheSettings(rollback);

          setError(message);
        }

        throw error;
      } finally {
        if (mountedRef.current && requestId === saveRequestIdRef.current) {
          setSaving(false);
        }
      }
    },
    [applySettings, cacheSettings, validateChanges],
  );

  const resetSettings = useCallback(async () => {
    const previousSettings = settingsRef.current;

    const resetValue = normalizeSettings(DEFAULT_SETTINGS);

    const requestId = ++saveRequestIdRef.current;

    settingsRef.current = resetValue;

    setSettingsState(resetValue);

    applySettings(resetValue);

    cacheSettings(resetValue);

    setSaving(true);
    setError(null);

    const resetOperation = saveQueueRef.current
      .catch(() => {})
      .then(async () => {
        const response = await fetchWithTimeout(API_ENDPOINT, {
          method: "PATCH",

          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },

          body: JSON.stringify(resetValue),

          credentials: "same-origin",
        });

        const data = await readJson(response);

        if (!response.ok) {
          throw new Error(
            data?.error || `Failed to reset settings (${response.status})`,
          );
        }

        const savedSettings = mergeSettings(data?.settings || resetValue);

        /*
         * Server-confirmed reset.
         */
        serverSettingsRef.current = savedSettings;

        if (mountedRef.current && requestId === saveRequestIdRef.current) {
          settingsRef.current = savedSettings;

          setSettingsState(savedSettings);

          applySettings(savedSettings);

          cacheSettings(savedSettings);

          setError(null);
        }

        return savedSettings;
      });

    saveQueueRef.current = resetOperation;

    try {
      return await resetOperation;
    } catch (error) {
      const message = getErrorMessage(error, "Failed to reset settings.");

      console.error("Settings reset error:", error);

      if (mountedRef.current && requestId === saveRequestIdRef.current) {
        /*
         * Use the last server-confirmed
         * state for rollback.
         */
        const rollback = serverSettingsRef.current || previousSettings;

        settingsRef.current = rollback;

        setSettingsState(rollback);

        applySettings(rollback);

        cacheSettings(rollback);

        setError(message);
      }

      throw error;
    } finally {
      if (mountedRef.current && requestId === saveRequestIdRef.current) {
        setSaving(false);
      }
    }
  }, [applySettings, cacheSettings]);

  const setCompactMode = useCallback(
    (compactMode) =>
      updateSettings({
        compactMode,
      }),
    [updateSettings],
  );

  const setAnimations = useCallback(
    (animations) =>
      updateSettings({
        animations,
      }),
    [updateSettings],
  );

  const setResponseStyle = useCallback(
    (responseStyle) =>
      updateSettings({
        responseStyle,
      }),
    [updateSettings],
  );

  const setSecurityMode = useCallback(
    (securityMode) =>
      updateSettings({
        securityMode,
      }),
    [updateSettings],
  );

  const setCodeExamples = useCallback(
    (codeExamples) =>
      updateSettings({
        codeExamples,
      }),
    [updateSettings],
  );

  useEffect(() => {
    if (typeof window === "undefined") {
      return undefined;
    }

    function handleStorage(event) {
      if (event.key !== STORAGE_KEY || !event.newValue) {
        return;
      }

      try {
        const parsed = JSON.parse(event.newValue);

        const incomingSettings = isObject(parsed?.settings)
          ? parsed.settings
          : parsed;

        const normalized = normalizeSettings(incomingSettings);

        serverSettingsRef.current = normalized;

        settingsRef.current = normalized;

        setSettingsState(normalized);

        applySettings(normalized);

        setError(null);
      } catch (error) {
        console.warn("Could not sync Sentinel settings:", error);
      }
    }

    window.addEventListener("storage", handleStorage);

    return () => {
      window.removeEventListener("storage", handleStorage);
    };
  }, [applySettings]);

  const value = useMemo(
    () => ({
      settings,

      loading,

      saving,

      error,

      setSettings,

      updateSettings,

      resetSettings,

      setCompactMode,

      setAnimations,

      setResponseStyle,

      setSecurityMode,

      setCodeExamples,

      defaults: DEFAULT_SETTINGS,
    }),
    [
      settings,
      loading,
      saving,
      error,
      setSettings,
      updateSettings,
      resetSettings,
      setCompactMode,
      setAnimations,
      setResponseStyle,
      setSecurityMode,
      setCodeExamples,
    ],
  );

  return (
    <SettingsContext.Provider value={value}>
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  const context = useContext(SettingsContext);

  if (!context) {
    throw new Error("useSettings must be used inside SettingsProvider");
  }

  return context;
}
