import { matchPath } from 'react-router';
import { basename, Path } from '@/Router';
import { Rolle } from '@/types/innlogget-bruker';

export const SPORING_ORIGIN = 'Tiltaksgjennomforing';
export const SPORING_SCRIPT_ID = 'reops-sporing-script';
export const SPORING_SCRIPT_SRC_PROD = 'https://cdn.nav.no/team-researchops/sporing/sporing.js';
export const SPORING_SCRIPT_SRC_DEV = 'https://cdn.nav.no/team-researchops/sporing/sporing-dev.js';
export const SPORING_ID_PROD = 'bcc79a56-3b7a-4605-8a1e-11f88fadfe55';
export const SPORING_ID_DEV = '2de61850-9e3a-4186-a321-73c6a1398872';
export const SPORING_ID_INTERN_PROD = '96b1baab-b026-4e16-86d7-f84b63e5c825';
export const SPORING_ID_INTERN_DEV = 'c76ee4a2-0f48-4123-8bca-858841998da3';

export type Sporingsflate = 'intern' | 'ekstern';

const NETTSTED_ID_FOR_FLATE: Record<Sporingsflate, { dev: string; prod: string }> = {
    ekstern: { dev: SPORING_ID_DEV, prod: SPORING_ID_PROD },
    intern: { dev: SPORING_ID_INTERN_DEV, prod: SPORING_ID_INTERN_PROD },
};

const INTERNE_ROLLER: Rolle[] = ['VEILEDER', 'BESLUTTER'];
const PROD_VERTER = ['arbeidsgiver.nav.no', 'tiltaksgjennomforing.intern.nav.no'];

export type PageType =
    | 'oversikt'
    | 'informasjonsside'
    | 'opprett-avtale-veileder'
    | 'opprett-avtale-arbeidsgiver'
    | 'avtale'
    | 'avtale-steg'
    | 'avtale-beslutter'
    | 'avtale-beslutter-tilskuddsperiode'
    | 'ukjent-side';

const sider: Array<{ path: string; sideType: PageType }> = [
    { path: Path.OVERSIKT, sideType: 'oversikt' },
    { path: Path.INFORMASJONSSIDE, sideType: 'informasjonsside' },
    { path: Path.OPPRETT_AVTALE, sideType: 'opprett-avtale-veileder' },
    { path: Path.OPPRETT_AVTALE_ARBEIDSGIVER, sideType: 'opprett-avtale-arbeidsgiver' },
    { path: Path.AVTALE_BESLUTTER_TILSKUDDSPERIODE, sideType: 'avtale-beslutter-tilskuddsperiode' },
    { path: Path.AVTALE_BESLUTTER, sideType: 'avtale-beslutter' },
    { path: Path.AVTALE_STEG, sideType: 'avtale-steg' },
    { path: Path.AVTALE, sideType: 'avtale' },
];

export function hentSidetype(stiNavn: string): PageType {
    const sti = stiNavn.replace(basename, '') || '/';
    const treff = sider.find(({ path }) => matchPath({ path: path, end: true }, sti));
    return treff?.sideType ?? 'ukjent-side';
}

export function hentSporingsflate(rolle: Rolle): Sporingsflate {
    return INTERNE_ROLLER.includes(rolle) ? 'intern' : 'ekstern';
}

export function hentNettstedId(vertnavn: string, flate: Sporingsflate): string | undefined {
    const nettstedId = NETTSTED_ID_FOR_FLATE[flate];
    if (erDevMiljo(vertnavn)) {
        return nettstedId.dev;
    }
    if (erProdMiljo(vertnavn)) {
        return nettstedId.prod;
    }
    return undefined;
}

export function hentSporingsSkriptUrl(vertnavn: string): string {
    return erProdMiljo(vertnavn) ? SPORING_SCRIPT_SRC_PROD : SPORING_SCRIPT_SRC_DEV;
}

