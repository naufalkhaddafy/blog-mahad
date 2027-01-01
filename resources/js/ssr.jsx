import { createInertiaApp } from '@inertiajs/react';
import createServer from '@inertiajs/react/server';
import ReactDOMServer from 'react-dom/server';
import { route } from 'ziggy-js';

const appName = import.meta.env.VITE_APP_NAME || 'Kajian Islam Sangatta';

const ssrPages = import.meta.glob(
    ['./pages/Blogs/**/*.tsx', './pages/Error.tsx', './pages/auth/**/*.tsx'],
    { eager: true },
);

createServer((page) =>
    createInertiaApp({
        page,
        render: ReactDOMServer.renderToString,
        title: (title) => (title ? `${title} - ${appName}` : appName),
        resolve: (name) => ssrPages[`./pages/${name}.tsx`],
        setup: ({ App, props }) => {
            const ziggyConfig = page.props.ziggy;
            if (ziggyConfig) {
                globalThis.route = (name, params, absolute) =>
                    route(name, params, absolute, {
                        ...ziggyConfig,
                        location: new URL(ziggyConfig.location),
                    });
            }

            return <App {...props} />;
        },
    }),
);
