import { useEffect, useState, useSyncExternalStore } from 'react';
import { awaitDecoratorData } from '@navikt/nav-dekoratoren-moduler';
import {
    preInnsending,
    hentGjeldendeSamtykke,
    hentSporingsSkriptUrl,
    SPORING_SCRIPT_ID,
    SPORING_ORIGIN,
    deaktiverSporing,
    aktiverSporing,
    abonnerPaSporingsRolle,
    erOffentligSide,
    hentSporingsflate,
    hentNettstedId,
    hentSporingsRolle,
    hentSisteKjenteSporingsflate,
} from './sporing';
import { useInternSporingAktiv } from './internSporingsvalg';

function InnblikkSporing() {
    const [harGittSamtykke, setHarGittSamtykke] = useState(false);
    const rolle = useSyncExternalStore(abonnerPaSporingsRolle, hentSporingsRolle);
    const internSporingAktiv = useInternSporingAktiv();
    const sisteKjenteFlate = useSyncExternalStore(abonnerPaSporingsRolle, hentSisteKjenteSporingsflate);

    useEffect(() => {
        let aktiv = true;

        const synkroniserSamtykke = () => {
            setHarGittSamtykke(hentGjeldendeSamtykke().consent.analytics);
        };

        void (async () => {
            try {
                await awaitDecoratorData();
                if (!aktiv) {
                    return;
                }
                synkroniserSamtykke();
            } catch {
                if (!aktiv) {
                    return;
                }
            }
        })();

        window.addEventListener('consentAllWebStorage', synkroniserSamtykke);
        window.addEventListener('refuseOptionalWebStorage', synkroniserSamtykke);

        return () => {
            aktiv = false;
            window.removeEventListener('consentAllWebStorage', synkroniserSamtykke);
            window.removeEventListener('refuseOptionalWebStorage', synkroniserSamtykke);
        };
    }, []);

    useEffect(() => {
        const vertnavn = window.location.hostname;
        // Når brukeren går fra innlogget del til en offentlig side, blir rollen ukjent.
        // Da bruker vi siste kjente flate, slik at sporingsvalget for flaten fortsatt gjelder.
        const flate = sisteKjenteFlate ?? hentSporingsflate(rolle);
        // Ekstern flate bruker samtykke fra nav.no-dekoratøren. Intern flate bruker eget sporingsvalg.
        const sporingTillatt = flate === 'intern' ? internSporingAktiv : harGittSamtykke;

        if (!sporingTillatt) {
            deaktiverSporing();
            return;
        }

        // Ved første innlasting venter vi med skriptet til rollen er kjent, slik at første sidevisning får riktig rolle.
        if (!sisteKjenteFlate && !erOffentligSide(window.location.pathname)) {
            return;
        }

        const nettstedsId = hentNettstedId(vertnavn, flate);
        const skriptUrl = hentSporingsSkriptUrl(vertnavn);

        aktiverSporing();

        const eksisterendeSkript = document.getElementById(SPORING_SCRIPT_ID) as HTMLScriptElement | null;

        if (!nettstedsId) {
            return;
        }

        if (!window.beforeSendAnalytics) {
            window.beforeSendAnalytics = preInnsending();
        }

        if (eksisterendeSkript) {
            return;
        }

        const skript = document.createElement('script');
        skript.id = SPORING_SCRIPT_ID;
        skript.defer = true;
        skript.src = skriptUrl;
        skript.setAttribute('data-website-id', nettstedsId);
        skript.setAttribute('data-exclude-search', 'true');
        skript.setAttribute('data-before-send', 'beforeSendAnalytics');
        skript.setAttribute('data-tag', SPORING_ORIGIN);
        document.head.appendChild(skript);
    }, [harGittSamtykke, rolle, sisteKjenteFlate, internSporingAktiv]);

    useEffect(() => {
        return () => {
            const skript = document.getElementById(SPORING_SCRIPT_ID);
            skript?.remove();
            delete window.sporing;
            delete window.beforeSendAnalytics;
        };
    }, []);

    return null;
}

export default InnblikkSporing;
