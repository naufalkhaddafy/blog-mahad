import { useCallback, useEffect, useState } from 'react';

export type Appearance = 'light' | 'dark' | 'system';

const isBrowser = typeof window !== 'undefined';

const prefersDark = () =>
    isBrowser && window.matchMedia('(prefers-color-scheme: dark)').matches;

const applyTheme = (appearance: Appearance) => {
    if (!isBrowser) return;
    const isDark = appearance === 'dark' || (appearance === 'system' && prefersDark());
    document.documentElement.classList.toggle('dark', isDark);
};

const getMediaQuery = () =>
    isBrowser ? window.matchMedia('(prefers-color-scheme: dark)') : null;

const getCurrentDefault = (): Appearance =>
    isBrowser && document.documentElement.classList.contains('dark') ? 'dark' : 'light';

const handleSystemThemeChange = () => {
    if (!isBrowser) return;
    const currentAppearance = localStorage.getItem('appearance') as Appearance | null;
    applyTheme(currentAppearance || getCurrentDefault());
};

export function initializeTheme() {
    if (!isBrowser) return;
    const savedAppearance = localStorage.getItem('appearance') as Appearance | null;
    const mode = savedAppearance || getCurrentDefault();
    applyTheme(mode);
    getMediaQuery()?.addEventListener('change', handleSystemThemeChange);
}

export function useAppearance(defaultMode: Appearance = 'light') {
    const [appearance, setAppearance] = useState<Appearance>(defaultMode);

    const updateAppearance = useCallback((mode: Appearance) => {
        setAppearance(mode);
        if (isBrowser) {
            localStorage.setItem('appearance', mode);
        }
        applyTheme(mode);
    }, []);

    useEffect(() => {
        if (!isBrowser) return;
        const savedAppearance = localStorage.getItem('appearance') as Appearance | null;
        const effectiveMode = savedAppearance || defaultMode;
        setAppearance(effectiveMode);
        applyTheme(effectiveMode);

        const mq = getMediaQuery();
        mq?.addEventListener('change', handleSystemThemeChange);
        return () => mq?.removeEventListener('change', handleSystemThemeChange);
    }, [defaultMode]);

    return { appearance, updateAppearance } as const;
}
