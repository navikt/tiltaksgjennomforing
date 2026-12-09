import { useAvtale } from '@/AvtaleProvider';
import { FeilVarselContext } from '@/FeilVarselProvider';
import Innholdsboks from '@/komponenter/Innholdsboks/Innholdsboks';
import LagreKnapp from '@/komponenter/LagreKnapp/LagreKnapp';
import VerticalSpacer from '@/komponenter/layout/VerticalSpacer';
import PakrevdTextarea from '@/komponenter/PakrevdTextarea/PakrevdTextarea';
import { Inkluderingstilskuddsutgift } from '@/types/avtale';
import { formaterPenger } from '@/utils';
import { handterFeil } from '@/utils/apiFeilUtils';
import { Button, Heading, InfoCard, VStack } from '@navikt/ds-react';
import React, { FunctionComponent, useContext, useState } from 'react';
import InkluderingstilskuddIngress from './InkluderingstilskuddIngress';
import InkluderingstilskuddOppstartOgVarighet from './InkluderingstilskuddOppstartOgVarighet';
import style from './inkluderingstilskuddSteg.module.less';
import { leggTilUtgift, slettUtgift, summerUtgifter } from './inkluderingstilskuddsUtils';
import Tilskuddsbeskrivelse from './Tilskuddsbeskrivelse';
import TilskuddsutgiftTabell from './TilskuddsutgiftTabell';
import VisueltDisabledInputFelt from '@/komponenter/VisueltDisabledInputFelt/VisueltDisabledInputFelt';
import AvtaleStatus from '@/AvtaleSide/AvtaleStatus/AvtaleStatus';
import { ExclamationmarkTriangleIcon } from '@navikt/aksel-icons';
import { useFeatureToggles } from '@/FeatureToggles';
import InkluderingstilskuddModal from '@/AvtaleSide/steg/InkluderingstilskuddSteg/InkluderingstilskuddModal';

const InkluderingstilskuddSteg: FunctionComponent = () => {
    const { inkluderingstilskuddAvtale } = useFeatureToggles();
    const { avtale, settAvtaleInnholdVerdier, settAvtaleInnholdVerdi, lagreAvtale } = useAvtale();
    const visFeilmelding = useContext(FeilVarselContext);
    const {
        gjeldendeInnhold: {
            startDato,
            sluttDato,
            inkluderingstilskuddsutgift,
            inkluderingstilskuddTotalBeløp,
            inkluderingstilskuddSats,
        },
    } = avtale;
    const [isModalOpen, setModalOpen] = useState(false);
    const [utgiftSomSkalEndres, setUtgiftSomSkalEndres] = useState<Inkluderingstilskuddsutgift>();

    const totalBeløp = summerUtgifter(inkluderingstilskuddsutgift);
    const manglerAvtaleStartOgSlutt = inkluderingstilskuddAvtale ? !startDato || !sluttDato : false;

    return (
        <>
            <AvtaleStatus />
            <Innholdsboks>
                <Heading level="2" size="medium">
                    Inkluderingstilskudd
                </Heading>
                <VerticalSpacer rem={1} />
                <InkluderingstilskuddIngress />
                <VerticalSpacer rem={2} />
                <InkluderingstilskuddOppstartOgVarighet utgifter={inkluderingstilskuddsutgift} />
                <VerticalSpacer rem={2} />
                <PakrevdTextarea
                    label="Hvorfor er det behov for inkluderingstilskudd?"
                    verdi={avtale.gjeldendeInnhold.inkluderingstilskuddBegrunnelse}
                    settVerdi={(verdi) => settAvtaleInnholdVerdi('inkluderingstilskuddBegrunnelse', verdi)}
                    maxLengde={1000}
                    feilmelding="Beskrivelse av behovet for inkluderingstilskudd er påkrevd"
                />
                <VerticalSpacer rem={2} />
                <Tilskuddsbeskrivelse åpen={true} />
                <VerticalSpacer rem={2} />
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
                        disabled={manglerAvtaleStartOgSlutt}
                        onClick={() => {
                            setModalOpen(true);
                        }}
                    >
                        Legg til utgift
                    </Button>
                </VStack>

                <VerticalSpacer rem={2} />

                <TilskuddsutgiftTabell
                    utgifter={inkluderingstilskuddsutgift}
                    kanSlette="ALLE_UTGIFTER"
                    kanEndre="ALLE_UTGIFTER"
                    slett={async (utgift: Inkluderingstilskuddsutgift) => {
                        try {
                            await settAvtaleInnholdVerdier(
                                { inkluderingstilskuddsutgift: slettUtgift(inkluderingstilskuddsutgift, utgift) },
                                true,
                            );
                        } catch (error) {
                            try {
                                if (error instanceof Error) {
                                    handterFeil(error, visFeilmelding);
                                } else {
                                    visFeilmelding('Det skjedde en uventet feil');
                                }
                            } catch {
                                visFeilmelding('Det skjedde en uventet feil');
                            }
                        }
                    }}
                    endre={(utgift: Inkluderingstilskuddsutgift) => {
                        setUtgiftSomSkalEndres(utgift);
                        setModalOpen(true);
                    }}
                />
                <div className={style.kostnadsoverslagContainer}>
                    <VisueltDisabledInputFelt
                        label="Totalt kostnadsoverslag"
                        tekst={formaterPenger(inkluderingstilskuddTotalBeløp)}
                    />
                </div>
                <VerticalSpacer rem={2} />
                <LagreKnapp lagre={lagreAvtale} suksessmelding={'Avtale lagret'}>
                    Lagre
                </LagreKnapp>

                {isModalOpen && (
                    <InkluderingstilskuddModal
                        defaultVerdi={utgiftSomSkalEndres}
                        totalBeløp={totalBeløp}
                        inkluderingstilskuddSats={inkluderingstilskuddSats}
                        avtaleStartDato={startDato}
                        avtaleSluttDato={sluttDato}
                        onLukk={() => {
                            setModalOpen(false);
                            setUtgiftSomSkalEndres(undefined);
                        }}
                        onLagre={async (utgift: Inkluderingstilskuddsutgift) => {
                            await settAvtaleInnholdVerdier(
                                { inkluderingstilskuddsutgift: leggTilUtgift(inkluderingstilskuddsutgift, utgift) },
                                true,
                            );
                        }}
                    />
                )}
            </Innholdsboks>
        </>
    );
};

export default InkluderingstilskuddSteg;
