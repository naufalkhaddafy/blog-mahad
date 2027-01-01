import { useEffect } from 'react';

export const QuranWidget = () => {
    useEffect(() => {
        const script = document.createElement('script');
        script.src = 'https://quran-app.kajianislamsangatta.com/embed.js';
        script.async = true;
        document.body.appendChild(script);

        return () => {
            if (document.body.contains(script)) {
                document.body.removeChild(script);
            }
            const widgetElement = document.getElementById('quran-digital-widget');
            if (widgetElement) {
                widgetElement.innerHTML = '';
            }
        };
    }, []);

    return (
        <div className="border-border bg-card flex min-h-[600px] w-full justify-center overflow-hidden rounded-xl border p-2 sm:p-4">
            <div id="quran-digital-widget" className="w-full max-w-4xl" />
        </div>
    );
};
