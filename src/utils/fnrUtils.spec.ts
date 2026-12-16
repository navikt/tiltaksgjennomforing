import { expect, test } from 'vitest';
import { erUnder18, genererFnrdatostringFraFnr } from '@/utils/fnrUtils';

test('skal slå false fordi person er over 18 år', () => {
    const bursdagDato: string = '01928802279';
    expect(erUnder18(bursdagDato)).toBe(false);
});

test('skal slå true fordi person er under 18 år', () => {
    const bursdagDato: string = '07862376646';
    expect(erUnder18(bursdagDato)).toBe(true);
});

test('skal hente fødselsdato fra syntetisk fødselsnummer med måned + 80', () => {
    expect(genererFnrdatostringFraFnr('01928802279').isoDatostring).toBe('1988-12-01');
});

test('skal hente fødselsdato fra syntetisk fødselsnummer med måned + 40', () => {
    expect(genererFnrdatostringFraFnr('01528802296').isoDatostring).toBe('1988-12-01');
});
