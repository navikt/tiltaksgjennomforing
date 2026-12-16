import { AvtaleContext } from '@/AvtaleProvider';
import { useUlagredeUtgifter } from '@/AvtaleSide/steg/InkluderingstilskuddSteg/inkluderingstilskuddsUtils';
import TilskuddsutgiftTabell from '@/AvtaleSide/steg/InkluderingstilskuddSteg/TilskuddsutgiftTabell';
import BekreftelseModal from '@/komponenter/modal/BekreftelseModal';
import { slettInkluderingstilskuddUtgift } from '@/services/rest-service';
import { TrashIcon } from '@navikt/aksel-icons';
import { Link } from '@navikt/ds-react/Link';
import { useContext, useState, type FunctionComponent } from 'react';

const FjernInkluderingsutgifter: FunctionComponent = () => {
    const [modalApen, setModalApen] = useState(false);
    const { avtale, hentAvtale } = useContext(AvtaleContext);
    const lukkModal = () => setModalApen(false);

    const { utgifter, total, leggTil, slett, tilbakestill } = useUlagredeUtgifter(
        avtale.gjeldendeInnhold.inkluderingstilskuddsutgift,
    );

    const utgifterSomSkalSlettes = avtale.gjeldendeInnhold.inkluderingstilskuddsutgift.filter(
        (utgift) => !utgifter.includes(utgift),
    );

    const fjernUtgifter = async () => {
        console.log('Utgifter som skal slettes:', utgifterSomSkalSlettes);
        await slettInkluderingstilskuddUtgift(avtale, utgifterSomSkalSlettes);
        await hentAvtale();
        setModalApen(false);
    };

    return (
        <>
            <Link
                style={{ display: 'flex', alignItems: 'center' }}
                onClick={(event) => {
                    event.stopPropagation();
                    tilbakestill(avtale.gjeldendeInnhold.inkluderingstilskuddsutgift);
                    setModalApen(true);
                }}
                href="#"
                role="menuitem"
            >
                <div style={{ marginRight: '0.5rem' }} aria-hidden={true}>
                    <TrashIcon />
                </div>
                Slett utgift
            </Link>

            <BekreftelseModal
                style={{ maxWidth: '40rem' }}
                avbrytelseTekst="Avbryt"
                bekreftelseTekst="Lagre"
                oversiktTekst="Fjern inkluderingstilskuddutgift"
                modalIsOpen={modalApen}
                bekreftOnClick={fjernUtgifter}
                lukkModal={lukkModal}
            >
                <div>
                    <TilskuddsutgiftTabell utgifter={utgifter} redigerbar={true} skalKunneSlette={true} slett={slett} />
                </div>
            </BekreftelseModal>
        </>
    );
};

export default FjernInkluderingsutgifter;
