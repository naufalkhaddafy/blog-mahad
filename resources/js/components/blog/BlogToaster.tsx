import { useEffect, useState } from 'react';
import { Toaster as Sonner } from 'sonner';

export const BlogToaster = () => {
    const [isDark, setIsDark] = useState(true);

    useEffect(() => {
        const sync = () => {
            setIsDark(document.documentElement.classList.contains('dark'));
        };
        sync();

        const observer = new MutationObserver(sync);
        observer.observe(document.documentElement, {
            attributes: true,
            attributeFilter: ['class'],
        });
        return () => observer.disconnect();
    }, []);

    return (
        <Sonner
            position="bottom-center"
            theme={isDark ? 'dark' : 'light'}
            toastOptions={{
                classNames: {
                    toast: 'border border-border bg-card text-card-foreground shadow-lg rounded-xl text-xs sm:text-sm font-medium',
                    description: 'text-muted-foreground',
                },
            }}
        />
    );
};
