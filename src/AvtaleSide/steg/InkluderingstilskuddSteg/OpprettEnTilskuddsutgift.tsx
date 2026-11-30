import { InkluderingstilskuddsutgiftType } from '@/types/avtale';
import { Button, Heading, InfoCard, Modal, VStack } from '@navikt/ds-react';
import { useState } from 'react';
import TilskuddsutgiftSkjema from './TilskuddsutgiftSkjema';
import { ExclamationmarkTriangleIcon } from '@navikt/aksel-icons';

type Props = {
    setIRedigeringsmodus: (iModus: boolean) => void;
    iRegideringsmodus: boolean;
    leggTilTilskuddsutgift: (
        navn: string,
        beløp: number,
        beskrivelse: string,
        type: InkluderingstilskuddsutgiftType,
        startdato: string,
        sluttdato: string,
    ) => void;
    avtaleStartDato?: string;
    avtaleSluttDato?: string;
    totalBeløp: number;
    inkluderingstilskuddSats: number;
};

const OpprettEnTilskuddsutgift = (props: Props) => {
    const [leggertilTilskuddsutgift, setLeggertilTilskuddsutgift] = useState(false);
    const {
        iRegideringsmodus,
        setIRedigeringsmodus,
        leggTilTilskuddsutgift,
        totalBeløp,
        inkluderingstilskuddSats,
        avtaleStartDato,
        avtaleSluttDato,
    } = props;

    const lukkModal = () => {
        setLeggertilTilskuddsutgift(false);
        setIRedigeringsmodus(false);
    };

    return (
        <VStack gap="space-32" align="start">
            <Heading level="2" size="medium">
                Legg til utgift
            </Heading>
            {(!avtaleStartDato || !avtaleSluttDato) && (
                <InfoCard data-color="warning">
                    <InfoCard.Message icon={<ExclamationmarkTriangleIcon aria-hidden />}>
                        Du må fylle ut startdato og sluttdato for avtalen før du kan legge til utgifter
                    </InfoCard.Message>
                </InfoCard>
            )}
            <Button
                type="button"
                variant="secondary"
                disabled={iRegideringsmodus || !avtaleStartDato || !avtaleSluttDato}
                onClick={() => {
                    setIRedigeringsmodus(true);
                    setLeggertilTilskuddsutgift(true);
                }}
            >
                Legg til utgift
            </Button>
            <Modal open={leggertilTilskuddsutgift} onClose={lukkModal} header={{ heading: 'Ny utgift' }} width="medium">
                {leggertilTilskuddsutgift && (
                    <Modal.Body>
                        <TilskuddsutgiftSkjema
                            leggTilTilskuddsutgift={leggTilTilskuddsutgift}
                            totalBeløp={totalBeløp}
                            inkluderingstilskuddSats={inkluderingstilskuddSats}
                            avtaleStartDato={avtaleStartDato}
                            avtaleSluttDato={avtaleSluttDato}
                            lagretekst="Lagre"
                            onLagret={lukkModal}
                            onAvbryt={lukkModal}
                        />
                    </Modal.Body>
                )}
            </Modal>
        </VStack>
    );
};

export default OpprettEnTilskuddsutgift;
