import { Alert, BodyShort, ErrorSummary, Heading, Label, Select, TextField } from '@navikt/ds-react';
import { zodResolver } from '@hookform/resolvers/zod';
import { FunctionComponent, useEffect, useRef } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import * as z from 'zod';
import { generatePath, useNavigate, useSearchParams } from 'react-router';
import TilbakeTilOversiktLenke from '@/AvtaleSide/TilbakeTilOversiktLenke/TilbakeTilOversiktLenke';
import { useFeatureToggles, useMigreringSkrivebeskyttet } from '@/FeatureToggles';
import { useInnloggetBruker } from '@/InnloggingBoundary/InnloggingBoundary';
import Banner from '@/komponenter/Banner/Banner';
import Dokumenttittel from '@/komponenter/Dokumenttittel';
import Innholdsboks from '@/komponenter/Innholdsboks/Innholdsboks';
import LagreKnapp, { useLagreKnapp } from '@/komponenter/LagreKnapp/LagreKnappBase';
import VerticalSpacer from '@/komponenter/layout/VerticalSpacer';
import EksternLenke from '@/komponenter/navigation/EksternLenke';
import { tiltakstypeTekst } from '@/messages';
import { Avtalerolle } from '@/OpprettAvtale/OpprettAvtaleVeileder/OpprettAvtaleVeileder';
import { Path, basename } from '@/Router';
import { opprettAvtaleSomArbeidsgiver, opprettMentorAvtale } from '@/services/rest-service';
import { TiltaksType } from '@/types/avtale';
import { Feilkode, Feilmeldinger } from '@/types/feilkode';
import { validerFnr } from '@/utils/fnrUtils';
import { validerOrgnr } from '@/utils/orgnrUtils';
import { storForbokstav } from '@/utils/stringUtils';
import { findRecursive } from '@navikt/virksomhetsvelger';
import styles from './OpprettAvtaleArbeidsgiver.module.less';

const kunSiffer = (verdi: string) => verdi.replace(/\D/g, '').slice(0, 11);

const fnrSchema = z
    .string()
    .min(1, 'Fødselsnummer er påkrevd')
    .pipe(z.string().refine(validerFnr, 'Ugyldig fødselsnummer'));

const schema = z
    .object({
        tiltakstype: z
            .string()
            .min(1, Feilmeldinger.UGYLDIG_AVTALETYPE)
            .refine((type) => type !== 'VTAO', Feilmeldinger.UGYLDIG_AVTALETYPE),
        deltakerFnr: fnrSchema,
        mentorFnr: z.string(),
    })
    .superRefine(({ tiltakstype, deltakerFnr, mentorFnr }, ctx) => {
        if (tiltakstype !== 'MENTOR') {
            return;
        }
        const mentorResultat = fnrSchema.safeParse(mentorFnr);
        if (!mentorResultat.success) {
            ctx.addIssue({ code: 'custom', path: ['mentorFnr'], message: mentorResultat.error.issues[0].message });
        } else if (mentorFnr === deltakerFnr) {
            ctx.addIssue({
                code: 'custom',
                path: ['mentorFnr'],
                message: Feilmeldinger.DELTAGER_OG_MENTOR_KAN_IKKE_HA_SAMME_FØDSELSNUMMER,
            });
        }
    });

type SkjemaVerdier = z.infer<typeof schema>;

