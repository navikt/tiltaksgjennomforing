import { useFeatureToggles } from '@/FeatureToggles';
import { InkluderingstilskuddsutgiftType } from '@/types/avtale';
import { ReactNode } from 'react';
import TilskuddsutgiftSkjemaGammel from './TilskuddsutgiftSkjemaGammel';
import TilskuddsutgiftSkjemaNy from './TilskuddsutgiftSkjemaNy';

export type Props = {
    leggTilTilskuddsutgift: (
        navn: string,
        beløp: number,
        beskrivelse: string,
        startdato: string,
        sluttdato: string,
        type?: InkluderingstilskuddsutgiftType,
    ) => void;
    avtaleStartDato?: string;
    avtaleSluttDato?: string;
    totalBeløp: number;
    inkluderingstilskuddSats: number;
    onLagret?: () => void;
    onAvbryt?: () => void;
    lagretekst?: string;
    children?: (deler: { felter: ReactNode; knapper: ReactNode }) => ReactNode;
};

const TilskuddsutgiftSkjema = (props: Props) => {
    const { inkluderingstilskuddAvtale } = useFeatureToggles();

    return inkluderingstilskuddAvtale ? (
        <TilskuddsutgiftSkjemaNy {...props} />
    ) : (
        <TilskuddsutgiftSkjemaGammel {...props} />
    );
};

export default TilskuddsutgiftSkjema;