const OFFENTLIGE_SIDER: PageType[] = ['informasjonsside', 'ukjent-side'];

export function erOffentligSide(stiNavn: string): boolean {
    return OFFENTLIGE_SIDER.includes(hentSidetype(stiNavn));
}

let sporingsRolle: Rolle = 'INGEN_ROLLE';
// Huskes når rollen nullstilles, for eksempel når brukeren går fra innlogget del til en offentlig side.
let sisteKjenteSporingsflate: Sporingsflate | undefined = undefined;
const rolleLyttere = new Set<() => void>();

function varsleRolleLyttere(): void {
    rolleLyttere.forEach((lytter) => lytter());
}

export function settSporingsRolle(rolle: Rolle): void {
    sporingsRolle = rolle;
    sisteKjenteSporingsflate = hentSporingsflate(rolle);
    varsleRolleLyttere();
}

export function nullstillSporingsRolle(): void {
    sporingsRolle = 'INGEN_ROLLE';
    varsleRolleLyttere();
}

export function hentSisteKjenteSporingsflate(): Sporingsflate | undefined {
    return sisteKjenteSporingsflate;
}

// Brukes i tester for å starte fra en ny sideinnlasting.
export function glemSisteKjenteSporingsflate(): void {
    sisteKjenteSporingsflate = undefined;
    varsleRolleLyttere();
}

export function abonnerPaSporingsRolle(lytter: () => void): () => void {
    rolleLyttere.add(lytter);
    return () => {
        rolleLyttere.delete(lytter);
    };
}

export function hentSporingsRolle(): Rolle {
    return sporingsRolle;
}

type BeforeSendAnalytics = (type: string, payload: Record<string, unknown>) => Record<string, unknown>;

export function preInnsending(): BeforeSendAnalytics {
    return (_type, payload) => {
        const nestePayload = { ...payload };

        if (typeof nestePayload.url === 'string') {
            nestePayload.url = maskerSporingsVerdi(nestePayload.url);
        }

        if (typeof nestePayload.referrer === 'string') {
            nestePayload.referrer = maskerSporingsVerdi(nestePayload.referrer);
        }

        if (typeof nestePayload.title === 'string') {
            nestePayload.title = maskerSporingsVerdi(nestePayload.title);
        }

        const eksisterendeData =
            typeof payload.data === 'object' && payload.data !== null && !Array.isArray(payload.data)
                ? payload.data
                : {};
        nestePayload.data = {
            ...eksisterendeData,
            origin: SPORING_ORIGIN,
            pageType: hentSidetype(window.location.pathname),
            role: sporingsRolle.toLowerCase(),
        };

        return nestePayload;
    };
}

export function maskerSporingsVerdi(verdi: string): string {
    const maskertNavIdent = verdi.replace(/[A-Za-z]\d{6}/g, '*******');
    return maskertNavIdent.replace(/\b\d{11}\b/g, '***********');
}

export function hentGjeldendeSamtykke() {
    return (
        window.webStorageController?.getCurrentConsent() ?? {
            consent: { analytics: false, surveys: false },
        }
    );
}

export function deaktiverSporing(): void {
    try {
        window.localStorage.setItem('sporing.disabled', '1');
    } catch {
        // setItem kan kaste feil hvis lagring er fullt eller blokkert av strengere cookie settings
    }
}

export function aktiverSporing(): void {
    try {
        window.localStorage.removeItem('sporing.disabled');
    } catch {
        return;
    }
}

export function erSporingDeaktivert(): boolean {
    return window.localStorage.getItem('sporing.disabled') === '1';
}

function erProdMiljo(vertnavn: string): boolean {
    return PROD_VERTER.includes(vertnavn);
}

function erDevMiljo(vertsnavn: string): boolean {
    return (
        vertsnavn === 'localhost' ||
        vertsnavn === '127.0.0.1' ||
        vertsnavn.includes('.dev.nav.no') ||
        vertsnavn.includes('.dev.intern.nav.no')
    );
}
