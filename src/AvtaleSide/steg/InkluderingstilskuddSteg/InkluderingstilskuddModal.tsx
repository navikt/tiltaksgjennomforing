import { Inkluderingstilskuddsutgift } from '@/types/avtale';
import { Modal } from '@navikt/ds-react';
import TilskuddsutgiftSkjema from './TilskuddsutgiftSkjema';

type Props = {
    defaultVerdi?: Inkluderingstilskuddsutgift;
    avtaleStartDato?: string;
    avtaleSluttDato?: string;
    totalBeløp: number;
    inkluderingstilskuddSats: number;
    onLukk: () => void;
    onLagre: (utgift: Inkluderingstilskuddsutgift) => Promise<void>;
};

const InkluderingstilskuddModal = (props: Props) => {
    const { defaultVerdi, totalBeløp, inkluderingstilskuddSats, avtaleStartDato, avtaleSluttDato, onLagre, onLukk } =
        props;

    return (
        <Modal open onClose={onLukk} header={{ heading: defaultVerdi ? 'Endre utgift' : 'Ny utgift' }} width="medium">
            <TilskuddsutgiftSkjema
                defaultVerdi={defaultVerdi}
                totalBeløp={totalBeløp}
                inkluderingstilskuddSats={inkluderingstilskuddSats}
                avtaleStartDato={avtaleStartDato}
                avtaleSluttDato={avtaleSluttDato}
                lagretekst="Lagre"
                onLukk={onLukk}
                onLagre={onLagre}
            >
                {({ felter, knapper }) => (
                    <>
                        <Modal.Body>{felter}</Modal.Body>
                        <Modal.Footer>{knapper}</Modal.Footer>
                    </>
                )}
            </TilskuddsutgiftSkjema>
        </Modal>
    );
};

export default InkluderingstilskuddModal;
