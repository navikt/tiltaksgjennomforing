import { useSyncExternalStore } from 'react';

// Interndelen har ikke nav.no-dekoratøren og dermed ikke samtykkebanneret.
// Sporing er på som standard, og Nav-ansatte kan skru den av selv (samme modell som tiltak-refusjon).
export const INTERN_SPORINGSVALG_KEY = 'tiltaksgjennomforing.intern-sporing';
export const INTERN_SPORINGSVALG_ENDRET = 'intern-sporingsvalg-endret';

function abonner(lytter: () => void): () => void {
    window.addEventListener(INTERN_SPORINGSVALG_ENDRET, lytter);
    window.addEventListener('storage', lytter);

    return () => {
        window.removeEventListener(INTERN_SPORINGSVALG_ENDRET, lytter);
        window.removeEventListener('storage', lytter);
    };
}

export function erInternSporingAktiv(): boolean {
    try {
        return window.localStorage.getItem(INTERN_SPORINGSVALG_KEY) !== 'av';
    } catch {
        // getItem kan kaste feil hvis lagring er blokkert. Da sporer vi ikke.
        return false;
    }
}

export function settInternSporingsvalg(aktiv: boolean): void {
    try {
        if (aktiv) {
            window.localStorage.removeItem(INTERN_SPORINGSVALG_KEY);
        } else {
            window.localStorage.setItem(INTERN_SPORINGSVALG_KEY, 'av');
        }
    } catch {
        // setItem kan kaste feil hvis lagring er fullt eller blokkert av strengere cookie settings
    }
    window.dispatchEvent(new Event(INTERN_SPORINGSVALG_ENDRET));
}

export function useInternSporingAktiv(): boolean {
    return useSyncExternalStore(abonner, erInternSporingAktiv);
}