const OpprettAvtaleArbeidsgiver: FunctionComponent = () => {
    const innloggetBruker = useInnloggetBruker();
    const [searchParams, setSearchParams] = useSearchParams();
    const valgtBedriftNr = searchParams.get('bedrift')!;
    const valgtBedriftNavn = findRecursive(
        innloggetBruker.altinnTilganger.hierarki,
        (org) => org.orgnr === valgtBedriftNr,
    )?.navn;
    const navigate = useNavigate();
    const { migreringSkrivebeskyttet, firearigLonnstilskudd } = useFeatureToggles();
    const erSkrivebeskyttet = useMigreringSkrivebeskyttet();
    const feiloppsummeringRef = useRef<HTMLDivElement>(null);

    const { control, handleSubmit, getValues, setValue, setError, clearErrors, formState } = useForm<SkjemaVerdier>({
        defaultValues: { tiltakstype: '', deltakerFnr: '', mentorFnr: '' },
        resolver: zodResolver(schema),
        mode: 'onBlur',
    });
    const valgtTiltaksType = (useWatch({ control, name: 'tiltakstype' }) || undefined) as TiltaksType | undefined;
    const { errors, submitCount } = formState;

    const feilISkjema = (['tiltakstype', 'deltakerFnr', 'mentorFnr'] as const).flatMap((id) =>
        errors[id]?.message ? [{ id, melding: errors[id].message }] : [],
    );

    useEffect(() => {
        if (submitCount > 0 && feilISkjema.length > 0) {
            feiloppsummeringRef.current?.focus();
        }
    }, [submitCount]);

    const setFeilmelding = (melding: Feilkode) => {
        if (melding === 'SOMMERJOBB_FOR_GAMMEL') {
            setError('deltakerFnr', { message: Feilmeldinger.SOMMERJOBB_FOR_GAMMEL });
        }
    };

    const oppdaterBedriftIUrl = (orgnr: string) => {
        if (orgnr !== searchParams.get('bedrift')) {
            setSearchParams({ bedrift: orgnr });
            setValue('tiltakstype', '');
            clearErrors('tiltakstype');
        }
    };

    const [opprettAvtale, lagreKnappProps] = useLagreKnapp(
        async () => {
            const { tiltakstype, deltakerFnr, mentorFnr } = getValues();
            if (!validerOrgnr(valgtBedriftNr)) {
                return;
            }
            if (tiltakstype === 'MENTOR') {
                const mentorAvtale = await opprettMentorAvtale(
                    deltakerFnr,
                    mentorFnr,
                    valgtBedriftNr,
                    tiltakstype,
                    Avtalerolle.ARBEIDSGIVER,
                );
                navigate(generatePath(Path.AVTALE_STEG, { avtaleId: mentorAvtale.id, steg: 'kontaktinformasjon' }));
                return;
            }
            const avtale = await opprettAvtaleSomArbeidsgiver(deltakerFnr, valgtBedriftNr, tiltakstype as TiltaksType);
            navigate({
                pathname: generatePath(Path.AVTALE_STEG, { avtaleId: avtale.id, steg: 'kontaktinformasjon' }),
                search: window.location.search,
            });
        },
        { onFeil: setFeilmelding },
    );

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
                    <Controller
                        control={control}
                        name="tiltakstype"
                        render={({ field, fieldState }) => (
                            <Select
                                {...field}
                                id="tiltakstype"
                                error={fieldState.error?.message}
                                label="Velg type avtale"
                                className={styles.tiltakstypeSelect}
                                hideLabel
                            >
                                <option value="">- Velg tiltakstype -</option>
                                {(innloggetBruker.altinnTilganger.tilganger[valgtBedriftNr] ?? [])
                                    .filter((tiltakstype) => tiltakstype !== 'VTAO')
                                    .filter(
                                        (tiltakstype) =>
                                            firearigLonnstilskudd || tiltakstype !== 'FIREARIG_LONNSTILSKUDD',
                                    )
                                    .sort()
                                    .map((tiltakType) => (
                                        <option
                                            key={tiltakType}
                                            value={tiltakType}
                                            disabled={erSkrivebeskyttet(tiltakType)}
                                        >
                                            {storForbokstav(tiltakstypeTekst[tiltakType])}
                                        </option>
                                    ))}
                            </Select>
                        )}
                    />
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
                    <Controller
                        control={control}
                        name="deltakerFnr"
                        render={({ field, fieldState }) => (
                            <TextField
                                {...field}
                                id="deltakerFnr"
                                className={styles.hvemSkalInngaAvtaleInput}
                                label="Deltakers fødselsnummer"
                                width={'L'}
                                onChange={(event) => field.onChange(kunSiffer(event.target.value))}
                                error={fieldState.error?.message}
                            />
                        )}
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
                            <Controller
                                control={control}
                                name="mentorFnr"
                                render={({ field, fieldState }) => (
                                    <TextField
                                        {...field}
                                        id="mentorFnr"
                                        className="typo-element"
                                        label="Mentors fødselsnummer"
                                        width={'M'}
                                        onChange={(event) => field.onChange(kunSiffer(event.target.value))}
                                        error={fieldState.error?.message}
                                    />
                                )}
                            />
                            <BodyShort size="small">
                                Du kan kun opprette tiltaktstyper du har tilgang til i virksomheten du har valgt.
                            </BodyShort>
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

                {submitCount > 0 && feilISkjema.length > 0 && (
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
                        type="button"
                        onClick={handleSubmit(opprettAvtale)}
                        className="opprett-avtale__knapp"
                        {...lagreKnappProps}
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
