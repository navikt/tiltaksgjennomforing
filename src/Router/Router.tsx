import * as React from 'react';
import { createBrowserRouter, Outlet } from 'react-router';

import AdvarselBannerTestversjon from '@/AdvarselBannerTestversjon/AdvarselBannerTestversjon';
import AlleredeOpprettetAvtaleProvider from '@/komponenter/alleredeOpprettetTiltak/api/AlleredeOpprettetAvtaleProvider';
import AvtaleFetcher from '@/AvtaleSide/AvtaleFetcher';
import AvtaleProvider from '@/AvtaleProvider';
import AvtaleSide from '@/AvtaleSide/AvtaleSide';
import BeslutterSide from '@/BeslutterSide/BeslutterSide';
import Informasjonsside from '@/Informasjonsside/Informasjonsside';
import InnloggingBoundary from '@/InnloggingBoundary/InnloggingBoundary';
import OpprettAvtaleArbeidsgiver from '@/OpprettAvtale/OpprettAvtaleArbeidsgiver/OpprettAvtaleArbeidsgiver';
import OpprettAvtaleVeileder from '@/OpprettAvtale/OpprettAvtaleVeileder/OpprettAvtaleVeileder';
import Oversikt from '@/Oversikt';
import RedirectEtterLogin from '@/RedirectEtterLogin';
import { FeatureToggleProvider } from '@/FeatureToggles';
import { FeilVarselProvider } from '@/FeilVarselProvider';
import { NotifikasjonWidgetProvider } from '@/NotifikasjonWidgetProvider';
import { VarselOmNedetid } from '@/InnloggingBoundary/VarselOmNedetid';
import ErrorBoundary from '@/komponenter/ErrorBoundary';
import AvtaleKontroll from '@/AvtaleSide/AvtaleKontroll';
import InnblikkSporing from '@/sporing/InnblikkSporing';
import SporingInfo from '@/sporing/SporingInfo';

import AvtaleRouteError from './AvtaleRouteError';
import OversiktRouteError from './OversiktRouteError';
import IkkeFunnet404 from './IkkeFunnet404';
import { Path } from './path';

export const basename = '/tiltaksgjennomforing';

const router = createBrowserRouter(
    [
        {
            path: Path.OVERSIKT,
            element: (
                <ErrorBoundary>
                    <InnblikkSporing />
                    <AdvarselBannerTestversjon />
                    <VarselOmNedetid />
                    <Outlet />
                    <SporingInfo />
                </ErrorBoundary>
            ),
            children: [
                {
                    path: '/*',
                    element: <IkkeFunnet404 />,
                },
                {
                    path: Path.INFORMASJONSSIDE,
                    element: <Informasjonsside />,
                },
                {
                    path: Path.OVERSIKT,
                    element: (
                        <FeilVarselProvider>
                            <InnloggingBoundary>
                                <FeatureToggleProvider>
                                    <RedirectEtterLogin>
                                        <AlleredeOpprettetAvtaleProvider>
                                            <NotifikasjonWidgetProvider>
                                                <Outlet />
                                            </NotifikasjonWidgetProvider>
                                        </AlleredeOpprettetAvtaleProvider>
                                    </RedirectEtterLogin>
                                </FeatureToggleProvider>
                            </InnloggingBoundary>
                        </FeilVarselProvider>
                    ),
                    errorElement: <OversiktRouteError />,
                    children: [
                        {
                            path: Path.OVERSIKT,
                            element: <Oversikt />,
                        },
                        {
                            path: Path.OPPRETT_AVTALE,
                            element: <OpprettAvtaleVeileder />,
                        },
                        {
                            path: Path.OPPRETT_AVTALE_ARBEIDSGIVER,
                            element: <OpprettAvtaleArbeidsgiver />,
                        },
                        {
                            path: Path.AVTALE,
                            element: (
                                <AvtaleProvider>
                                    <AvtaleKontroll>
                                        <AvtaleFetcher>
                                            <Outlet />
                                        </AvtaleFetcher>
                                    </AvtaleKontroll>
                                </AvtaleProvider>
                            ),
                            errorElement: <AvtaleRouteError />,
                            children: [
                                {
                                    path: Path.AVTALE,
                                    element: <AvtaleSide />,
                                },
                                {
                                    path: Path.AVTALE_STEG,
                                    element: <AvtaleSide />,
                                },
                                {
                                    path: Path.AVTALE_BESLUTTER,
                                    element: <BeslutterSide />,
                                },
                                {
                                    path: Path.AVTALE_BESLUTTER_TILSKUDDSPERIODE,
                                    element: <BeslutterSide />,
                                },
                            ],
                        },
                    ],
                },
            ],
        },
    ],
    { basename },
);

export default router;
