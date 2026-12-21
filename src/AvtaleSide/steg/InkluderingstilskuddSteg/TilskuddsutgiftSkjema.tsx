import { useFeatureToggles } from '@/FeatureToggles';
import { Inkluderingstilskuddsutgift, InkluderingstilskuddsutgiftType } from '@/types/avtale';
import { ReactNode } from 'react';
import TilskuddsutgiftSkjemaGammel from './TilskuddsutgiftSkjemaGammel';
import TilskuddsutgiftSkjemaNy from './TilskuddsutgiftSkjemaNy';

export type Props = {
    defaultVerdi?: Inkluderingstilskuddsutgift;
    onLagre: (utgift: Inkluderingstilskuddsutgift) => Promise<void> | void;
    avtaleStartDato?: string;
    avtaleSluttDato?: string;
    totalBeløp: number;
    inkluderingstilskuddSats: number;
    onLukk?: () => void;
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
