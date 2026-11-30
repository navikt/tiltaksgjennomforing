import LagreKnapp, { useLagreKnapp } from '@/komponenter/LagreKnapp/LagreKnappBase';
import KronerInput from '@/komponenter/form/KronerInput';
import { inkluderingstilskuddtypeTekst } from '@/messages';
import { InkluderingstilskuddsutgiftType } from '@/types/avtale';
import { formaterPenger } from '@/utils';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button, Fieldset, HStack, Select, Textarea, TextField, VStack } from '@navikt/ds-react';
import { Controller, useForm } from 'react-hook-form';
import * as z from 'zod';
import style from './TilskuddsutgiftSkjema.module.less';
import { alleInkluderingstilskuddstyper } from '@/AvtaleSide/steg/InkluderingstilskuddSteg/inkluderingstilskuddsUtils';

import { useFeatureToggles } from '@/FeatureToggles';
import { addMonths, isAfter, isBefore, parse } from 'date-fns';
import { datoVedMidnatt, formaterDato, NORSK_DATO_FORMAT } from '@/utils/datoUtils';
import SkjemaDatovelger from '@/komponenter/datovelger/SkjemaDatovelger';

export type Props = {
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
    onLagret?: () => void;
    onAvbryt?: () => void;
    lagretekst?: string;
};

const lagSkjema = (
    inkluderingstilskuddAvtale: boolean,
    inkluderingstilskuddSats: number,
    totalBeløp: number,
    avtaleStartDato?: Date,
    avtaleSluttDato?: Date,
) =>
    z
        .object({
            navn: z
                .string()
                .trim()
                .min(inkluderingstilskuddAvtale ? 1 : 0, 'Vennligst oppgi et navn på utgiften')
                .max(100, 'Navnet kan ikke være lengre enn 100 tegn'),
            type: z.custom<InkluderingstilskuddsutgiftType>(
                (verdi) => alleInkluderingstilskuddstyper.some((type) => type === verdi),
                'Vennligst velg en type utgift',
            ),
            beskrivelse: z
                .string()
                .trim()
                .min(inkluderingstilskuddAvtale ? 1 : 0, 'Vennligst oppgi en beskrivelse')
                .max(1000, 'Beskrivelsen kan ikke være lengre enn 1000 tegn'),
            beløp: z
                .number({ error: 'Vennligst oppgi et kostnadsoverslag' })
                .max(
                    inkluderingstilskuddSats - totalBeløp,
                    `Det totale beløpet overskrider det maksimale beløpet på ${formaterPenger(inkluderingstilskuddSats)}`,
                ),
            startdato: z
                .string({ error: 'Vennligst oppgi en startdato' })
                .min(inkluderingstilskuddAvtale ? 1 : 0, 'Vennligst oppgi en startdato'),
            sluttdato: z
                .string({ error: 'Vennligst oppgi en sluttdato' })
                .min(inkluderingstilskuddAvtale ? 1 : 0, 'Vennligst oppgi en sluttdato'),
        })
        .superRefine((data, ctx) => {
            if (!inkluderingstilskuddAvtale) {
                return;
            }

            const parsedStart = parse(data.startdato, 'yyyy-MM-dd', new Date());
            const parsedSlutt = parse(data.sluttdato, 'yyyy-MM-dd', new Date());
            const start = Number.isNaN(parsedStart.getTime()) ? undefined : parsedStart;
            const slutt = Number.isNaN(parsedSlutt.getTime()) ? undefined : parsedSlutt;

            if (data.startdato && !start) {
                ctx.addIssue({
                    code: 'custom',
                    path: ['startdato'],
                    message: "'Utgiftsperiode fra' må ha formatet dd.mm.åååå",
                });
            }

            if (data.sluttdato && !slutt) {
                ctx.addIssue({
                    code: 'custom',
                    path: ['sluttdato'],
                    message: "'Utgiftsperiode til' må ha formatet dd.mm.åååå",
                });
            }

            if (!avtaleStartDato) {
                ctx.addIssue({
                    code: 'custom',
                    path: ['startdato'],
                    message: "Du må fylle ut startdato for avtalen før du kan sette \'utgiftsperiode fra\'",
                });
            }

            if (!avtaleSluttDato) {
                ctx.addIssue({
                    code: 'custom',
                    path: ['sluttdato'],
                    message: "Du må fylle ut sluttdato for avtalen før du kan sette \'utgiftsperiode til\'",
                });
            }

            if (start) {
                if (avtaleStartDato && isBefore(start, avtaleStartDato)) {
                    ctx.addIssue({
                        code: 'custom',
                        path: ['startdato'],
                        message: `\'Utgiftsperiode fra\' kan tidligst være ${formaterDato(avtaleStartDato, NORSK_DATO_FORMAT)}`,
                    });
                } else if (avtaleSluttDato && isAfter(start, avtaleSluttDato)) {
                    ctx.addIssue({
                        code: 'custom',
                        path: ['startdato'],
                        message: `\'Utgiftsperiode fra\' kan senest være ${formaterDato(avtaleSluttDato, NORSK_DATO_FORMAT)}`,
                    });
                }
            }

            if (slutt) {
                if (avtaleStartDato && isBefore(slutt, avtaleStartDato)) {
                    ctx.addIssue({
                        code: 'custom',
                        path: ['sluttdato'],
                        message: `\'Utgiftsperiode til\' kan tidligst være ${formaterDato(avtaleStartDato, NORSK_DATO_FORMAT)}`,
                    });
                } else if (avtaleSluttDato && isAfter(slutt, avtaleSluttDato)) {
                    ctx.addIssue({
                        code: 'custom',
                        path: ['sluttdato'],
                        message: `\'Utgiftsperiode til\' kan senest være ${formaterDato(avtaleSluttDato, NORSK_DATO_FORMAT)}`,
                    });
                }
            }

            if (start && slutt) {
                if (isBefore(slutt, start)) {
                    ctx.addIssue({
                        code: 'custom',
                        path: ['sluttdato'],
                        message: "'Utgiftsperiode til' på perioden kan ikke være før 'utgiftsperiode fra'",
                    });
                } else if (!isBefore(slutt, datoVedMidnatt(addMonths(start, 3))!)) {
                    ctx.addIssue({
                        code: 'custom',
                        path: ['sluttdato'],
                        message: 'Perioden kan ikke være lenger enn 3 måneder',
                    });
                }
            }
        });

