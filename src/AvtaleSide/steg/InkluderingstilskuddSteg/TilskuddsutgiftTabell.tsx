import { AvtaleContext } from '@/AvtaleProvider';
import EtikettStatus from '@/BeslutterSide/EtikettStatus';
import { useFeatureToggles } from '@/FeatureToggles';
import KnappMedIkon from '@/komponenter/KnappMedIkon/KnappMedIkon';
import { inkluderingstilskuddtypeTekst } from '@/messages';
import { Inkluderingstilskuddsutgift } from '@/types/avtale';
import { formaterPenger } from '@/utils';
import { formaterPeriode } from '@/utils/datoUtils';
import { BodyShort, HStack, Label, Table, VStack } from '@navikt/ds-react';
import { TableDataCell } from '@navikt/ds-react/Table';
import { FunctionComponent, useContext } from 'react';

type Props = {
    utgifter: Inkluderingstilskuddsutgift[];
    redigerbar: boolean;
    skalKunneSlette?: boolean;
    slett?: (utgift: Inkluderingstilskuddsutgift) => void;
};

// Ulagrede utgifter har ingen id, så de får en stabil klientnøkkel knyttet til objektet.
const klientnøkler = new WeakMap<Inkluderingstilskuddsutgift, string>();
let nesteKlientnøkkel = 0;

const radnøkkel = (utgift: Inkluderingstilskuddsutgift): string => {
    if (utgift.id) {
        return utgift.id;
    }
    let nøkkel = klientnøkler.get(utgift);
    if (!nøkkel) {
        nøkkel = `ny-${nesteKlientnøkkel++}`;
        klientnøkler.set(utgift, nøkkel);
    }
    return nøkkel;
};

const TilskuddsutgiftTabell: FunctionComponent<Props> = (props) => {
    const { inkluderingstilskuddAvtale } = useFeatureToggles();
    const avtaleContext = useContext(AvtaleContext);

    if (props.utgifter.length === 0) {
        return null;
    }

    const kanUtgiftSlettes = (utgift: Inkluderingstilskuddsutgift) =>
        props.redigerbar && (props.skalKunneSlette || utgift.id === undefined);

    return (
        <Table size="small">
            <Table.Header>
                <Table.Row>
                    {inkluderingstilskuddAvtale && (
                        <>
                            <Table.HeaderCell></Table.HeaderCell>
                            <Table.HeaderCell scope="col">Navn</Table.HeaderCell>
                        </>
                    )}
                    <Table.HeaderCell align="left" scope="col">
                        Tilskudd inntil
                    </Table.HeaderCell>
                    {!inkluderingstilskuddAvtale && (
                        <Table.HeaderCell align="left" scope="col">
                            Type kostnad
                        </Table.HeaderCell>
                    )}
                    {props.redigerbar && <Table.HeaderCell align="left" scope="col" />}
                    {avtaleContext.avtale.godkjentAvVeileder && (
                        <Table.HeaderCell align="left" scope="col">
                            Status
                        </Table.HeaderCell>
                    )}
                </Table.Row>
            </Table.Header>
            <Table.Body>
                {props.utgifter.map((utgift) => {
                    const sletteCelle = props.redigerbar && (
                        <Table.DataCell align="left">
                            {kanUtgiftSlettes(utgift) && (
                                <HStack justify="left">
                                    <KnappMedIkon
                                        onClick={() => props.slett?.(utgift)}
                                        label="Slett"
                                        ikonType="soppelkasse"
                                    />
                                </HStack>
                            )}
                        </Table.DataCell>
                    );
                    return inkluderingstilskuddAvtale ? ( // Toggle på
                        <Table.ExpandableRow
                            defaultOpen
                            key={radnøkkel(utgift)}
                            content={
                                <VStack gap="space-20">
                                    <div>
                                        <Label>Utgiftsperiode</Label>
                                        <BodyShort>{formaterPeriode(utgift.startdato!!, utgift.sluttdato!!)}</BodyShort>
                                    </div>
                                    <div>
                                        <Label>Kategori</Label>
                                        <BodyShort>{inkluderingstilskuddtypeTekst[utgift.type]}</BodyShort>
                                    </div>
                                    <div>
                                        <Label>Beskrivelse</Label>
                                        <BodyShort>{utgift.beskrivelse}</BodyShort>
                                    </div>
                                </VStack>
                            }
                        >
                            <Table.DataCell>{utgift.navn}</Table.DataCell>
                            <Table.DataCell align="left">{formaterPenger(utgift.beløp)}</Table.DataCell>
                            {/* <Table.DataCell align="left">{inkluderingstilskuddtypeTekst[utgift.type]}</Table.DataCell> */}
                            {sletteCelle}
                            {avtaleContext.avtale.godkjentAvVeileder && (
                                <TableDataCell align="left">
                                    <EtikettStatus tilskuddsperiodestatus={utgift.tilskuddperiode.status} />
                                </TableDataCell>
                            )}
                        </Table.ExpandableRow>
                    ) : (
                        // Toggle
                        <Table.Row key={radnøkkel(utgift)}>
                            <Table.DataCell align="left">{formaterPenger(utgift.beløp)}</Table.DataCell>
                            <Table.DataCell align="left">{inkluderingstilskuddtypeTekst[utgift.type]}</Table.DataCell>
                            {sletteCelle}
                        </Table.Row>
                    );
                })}
            </Table.Body>
        </Table>
    );
};

export default TilskuddsutgiftTabell;
