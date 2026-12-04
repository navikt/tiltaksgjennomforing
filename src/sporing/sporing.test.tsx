import { act, cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, expect, test, vi } from 'vitest';
import InnblikkSporing from './InnblikkSporing';
import {
    preInnsending,
    hentGjeldendeSamtykke,
    hentSidetype,
    hentSporingsSkriptUrl,
    maskerSporingsVerdi,
    SPORING_ID_DEV,
    SPORING_ORIGIN,
    SPORING_SCRIPT_SRC_DEV,
    SPORING_SCRIPT_SRC_PROD,
    SPORING_ID_PROD,
    SPORING_ID_INTERN_DEV,
    SPORING_ID_INTERN_PROD,
    hentSporingsflate,
    hentNettstedId,
    aktiverSporing,
    erSporingDeaktivert,
    settSporingsRolle,
    nullstillSporingsRolle,
    glemSisteKjenteSporingsflate,
} from './sporing';
import { erInternSporingAktiv, settInternSporingsvalg } from './internSporingsvalg';
import SporingInfo from './SporingInfo';
import { awaitDecoratorData } from '@navikt/nav-dekoratoren-moduler';

afterEach(() => {
    cleanup();
    document.head.querySelectorAll('#reops-sporing-script').forEach((node) => node.remove());
    aktiverSporing();
    nullstillSporingsRolle();
    glemSisteKjenteSporingsflate();
    window.localStorage.clear();
    window.history.replaceState(null, '', '/');
    vi.restoreAllMocks();
    delete window.__DECORATOR_DATA__;
    delete window.webStorageController;
    delete window.sporing;
    delete window.beforeSendAnalytics;
});

test('mapper ruter til sidetype', () => {
    expect(hentSidetype('/tiltaksgjennomforing/')).toBe('oversikt');
    expect(hentSidetype('/tiltaksgjennomforing/informasjonsside')).toBe('informasjonsside');
    expect(hentSidetype('/tiltaksgjennomforing/avtale/123/kontaktinformasjon')).toBe('avtale-steg');
    expect(hentSidetype('/tiltaksgjennomforing/hva-er-dette')).toBe('ukjent-side');
});

test('bruker riktig skriptkilde per miljø', () => {
    expect(hentSporingsSkriptUrl('localhost')).toBe(SPORING_SCRIPT_SRC_DEV);
    expect(hentSporingsSkriptUrl('tiltaksgjennomforing.intern.dev.nav.no')).toBe(SPORING_SCRIPT_SRC_DEV);
    expect(hentSporingsSkriptUrl('arbeidsgiver.nav.no')).toBe(SPORING_SCRIPT_SRC_PROD);
    expect(hentSporingsSkriptUrl('tiltaksgjennomforing.intern.nav.no')).toBe(SPORING_SCRIPT_SRC_PROD);
});

test('velger flate etter rolle', () => {
    expect(hentSporingsflate('VEILEDER')).toBe('intern');
    expect(hentSporingsflate('BESLUTTER')).toBe('intern');
    expect(hentSporingsflate('ARBEIDSGIVER')).toBe('ekstern');
    expect(hentSporingsflate('DELTAKER')).toBe('ekstern');
    expect(hentSporingsflate('MENTOR')).toBe('ekstern');
    expect(hentSporingsflate('INGEN_ROLLE')).toBe('ekstern');
});

test('velger sporingskode etter flate og miljø', () => {
    expect(hentNettstedId('arbeidsgiver.nav.no', 'ekstern')).toBe(SPORING_ID_PROD);
    expect(hentNettstedId('tiltaksgjennomforing.ekstern.dev.nav.no', 'ekstern')).toBe(SPORING_ID_DEV);
    expect(hentNettstedId('tiltaksgjennomforing.intern.nav.no', 'intern')).toBe(SPORING_ID_INTERN_PROD);
    expect(hentNettstedId('tiltaksgjennomforing.intern.dev.nav.no', 'intern')).toBe(SPORING_ID_INTERN_DEV);
    expect(hentNettstedId('tiltaksgjennomforing-labs.ekstern.dev.nav.no', 'intern')).toBe(SPORING_ID_INTERN_DEV);
    expect(hentNettstedId('localhost', 'ekstern')).toBe(SPORING_ID_DEV);
    expect(hentNettstedId('localhost', 'intern')).toBe(SPORING_ID_INTERN_DEV);
    expect(hentNettstedId('ukjent.nav.no', 'ekstern')).toBeUndefined();
    expect(hentNettstedId('ukjent.nav.no', 'intern')).toBeUndefined();
});

