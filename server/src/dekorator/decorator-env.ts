import type { DecoratorEnvProps } from '@navikt/nav-dekoratoren-moduler/ssr';

import { ENV } from '../config';

// DECORATOR_LOCAL_URL brukes bare når appen kjører uten tilgang til nav.no, for eksempel i et lokalt
// kind-cluster med en mock av dekoratøren. Ellers velges dekoratøren etter miljø som før.
export const decoratorEnvProps = (): DecoratorEnvProps =>
    process.env.DECORATOR_LOCAL_URL ? { env: 'localhost', localUrl: process.env.DECORATOR_LOCAL_URL } : { env: ENV };
