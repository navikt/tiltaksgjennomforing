import { createProxyMiddleware } from 'http-proxy-middleware';
import { Express } from 'express';

import { MODIACONTEXTHOLDER_API_SCOPE } from '../config';
import { beskrivTokenfeil, requestOboToken } from '../auth';

export function setup(app: Express) {
    app.use(
        '/modiacontextholder',
        async (req, res, next) => {
            try {
                const accessToken = await requestOboToken(MODIACONTEXTHOLDER_API_SCOPE, req);
                req.headers.authorization = `Bearer ${accessToken}`;
                next();
            } catch (e) {
                console.error('Klarte ikke å hente token til modiacontextholder:', beskrivTokenfeil(e));
                res.sendStatus(500);
            }
        },
        createProxyMiddleware({
            target: 'http://modiacontextholder.personoversikt',
            followRedirects: false,
            changeOrigin: true,
        }),
    );
}