test('intern bruker sporer uten dekoratørsamtykke, og kan skru det av', async () => {
    settSporingsRolle('VEILEDER');
    const appendSpion = vi.spyOn(document.head, 'appendChild').mockImplementation((node: Node) => node);

    render(
        <MemoryRouter initialEntries={['/tiltaksgjennomforing/']}>
            <InnblikkSporing />
        </MemoryRouter>,
    );

    await waitFor(() => expect(appendSpion).toHaveBeenCalledTimes(1));
    const skript = appendSpion.mock.calls[0][0] as HTMLScriptElement;
    expect(skript.getAttribute('data-website-id')).toBe(SPORING_ID_INTERN_DEV);
    expect(erSporingDeaktivert()).toBe(false);

    act(() => settInternSporingsvalg(false));
    await waitFor(() => expect(erSporingDeaktivert()).toBe(true));

    act(() => settInternSporingsvalg(true));
    await waitFor(() => expect(erSporingDeaktivert()).toBe(false));
});

test('intern bruker beholder sporing når rollen blir ukjent etter navigering, og kan fortsatt skru den av', async () => {
    settSporingsRolle('VEILEDER');
    vi.spyOn(document.head, 'appendChild').mockImplementation((node: Node) => node);

    render(
        <MemoryRouter initialEntries={['/tiltaksgjennomforing/']}>
            <InnblikkSporing />
        </MemoryRouter>,
    );

    await waitFor(() => expect(erSporingDeaktivert()).toBe(false));

    // Simulerer at InnloggingBoundary unmountes, for eksempel ved navigering til informasjonssiden.
    act(() => nullstillSporingsRolle());
    expect(erSporingDeaktivert()).toBe(false);
    expect(window.beforeSendAnalytics?.('event', {})).toMatchObject({ data: { role: 'ingen_rolle' } });

    act(() => settInternSporingsvalg(false));
    await waitFor(() => expect(erSporingDeaktivert()).toBe(true));
});

test('laster ikke skript for intern bruker som allerede har skrudd av sporing', async () => {
    settInternSporingsvalg(false);
    settSporingsRolle('VEILEDER');
    const appendSpion = vi.spyOn(document.head, 'appendChild').mockImplementation((node: Node) => node);

    render(
        <MemoryRouter initialEntries={['/tiltaksgjennomforing/']}>
            <InnblikkSporing />
        </MemoryRouter>,
    );

    await waitFor(() => expect(erSporingDeaktivert()).toBe(true));
    expect(appendSpion).not.toHaveBeenCalled();
});

test('ekstern bruker sporer ikke uten dekoratørsamtykke, selv om intern sporing er på', async () => {
    settSporingsRolle('ARBEIDSGIVER');
    window.__DECORATOR_DATA__ = {};
    window.webStorageController = {
        getCurrentConsent: () => ({ consent: { analytics: false, surveys: false } }),
    };
    const appendSpion = vi.spyOn(document.head, 'appendChild').mockImplementation((node: Node) => node);

    render(
        <MemoryRouter initialEntries={['/tiltaksgjennomforing/']}>
            <InnblikkSporing />
        </MemoryRouter>,
    );

    await act(async () => {
        await awaitDecoratorData();
    });
    expect(erSporingDeaktivert()).toBe(true);
    expect(appendSpion).not.toHaveBeenCalled();
});

test('viser sporingsbryter for intern bruker også etter navigering ut av innlogget del', () => {
    const { queryByRole } = render(<SporingInfo />);
    expect(queryByRole('checkbox', { name: 'Samle statistikk' })).toBeNull();

    act(() => settSporingsRolle('VEILEDER'));
    expect(queryByRole('checkbox', { name: 'Samle statistikk' })).not.toBeNull();

    act(() => nullstillSporingsRolle());
    expect(queryByRole('checkbox', { name: 'Samle statistikk' })).not.toBeNull();
});

test('viser ikke sporingsbryter for ekstern bruker', () => {
    const { queryByRole } = render(<SporingInfo />);

    act(() => settSporingsRolle('ARBEIDSGIVER'));
    expect(queryByRole('checkbox', { name: 'Samle statistikk' })).toBeNull();
});

