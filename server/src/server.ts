import cookieParser from 'cookie-parser';
import express, { Express, Handler } from 'express';
import helmet from 'helmet';
import path from 'path';
import { buildCspHeader } from '@navikt/nav-dekoratoren-moduler/ssr';

import { PORT, ENABLE_EXTERNAL_MENU, ENABLE_INTERNAL_MENU } from './config';
import { decoratorEnvProps } from './dekorator/decorator-env';
import * as appMedModiaDekoratoren from './dekorator/appMedModiaDekoratoren';
import * as appMedNavDekoratoren from './dekorator/appMedNavDekoratoren';
import { initializePath, BASEPATH, STATIC_PATHS } from './paths/setupPath';
import { setupRoutes } from './routes';
import compression from 'compression';

const indexPath = path.resolve(__dirname, '../client', 'index.html');

const eksternCspMiddleware = (): Handler => {
    let csp: string;

    return async (_, res, next) => {
        if (!csp) {
            csp = await buildCspHeader(
                {
                    'script-src': ["'self'", 'https://cdn.nav.no'],
                    'connect-src': [
                        "'self'",
                        'https://reops-event-proxy.nav.no',
                        'https://reops-event-proxy.ekstern.dev.nav.no',
                    ],
                },
                decoratorEnvProps(),
            );
        }
        res.setHeader('Content-Security-Policy', csp);
        next();
    };
};

const node: Express = express();
node.use(cookieParser());
node.use(compression());
node.disable('x-powered-by');

if (ENABLE_EXTERNAL_MENU) {
    node.use(helmet({ contentSecurityPolicy: false }));
    node.use(eksternCspMiddleware());
} else {
    node.use(
        helmet({
            contentSecurityPolicy: {
                useDefaults: true,
                directives: {
                    'default-src': ["'self'", 'wss://*.nav.no', '*.nav.no'],
                    'script-src': ["'self'", '*.nav.no', '*.adeo.no', 'https://cdn.nav.no', "'unsafe-inline'"],
                    'connect-src': [
                        "'self'",
                        '*.nav.no',
                        'wss://modiacontextholder.intern.nav.no',
                        'wss://modiacontextholder.intern.dev.nav.no',
                    ],
                    'style-src': ["'self'", '*.nav.no', '*.adeo.no', "'unsafe-inline'"],
                    'font-src': ["'self'", '*.nav.no', 'data:'],
                    'img-src': ["'self'", '*.nav.no'],
                },
            },
        }),
    );
}

async function startServer(): Promise<void> {
    initializePath(node);
    setStaticPath();

    setupRoutes(node);

    console.log('ferdig med oauth client setup.');

    if (ENABLE_EXTERNAL_MENU) {
        await startMedNavDekoratoren();
    } else if (ENABLE_INTERNAL_MENU) {
        await startMedModiaDekoratoren();
    } else {
        await startLabs();
    }

    node.listen(PORT, () => console.log('server listening on port', PORT));
}

async function startMedNavDekoratoren() {
    console.log('Starter med nav-dekoratør...');
    node.get(['/tiltaksgjennomforing/', '/tiltaksgjennomforing/*splat'], (req, res) =>
        appMedNavDekoratoren.getNavdekoratoren(indexPath, req, res),
    );
}

async function startMedModiaDekoratoren() {
    console.log('Starter med modia-dekoratør...');
    node.get(['/{*splat}', '/tiltaksgjennomforing/', '/tiltaksgjennomforing/*splat'], (req, res) =>
        appMedModiaDekoratoren.getModiaDekoratoren(indexPath, req, res),
    );
}

async function startLabs() {
    console.log('Starter i labs-modus...');
    node.get(['/tiltaksgjennomforing/', '/tiltaksgjennomforing/*splat'], (_, res) => {
        res.sendFile(path.resolve(__dirname, '../client', 'index.html'));
    });
}

function setStaticPath(): void {
    node.use(express.static(BASEPATH), express.static(path.resolve(__dirname, '../client')));
    STATIC_PATHS.forEach((staticpath: string) =>
        node.use(
            BASEPATH.concat(staticpath),
            express.static(path.resolve(__dirname, '../client', '.'.concat(staticpath))),
        ),
    );
}

startServer()
    .then(() => console.log('server started successfully'))
    .catch((err) => console.error('server failed to start, with error: ', err));
