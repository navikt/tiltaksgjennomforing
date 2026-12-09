import Datovelger from '@/komponenter/datovelger/Datovelger';
import VerticalSpacer from '@/komponenter/layout/VerticalSpacer';
import { useFeatureToggles } from '@/FeatureToggles';
import { Inkluderingstilskuddsutgift } from '@/types/avtale';
import { formaterDatoHvisDefinert, parseHvisDefinert } from '@/utils/datoUtils';
import { ExclamationmarkTriangleIcon } from '@navikt/aksel-icons';
import { BodyShort, HGrid, InfoCard, Ingress, List, VStack } from '@navikt/ds-react';
import { FunctionComponent, useMemo } from 'react';

interface Props {
    utgifter: Inkluderingstilskuddsutgift[];
}

const InkluderingstilskuddOppstartOgVarighet: FunctionComponent<Props> = ({ utgifter }) => {
    const { inkluderingstilskuddAvtale } = useFeatureToggles();

    const { utgiftMedHoyestSluttdato, utgiftMedLavestStartdato } = useMemo(() => {
        const medSluttdato = utgifter.filter((u) => parseHvisDefinert(u.sluttdato));
        const medStartdato = utgifter.filter((u) => parseHvisDefinert(u.startdato));
        return {
            utgiftMedHoyestSluttdato: medSluttdato.length
                ? medSluttdato.reduce((a, b) =>
                      parseHvisDefinert(a.sluttdato)! > parseHvisDefinert(b.sluttdato)! ? a : b,
                  )
                : undefined,
            utgiftMedLavestStartdato: medStartdato.length
                ? medStartdato.reduce((a, b) =>
                      parseHvisDefinert(a.startdato)! < parseHvisDefinert(b.startdato)! ? a : b,
                  )
                : undefined,
        };
    }, [utgifter]);

    return (
        <>
            <Ingress>Oppstart og varighet</Ingress>
            <VerticalSpacer rem={1} />
            <BodyShort size="small">I hvilken periode skal tilskuddet benyttes?</BodyShort>
            <VerticalSpacer rem={1} />
            <VStack gap="space-16">
                {inkluderingstilskuddAvtale && (
                    <>
                        <HGrid columns={{ xs: 1, md: 2 }} gap="space-16">
                            <Datovelger
                                datoFelt="startDato"
                                label="Startdato"
                                tilDato={parseHvisDefinert(utgiftMedLavestStartdato?.startdato)}
                            />
                            <Datovelger
                                datoFelt="sluttDato"
                                label="Forventet sluttdato"
                                fraDato={parseHvisDefinert(utgiftMedHoyestSluttdato?.sluttdato)}
                            />
                        </HGrid>

                        {(utgiftMedHoyestSluttdato?.sluttdato || utgiftMedLavestStartdato?.startdato) && (
                            <InfoCard data-color="info">
                                <InfoCard.Message icon={<ExclamationmarkTriangleIcon aria-hidden />}>
                                    <VStack gap="space-6">
                                        En eller flere utgifter har utgiftsperioder som setter begrensninger for
                                        avtalens start- og sluttdato.
                                        <List>
                                            {utgiftMedLavestStartdato?.startdato && (
                                                <List.Item>
                                                    Avtalen må starte før eller samtidig som utgiften "
                                                    {utgiftMedLavestStartdato.navn}" med startdato{' '}
                                                    {formaterDatoHvisDefinert(utgiftMedLavestStartdato.startdato)}
                                                </List.Item>
                                            )}
                                            {utgiftMedHoyestSluttdato?.sluttdato && (
                                                <List.Item>
                                                    Avtalen må avsluttes etter eller samtidig som utgiften "
                                                    {utgiftMedHoyestSluttdato.navn}" med sluttdato{' '}
                                                    {formaterDatoHvisDefinert(utgiftMedHoyestSluttdato.sluttdato)}
                                                </List.Item>
                                            )}
                                        </List>
                                    </VStack>
                                </InfoCard.Message>
                            </InfoCard>
                        )}
                    </>
                )}
                {!inkluderingstilskuddAvtale && (
                    <HGrid columns={{ xs: 1, md: 2 }} gap="space-16">
                        <Datovelger datoFelt="startDato" label="Startdato" />
                        <Datovelger datoFelt="sluttDato" label="Forventet sluttdato" />
                    </HGrid>
                )}
            </VStack>
        </>
    );
};

export default InkluderingstilskuddOppstartOgVarighet;