test('sporingsbryteren lagrer valget til brukeren', () => {
    settSporingsRolle('VEILEDER');
    const { getByRole } = render(<SporingInfo />);
    const bryter = getByRole('checkbox', { name: 'Samle statistikk' }) as HTMLInputElement;
    expect(bryter.checked).toBe(true);

    fireEvent.click(bryter);
    expect(erInternSporingAktiv()).toBe(false);
    expect(bryter.checked).toBe(false);

    fireEvent.click(bryter);
    expect(erInternSporingAktiv()).toBe(true);
});

test('maskerer identifikatorer fra URL', () => {
    expect(maskerSporingsVerdi('https://example.test/?fnr=12345678901&navident=A123456')).toBe(
        'https://example.test/?fnr=***********&navident=*******',
    );
});

test('preInnsending legger til origin og sidetype', () => {
    const behandler = preInnsending();
    const resultat = behandler('event', { url: 'https://example.test/?foo=bar', referrer: 'https://nav.no/A123456' });

    expect(resultat).toEqual({
        url: 'https://example.test/?foo=bar',
        referrer: 'https://nav.no/*******',
        data: {
            origin: SPORING_ORIGIN,
            pageType: 'oversikt',
            role: 'ingen_rolle',
        },
    });
});

test('preInnsending maskerer identifikatorer i sidetittel', () => {
    const behandler = preInnsending();
    const resultat = behandler('event', { title: 'Avtale for 12345678901 - A123456' });

    expect(resultat).toMatchObject({ title: 'Avtale for *********** - *******' });
});

test('preInnsending beholder hendelsesnavn og eksisterende data', () => {
    const behandler = preInnsending();
    const resultat = behandler('event', { name: 'klikk-knapp', data: { knapp: 'lagre' } });

    expect(resultat).toEqual({
        name: 'klikk-knapp',
        data: {
            knapp: 'lagre',
            origin: SPORING_ORIGIN,
            pageType: 'oversikt',
            role: 'ingen_rolle',
        },
    });
});

test('preInnsending legger til rollen til innlogget bruker', () => {
    const behandler = preInnsending();

    settSporingsRolle('ARBEIDSGIVER');
    expect(behandler('event', {})).toMatchObject({ data: { role: 'arbeidsgiver' } });

    settSporingsRolle('BESLUTTER');
    expect(behandler('event', {})).toMatchObject({ data: { role: 'beslutter' } });
});

test('henter samtykke fra dekoratøren, og regner manglende samtykke som nei', () => {
    expect(hentGjeldendeSamtykke().consent.analytics).toBe(false);

    window.webStorageController = {
        getCurrentConsent: () => ({ consent: { analytics: true, surveys: false } }),
    };
    expect(hentGjeldendeSamtykke().consent.analytics).toBe(true);
});

test('laster dev-skript etter samtykke til analyse', async () => {
    settSporingsRolle('ARBEIDSGIVER');
    window.__DECORATOR_DATA__ = {};
    window.webStorageController = {
        getCurrentConsent: () => ({ consent: { analytics: true, surveys: false } }),
    };
    const appendSpion = vi.spyOn(document.head, 'appendChild').mockImplementation((node: Node) => node);

    render(
        <MemoryRouter initialEntries={['/tiltaksgjennomforing/']}>
            <InnblikkSporing />
        </MemoryRouter>,
    );

    await waitFor(() => expect(appendSpion).toHaveBeenCalledTimes(1));
    const skript = appendSpion.mock.calls[0][0] as HTMLScriptElement;

    expect(erSporingDeaktivert()).toBe(false);
    expect(skript.src).toBe(SPORING_SCRIPT_SRC_DEV);
    expect(skript.getAttribute('data-website-id')).toBe(SPORING_ID_DEV);
    expect(skript.getAttribute('data-exclude-search')).toBe('true');
    expect(skript.getAttribute('data-before-send')).toBe('beforeSendAnalytics');
    expect(skript.getAttribute('data-tag')).toBe(SPORING_ORIGIN);
});

