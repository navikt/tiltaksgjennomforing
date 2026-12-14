import { InkluderingstilskuddsutgiftType } from '@/types/avtale';
import { Button, Heading, InfoCard, Modal, VStack } from '@navikt/ds-react';
import { useState } from 'react';
import TilskuddsutgiftSkjema from './TilskuddsutgiftSkjema';
import { ExclamationmarkTriangleIcon } from '@navikt/aksel-icons';
import { useFeatureToggles } from '@/FeatureToggles';

type Props = {
    setIRedigeringsmodus: (iModus: boolean) => void;
    iRegideringsmodus: boolean;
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
};

const OpprettEnTilskuddsutgift = (props: Props) => {
    const {
        iRegideringsmodus,
        setIRedigeringsmodus,
        leggTilTilskuddsutgift,
        totalBeløp,
        inkluderingstilskuddSats,
        avtaleStartDato,
        avtaleSluttDato,
    } = props;

    const { inkluderingstilskuddAvtale } = useFeatureToggles();
    const [leggertilTilskuddsutgift, setLeggertilTilskuddsutgift] = useState(false);

    const lukkModal = () => {
        setLeggertilTilskuddsutgift(false);
        setIRedigeringsmodus(false);
    };

    const manglerAvtaleStartOgSlutt = inkluderingstilskuddAvtale ? !avtaleStartDato || !avtaleSluttDato : false;

    return (
        <VStack gap="space-32" align="start">
            <Heading level="2" size="medium">
                Legg til utgift
            </Heading>
            {manglerAvtaleStartOgSlutt && (
                <InfoCard data-color="warning">
                    <InfoCard.Message icon={<ExclamationmarkTriangleIcon aria-hidden />}>
                        Du må fylle ut startdato og sluttdato for avtalen før du kan legge til utgifter
                    </InfoCard.Message>
                </InfoCard>
            )}
            <Button
                type="button"
                variant="secondary"
                disabled={iRegideringsmodus || manglerAvtaleStartOgSlutt}
                onClick={() => {
                    setIRedigeringsmodus(true);
                    setLeggertilTilskuddsutgift(true);
                }}
            >
                Legg til utgift
            </Button>
            <Modal open={leggertilTilskuddsutgift} onClose={lukkModal} header={{ heading: 'Ny utgift' }} width="medium">
                {leggertilTilskuddsutgift && (
                    <TilskuddsutgiftSkjema
                        leggTilTilskuddsutgift={leggTilTilskuddsutgift}
                        totalBeløp={totalBeløp}
                        inkluderingstilskuddSats={inkluderingstilskuddSats}
                        avtaleStartDato={avtaleStartDato}
                        avtaleSluttDato={avtaleSluttDato}
                        lagretekst="Lagre"
                        onLagret={lukkModal}
                        onAvbryt={lukkModal}
                    >
                        {({ felter, knapper }) => (
                            <>
                                <Modal.Body>{felter}</Modal.Body>
                                <Modal.Footer>{knapper}</Modal.Footer>
                            </>
                        )}
                    </TilskuddsutgiftSkjema>
                )}
            </Modal>
        </VStack>
    );
};

export default OpprettEnTilskuddsutgift;
