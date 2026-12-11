import { Alert, BodyShort, ErrorMessage, ErrorSummary, Heading, Label, Select, TextField } from '@navikt/ds-react';
import { FunctionComponent, useEffect, useRef, useState } from 'react';
import { generatePath, useNavigate, useSearchParams } from 'react-router';
import TilbakeTilOversiktLenke from '@/AvtaleSide/TilbakeTilOversiktLenke/TilbakeTilOversiktLenke';
import { useFeatureToggles, useMigreringSkrivebeskyttet } from '@/FeatureToggles';
import { useInnloggetBruker } from '@/InnloggingBoundary/InnloggingBoundary';
import Banner from '@/komponenter/Banner/Banner';
import Dokumenttittel from '@/komponenter/Dokumenttittel';
import Innholdsboks from '@/komponenter/Innholdsboks/Innholdsboks';
import LagreKnapp from '@/komponenter/LagreKnapp/LagreKnapp';
import VerticalSpacer from '@/komponenter/layout/VerticalSpacer';
import EksternLenke from '@/komponenter/navigation/EksternLenke';
import useValidering from '@/komponenter/useValidering';
import { tiltakstypeTekst } from '@/messages';
import { Avtalerolle } from '@/OpprettAvtale/OpprettAvtaleVeileder/OpprettAvtaleVeileder';
import { Path, basename } from '@/Router';
import { opprettAvtaleSomArbeidsgiver, opprettMentorAvtale } from '@/services/rest-service';
import { TiltaksType } from '@/types/avtale';
import { Feilkode, Feilmeldinger } from '@/types/feilkode';
import { setFnrBrukerOnChange, validatorer, validerFnr } from '@/utils/fnrUtils';
import { validerOrgnr } from '@/utils/orgnrUtils';
import { storForbokstav } from '@/utils/stringUtils';
import { findRecursive } from '@navikt/virksomhetsvelger';
import styles from './OpprettAvtaleArbeidsgiver.module.less';