test('reagerer på at samtykke gis etter mount', async () => {
    settSporingsRolle('ARBEIDSGIVER');
    window.__DECORATOR_DATA__ = {};
    let analyticsConsent = false;
    window.webStorageController = {
        getCurrentConsent: () => ({ consent: { analytics: analyticsConsent, surveys: false } }),
    };
    const appendSpion = vi.spyOn(document.head, 'appendChild').mockImplementation((node: Node) => node);

    render(
        <MemoryRouter initialEntries={['/tiltaksgjennomforing/']}>
            <InnblikkSporing />
        </MemoryRouter>,
    );

    expect(appendSpion).not.toHaveBeenCalled();
    await waitFor(() => expect(erSporingDeaktivert()).toBe(true));

    analyticsConsent = true;
    window.dispatchEvent(new Event('consentAllWebStorage'));

    await waitFor(() => expect(appendSpion).toHaveBeenCalledTimes(1));
    expect(erSporingDeaktivert()).toBe(false);
});

test('deaktiverer sporing når samtykke tilbakekalles etter init', async () => {
    settSporingsRolle('ARBEIDSGIVER');
    window.__DECORATOR_DATA__ = {};
    let analyticsConsent = true;
    window.webStorageController = {
        getCurrentConsent: () => ({ consent: { analytics: analyticsConsent, surveys: false } }),
    };

    render(
        <MemoryRouter initialEntries={['/tiltaksgjennomforing/']}>
            <InnblikkSporing />
        </MemoryRouter>,
    );

    await waitFor(() => expect(document.getElementById('reops-sporing-script')).not.toBeNull());
    expect(erSporingDeaktivert()).toBe(false);

    analyticsConsent = false;
    window.dispatchEvent(new Event('refuseOptionalWebStorage'));

    await waitFor(() => expect(erSporingDeaktivert()).toBe(true));
    expect(document.getElementById('reops-sporing-script')).not.toBeNull();
});

test('rydder opp sporing-skript og globale variabler ved unmount', async () => {
    settSporingsRolle('ARBEIDSGIVER');
    window.__DECORATOR_DATA__ = {};
    window.webStorageController = {
        getCurrentConsent: () => ({ consent: { analytics: true, surveys: false } }),
    };

    const { unmount } = render(
        <MemoryRouter initialEntries={['/tiltaksgjennomforing/']}>
            <InnblikkSporing />
        </MemoryRouter>,
    );

    await waitFor(() => expect(document.getElementById('reops-sporing-script')).not.toBeNull());
    expect(window.beforeSendAnalytics).toBeTypeOf('function');

    unmount();

    expect(document.getElementById('reops-sporing-script')).toBeNull();
    expect(window.sporing).toBeUndefined();
    expect(window.beforeSendAnalytics).toBeUndefined();
});

test('venter med å laste skript til rollen er kjent på innloggede sider', async () => {
    window.__DECORATOR_DATA__ = {};
    window.webStorageController = {
        getCurrentConsent: () => ({ consent: { analytics: true, surveys: false } }),
    };
    const appendSpion = vi.spyOn(document.head, 'appendChild').mockImplementation((node: Node) => node);

    render(
        <MemoryRouter initialEntries={['/tiltaksgjennomforing/']}>
            <InnblikkSporing />
        </MemoryRouter>,
    );

    await act(async () => {
        await awaitDecoratorData();
    });
    expect(appendSpion).not.toHaveBeenCalled();
    expect(erSporingDeaktivert()).toBe(true);

    act(() => settSporingsRolle('ARBEIDSGIVER'));

    await waitFor(() => expect(appendSpion).toHaveBeenCalledTimes(1));
    expect(erSporingDeaktivert()).toBe(false);
    expect(window.beforeSendAnalytics?.('event', {})).toMatchObject({ data: { role: 'arbeidsgiver' } });
});

test('laster skript uten kjent rolle på offentlige sider', async () => {
    window.history.replaceState(null, '', '/tiltaksgjennomforing/informasjonsside');
    window.__DECORATOR_DATA__ = {};
    window.webStorageController = {
        getCurrentConsent: () => ({ consent: { analytics: true, surveys: false } }),
    };
    const appendSpion = vi.spyOn(document.head, 'appendChild').mockImplementation((node: Node) => node);

    render(
        <MemoryRouter initialEntries={['/tiltaksgjennomforing/informasjonsside']}>
            <InnblikkSporing />
        </MemoryRouter>,
    );

    await waitFor(() => expect(appendSpion).toHaveBeenCalledTimes(1));
    expect(window.beforeSendAnalytics?.('event', {})).toMatchObject({ data: { role: 'ingen_rolle' } });
});
