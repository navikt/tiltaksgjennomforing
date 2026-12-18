import KnappMedIkon from '@/komponenter/KnappMedIkon/KnappMedIkon';
import { inkluderingstilskuddtypeTekst } from '@/messages';
import { Inkluderingstilskuddsutgift } from '@/types/avtale';
import { formaterPenger } from '@/utils';
import { ActionMenu, Button, HStack, Table, Tag } from '@navikt/ds-react';
import React, { FunctionComponent } from 'react';
import { useFeatureToggles } from '@/FeatureToggles';
import { useInnloggetBruker } from '@/InnloggingBoundary/InnloggingBoundary';
import { MenuElipsisVerticalIcon, PencilIcon, TrashIcon } from '@navikt/aksel-icons';

type Props = {
    utgifter: Inkluderingstilskuddsutgift[];
    kanSlette?: 'ALLE_UTGIFTER' | 'NYE_UTGIFTER';
    kanEndre?: 'ALLE_UTGIFTER' | 'NYE_UTGIFTER';
    slett?: (utgift: Inkluderingstilskuddsutgift) => void;
    endre?: (utgift: Inkluderingstilskuddsutgift) => void;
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
    const { rolle } = useInnloggetBruker();

    if (props.utgifter.length === 0) {
        return null;
    }

    const kanRedigieres = (!!props.kanSlette && !!props.slett) || (!!props.kanEndre && !!props.endre);
    const kanSlette = (utgift: Inkluderingstilskuddsutgift) =>
        props.kanSlette === 'NYE_UTGIFTER' ? utgift.id === undefined : props.kanSlette === 'ALLE_UTGIFTER';
    const kanEndre = (utgift: Inkluderingstilskuddsutgift) =>
        props.kanEndre === 'NYE_UTGIFTER' ? utgift.id === undefined : props.kanEndre === 'ALLE_UTGIFTER';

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
                    <Table.HeaderCell align="right" scope="col">
                        Pris inntil
                    </Table.HeaderCell>
                    <Table.HeaderCell align="center" scope="col">
                        Type kostnad
                    </Table.HeaderCell>
                    {kanRedigieres && (
                        <Table.HeaderCell align="center" scope="col">
                            Handling
                        </Table.HeaderCell>
                    )}
                </Table.Row>
            </Table.Header>
            <Table.Body>
                {props.utgifter.map((utgift) =>
                    inkluderingstilskuddAvtale ? (
                        <Table.ExpandableRow key={radnøkkel(utgift)} content={utgift.beskrivelse}>
                            <Table.DataCell>{utgift.navn}</Table.DataCell>
                            <Table.DataCell align="right">{formaterPenger(utgift.beløp)}</Table.DataCell>
                            <Table.DataCell align="center">
                                {utgift.type && inkluderingstilskuddtypeTekst[utgift.type]}
                                {!utgift.type && rolle === 'VEILEDER' && <Tag variant="warning">Ikke satt</Tag>}
                                {!utgift.type && rolle !== 'VEILEDER' && <Tag variant="info">Settes av veileder</Tag>}
                            </Table.DataCell>
                            {kanRedigieres && (
                                <Table.DataCell align="center">
                                    <ActionMenu>
                                        <ActionMenu.Trigger>
                                            <Button
                                                data-color="neutral"
                                                icon={<MenuElipsisVerticalIcon title="Meny" />}
                                                size="small"
                                                variant="tertiary"
                                            />
                                        </ActionMenu.Trigger>
                                        <ActionMenu.Content>
                                            {kanEndre(utgift) && (
                                                <ActionMenu.Item onSelect={() => props.endre?.(utgift)}>
                                                    <PencilIcon aria-hidden />
                                                    Endre
                                                </ActionMenu.Item>
                                            )}
                                            {kanSlette(utgift) && (
                                                <ActionMenu.Item onSelect={() => props.slett?.(utgift)}>
                                                    <TrashIcon aria-hidden />
                                                    Slett
                                                </ActionMenu.Item>
                                            )}
                                        </ActionMenu.Content>
                                    </ActionMenu>
                                </Table.DataCell>
                            )}
                        </Table.ExpandableRow>
                    ) : (
                        <Table.Row key={radnøkkel(utgift)}>
                            <Table.DataCell align="right">{formaterPenger(utgift.beløp)}</Table.DataCell>
                            <Table.DataCell align="center">
                                {utgift.type ? (
                                    inkluderingstilskuddtypeTekst[utgift.type]
                                ) : (
                                    <Tag variant="warning">Ikke satt</Tag>
                                )}
                            </Table.DataCell>
                            {!!props.kanSlette && (
                                <Table.DataCell align="center">
                                    {kanSlette(utgift) && (
                                        <HStack justify="center">
                                            <KnappMedIkon
                                                onClick={() => props.slett?.(utgift)}
                                                label="Slett"
                                                ikonType="soppelkasse"
                                            />
                                        </HStack>
                                    )}
                                </Table.DataCell>
                            )}
                        </Table.Row>
                    ),
                )}
            </Table.Body>
        </Table>
    );
};

export default TilskuddsutgiftTabell;