const OpprettAvtaleArbeidsgiver: FunctionComponent = () => {
    const innloggetBruker = useInnloggetBruker();
    const [searchParams, setSearchParams] = useSearchParams();
    const valgtBedriftNr = searchParams.get('bedrift')!;
    const valgtBedriftNavn = findRecursive(
        innloggetBruker.altinnTilganger.hierarki,
        (org) => org.orgnr === valgtBedriftNr,
    )?.navn;
    const [deltakerFnr, setDeltakerFnr] = useState('');
    const [mentorFnr, setMentorFnr] = useState('');
    const [ugyldigAvtaletype, setUgyldigAvtaletype] = useState(false);
    const [valgtTiltaksType, setTiltaksType] = useState<TiltaksType>();
    const [oppretterForsokt, setOppretterForsokt] = useState(0);
    const feiloppsummeringRef = useRef<HTMLDivElement>(null);
    const skalFokusereFeil = useRef(false);
    const navigate = useNavigate();
    const { migreringSkrivebeskyttet, firearigLonnstilskudd } = useFeatureToggles();
    const erSkrivebeskyttet = useMigreringSkrivebeskyttet();

    const [deltakerFnrFeil, setDeltakerFnrFeil, validerDeltakerFnr] = useValidering(
        deltakerFnr,
        validatorer('Deltaker', mentorFnr),
    );
    const [mentorFnrFeil, setMentorFnrFeil, validerMentorFnr] = useValidering(
        mentorFnr,
        validatorer('Mentor', deltakerFnr),
    );

    const setFeilmelding = (melding: Feilkode) => {
        if (melding === 'SOMMERJOBB_FOR_GAMMEL') {
            setDeltakerFnrFeil(Feilmeldinger.SOMMERJOBB_FOR_GAMMEL);
        }
    };

    const oppdaterBedriftIUrl = (orgnr: string) => {
        if (orgnr !== searchParams.get('bedrift')) {
            setSearchParams({ bedrift: orgnr });
            setTiltaksType(undefined);
            setUgyldigAvtaletype(false);
        }
    };

    const opprettAvtaleKlikk = async () => {
        setOppretterForsokt((antall) => antall + 1);
        skalFokusereFeil.current = true;
        let valgtAvtaleType = false;
        let feilDeltakerFNR = '';
        let feilBedriftNr = '';
        let feilMentorFNR = '';

        if (!valgtTiltaksType) {
            valgtAvtaleType = true;
        }
        if (valgtTiltaksType && valgtTiltaksType === 'VTAO') {
            setUgyldigAvtaletype(true);
            return;
        }
        if (!validerFnr(deltakerFnr)) {
            feilDeltakerFNR = Feilmeldinger.UGYLDIG_FØDSELSNUMMER;
        }
        if (!validerOrgnr(valgtBedriftNr)) {
            feilBedriftNr = Feilmeldinger.UGYLDIG_VIRKSOMHETSNUMMER;
        }
        if (!validerMentorFnr()) {
            feilMentorFNR = Feilmeldinger.UGYLDIG_FØDSELSNUMMER;
        }

        if (feilBedriftNr.length === 0 && feilDeltakerFNR.length === 0 && valgtTiltaksType) {
            if (valgtTiltaksType === 'MENTOR') {
                if (deltakerFnr !== mentorFnr && feilMentorFNR.length === 0) {
                    const mentorAvtale = await opprettMentorAvtale(
                        deltakerFnr,
                        mentorFnr,
                        valgtBedriftNr,
                        valgtTiltaksType,
                        Avtalerolle.ARBEIDSGIVER,
                    );
                    navigate(generatePath(Path.AVTALE_STEG, { avtaleId: mentorAvtale.id, steg: 'kontaktinformasjon' }));
                    return;
                }
                return;
            }
            const avtale = await opprettAvtaleSomArbeidsgiver(deltakerFnr, valgtBedriftNr, valgtTiltaksType);
            navigate({
                pathname: generatePath(Path.AVTALE_STEG, { avtaleId: avtale.id, steg: 'kontaktinformasjon' }),
                search: window.location.search,
            });
            return;
        }
        setUgyldigAvtaletype(valgtAvtaleType);
        setDeltakerFnrFeil(feilDeltakerFNR);
    };

    const feilISkjema = [
        ugyldigAvtaletype && { id: 'tiltakstype', melding: Feilmeldinger.UGYLDIG_AVTALETYPE },
        deltakerFnrFeil && { id: 'deltakerFnr', melding: deltakerFnrFeil },
        valgtTiltaksType === 'MENTOR' && mentorFnrFeil && { id: 'mentorFnr', melding: mentorFnrFeil },
    ].filter((feil) => !!feil);

    useEffect(() => {
        if (skalFokusereFeil.current && feilISkjema.length > 0) {
            skalFokusereFeil.current = false;
            feiloppsummeringRef.current?.focus();
        }
    }, [feilISkjema.length, oppretterForsokt]);

    const erLonnstilskudd = (type: TiltaksType | undefined) =>
        type !== undefined &&
        ['MIDLERTIDIG_LONNSTILSKUDD', 'VARIG_LONNSTILSKUDD', 'SOMMERJOBB', 'FIREARIG_LONNSTILSKUDD'].includes(type);

    return (
        <div className={styles.layout}>
            <Dokumenttittel tittel="Opprett avtale" />
            <Banner tekst="Opprett avtale" byttetOrg={oppdaterBedriftIUrl} />
            <div className={styles.opprettAvtaleArbeidsgiver}>
                {migreringSkrivebeskyttet && (
                    <>
                        <Alert variant={'warning'}>
                            Oppgradering av tjenesten pågår.
                            <br />
                            Noen tiltakstyper vil være utilgjengelige for opprettelse i denne periode.
                            <br />
                            Beklager ulempen. Vennligst forsøk igjen om et par timer.
                        </Alert>
                        <VerticalSpacer rem={1} />
                    </>
                )}
                <Innholdsboks>
                    <Heading level="2" size="medium">
                        Før du oppretter en avtale
                    </Heading>
                    <BodyShort size="small">
                        Er det første gang du skal opprette en avtale bør du lese gjennom {''}
                        <EksternLenke href={`${basename}${Path.INFORMASJONSSIDE}`}>
                            introduksjon til hvordan løsningen fungerer {''}
                        </EksternLenke>{' '}
                        og vite om{' '}
                        <EksternLenke href="https://www.nav.no/arbeidsgiver/inkludere">
                            de ulike støtteordningene.
                        </EksternLenke>
                    </BodyShort>
                </Innholdsboks>
                <Innholdsboks>
                    <Heading level="2" size="medium">
                        Velg type avtale
                    </Heading>
                    <VerticalSpacer rem={1} />
                    <BodyShort size="small">
                        Du kan kun opprette tiltaktstyper du har tilgang til i virksomheten du har valgt.
                    </BodyShort>
                    <VerticalSpacer rem={1} />
                    <Select
                        id="tiltakstype"
                        error={ugyldigAvtaletype ? Feilmeldinger.UGYLDIG_AVTALETYPE : undefined}
                        label="Velg type avtale"
                        className={styles.tiltakstypeSelect}
                        hideLabel
                        value={valgtTiltaksType}
                        onChange={(event: React.ChangeEvent<HTMLSelectElement>) => {
                            setTiltaksType(event.target.value as TiltaksType);
                            setUgyldigAvtaletype(false);
                        }}
                    >
                        <option value="">- Velg tiltakstype -</option>
                        {(innloggetBruker.altinnTilganger.tilganger[valgtBedriftNr] ?? [])
                            .filter((tiltakstype) => tiltakstype !== 'VTAO')
                            .filter((tiltakstype) => firearigLonnstilskudd || tiltakstype !== 'FIREARIG_LONNSTILSKUDD')
                            .sort()
                            .map((tiltakType) => (
                                <option key={tiltakType} value={tiltakType} disabled={erSkrivebeskyttet(tiltakType)}>
                                    {storForbokstav(tiltakstypeTekst[tiltakType])}
                                </option>
                            ))}
                    </Select>
                </Innholdsboks>
                <Innholdsboks>
                    <Heading level="2" size="medium">
                        Hvem skal inngå i avtalen
                    </Heading>
                    <VerticalSpacer rem={1} />
                    {erLonnstilskudd(valgtTiltaksType) && (
                        <Alert variant="info">
                            I feltet “Opprettes på bedrift” er det viktig at virksomhetsnummeret er det samme som der
                            det blir registrert inntekt for deltaker i A-meldingen.
                        </Alert>
                    )}
                    <VerticalSpacer rem={1} />
                    <TextField
                        id="deltakerFnr"
                        className={styles.hvemSkalInngaAvtaleInput}
                        label="Deltakers fødselsnummer"
                        value={deltakerFnr}
                        width={'L'}
                        onChange={(event) => setFnrBrukerOnChange(event, setDeltakerFnr, setDeltakerFnrFeil)}
                        onBlur={validerDeltakerFnr}
                        error={deltakerFnrFeil}
                    />
                    <VerticalSpacer rem={1} />
                    <TextField
                        className={styles.hvemSkalInngaAvtaleInput}
                        width={'L'}
                        label="Opprettes på bedrift"
                        description={
                            erLonnstilskudd(valgtTiltaksType)
                                ? 'Virksomhetsnummeret må være det samme som der det blir registrert inntekt for deltaker i A-meldingen.'
                                : undefined
                        }
                        value={`${valgtBedriftNavn} (${valgtBedriftNr})`}
                        readOnly={true}
                    />
                    <VerticalSpacer rem={1} />
                    {valgtTiltaksType === 'MENTOR' && (
                        <>
                            <TextField
                                id="mentorFnr"
                                className="typo-element"
                                label="Mentors fødselsnummer"
                                value={mentorFnr}
                                width={'M'}
                                onChange={(event) => setFnrBrukerOnChange(event, setMentorFnr, setMentorFnrFeil)}
                                onBlur={validerMentorFnr}
                                error={mentorFnrFeil}
                            />
                            <BodyShort size="small">
                                Du kan kun opprette tiltaktstyper du har tilgang til i virksomheten du har valgt.
                            </BodyShort>
                            {ugyldigAvtaletype && <ErrorMessage>{Feilmeldinger.UGYLDIG_AVTALETYPE}</ErrorMessage>}
                        </>
                    )}
                </Innholdsboks>

                <Alert variant="info">
                    <Label>Dette skjer etter at du har opprettet avtalen</Label>
                    <BodyShort size="small">
                        <ul>
                            <li>Du kan begynne å fylle ut avtalen.</li>
                            <li>
                                Avtalen blir tilgjengelig for veilederne på Nav kontoret til deltakeren. Når avtalen har
                                blitt fordelt til en veileder vil du se kontaktinformasjonen til denne veilederen inne i
                                avtalen.
                            </li>
                        </ul>
                    </BodyShort>
                </Alert>

                {oppretterForsokt > 0 && feilISkjema.length > 0 && (
                    <ErrorSummary
                        ref={feiloppsummeringRef}
                        heading="Du må rette opp disse feilene for å opprette avtalen"
                    >
                        {feilISkjema.map((feil) => (
                            <ErrorSummary.Item key={feil.id} href={`#${feil.id}`}>
                                {feil.melding}
                            </ErrorSummary.Item>
                        ))}
                    </ErrorSummary>
                )}

                <div className={styles.knappRad}>
                    <LagreKnapp
                        lagre={opprettAvtaleKlikk}
                        setFeilmelding={setFeilmelding}
                        className="opprett-avtale__knapp"
                    >
                        Opprett avtale
                    </LagreKnapp>
                    <TilbakeTilOversiktLenke />
                </div>
            </div>
        </div>
    );
};

export default OpprettAvtaleArbeidsgiver;