const TilskuddsutgiftSkjema = (props: Props) => {
    const {
        leggTilTilskuddsutgift,
        totalBeløp,
        inkluderingstilskuddSats,
        onLagret,
        onAvbryt,
        lagretekst = 'Legg til utgift',
        avtaleStartDato,
        avtaleSluttDato,
    } = props;

    const { inkluderingstilskuddAvtale } = useFeatureToggles();

    const minDate = avtaleStartDato ? datoVedMidnatt(parse(avtaleStartDato, 'yyyy-MM-dd', new Date())) : undefined;
    const maxDate = avtaleSluttDato ? datoVedMidnatt(parse(avtaleSluttDato, 'yyyy-MM-dd', new Date())) : undefined;

    const schema = lagSkjema(inkluderingstilskuddAvtale, inkluderingstilskuddSats, totalBeløp, minDate, maxDate);
    const { register, control, handleSubmit, formState, getValues, reset } = useForm<z.infer<typeof schema>>({
        resolver: zodResolver(schema),
        defaultValues: { navn: '', beskrivelse: '', startdato: '', sluttdato: '' },
    });

    const [onSubmit, lagreKnappProps] = useLagreKnapp(async () => {
        const { navn, beløp, beskrivelse, type, startdato, sluttdato } = schema.parse(getValues());
        await leggTilTilskuddsutgift(navn, beløp, beskrivelse, type, startdato, sluttdato);
        reset();
        onLagret?.();
    });

    return (
        <form onSubmit={handleSubmit(onSubmit)}>
            <VStack gap="space-32">
                <VStack gap="space-16">
                    {inkluderingstilskuddAvtale && (
                        <TextField
                            {...register('navn')}
                            label="Navn på utgift"
                            description="En kort beskrivelse av utgiften"
                            error={formState.errors.navn?.message}
                            htmlSize={37}
                            autoComplete="off"
                        />
                    )}
                    <Select
                        {...register('type')}
                        error={formState.errors.type?.message}
                        label="Kategori"
                        className={style.halvBredde}
                    >
                        <option value="">Velg type utgift</option>
                        {alleInkluderingstilskuddstyper.map((currentType) => (
                            <option key={currentType} value={currentType}>
                                {inkluderingstilskuddtypeTekst[currentType]}
                            </option>
                        ))}
                    </Select>
                    <Controller
                        name="beløp"
                        control={control}
                        render={({ field, fieldState }) => (
                            <KronerInput
                                error={fieldState.error?.message}
                                name={field.name}
                                label="Beløp inntil"
                                description="Inkludert moms"
                                verdi={field.value}
                                settVerdi={field.onChange}
                                onBlur={field.onBlur}
                                htmlSize={21}
                            />
                        )}
                    />
                    {inkluderingstilskuddAvtale && (
                        <>
                            <Textarea
                                {...register('beskrivelse')}
                                label="Begrunnelse"
                                className={style.begrunnelse}
                                description="Beskriv kort hvorfor denne utgiften er nødvendig"
                                maxLength={1000}
                                error={formState.errors.beskrivelse?.message}
                            />
                            <Fieldset
                                legend="Utgiftsperiode"
                                description="Arbeidsgivers innkjøp/utgift må skje innenfor dette tidsrommet. Frist for innsending av refusjonskrav er 2 måneder etter utgiftsperiodens slutt."
                                errorPropagation={false}
                                error={formState.errors.startdato?.message ?? formState.errors.sluttdato?.message}
                            >
                                <HStack gap="space-16">
                                    <Controller
                                        name="startdato"
                                        control={control}
                                        render={({ field, fieldState }) => (
                                            <SkjemaDatovelger
                                                label="Utgiftsperiode fra"
                                                value={field.value}
                                                onChange={(dato) => {
                                                    field.onChange(dato);
                                                    field.onBlur();
                                                }}
                                                minDate={minDate}
                                                maxDate={maxDate}
                                                error={!!fieldState.error}
                                            />
                                        )}
                                    />
                                    <Controller
                                        name="sluttdato"
                                        control={control}
                                        render={({ field, fieldState }) => (
                                            <SkjemaDatovelger
                                                label="Utgiftsperiode til"
                                                value={field.value}
                                                onChange={(dato) => {
                                                    field.onChange(dato);
                                                    field.onBlur();
                                                }}
                                                minDate={minDate}
                                                maxDate={maxDate}
                                                error={!!fieldState.error}
                                            />
                                        )}
                                    />
                                </HStack>
                            </Fieldset>
                        </>
                    )}
                </VStack>
                <HStack gap="space-16">
                    <LagreKnapp type="submit" size="small" {...lagreKnappProps}>
                        {lagretekst}
                    </LagreKnapp>
                    <Button
                        type="button"
                        size="small"
                        variant="secondary"
                        onClick={() => {
                            reset();
                            onAvbryt?.();
                        }}
                    >
                        Avbryt
                    </Button>
                </HStack>
            </VStack>
        </form>
    );
};

export default TilskuddsutgiftSkjema;
