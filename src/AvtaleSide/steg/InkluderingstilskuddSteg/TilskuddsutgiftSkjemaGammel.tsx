import LagreKnapp, { useLagreKnapp } from '@/komponenter/LagreKnapp/LagreKnappBase';
import KronerInput from '@/komponenter/form/KronerInput';
import { inkluderingstilskuddtypeTekst } from '@/messages';
import { InkluderingstilskuddsutgiftType } from '@/types/avtale';
import { formaterPenger } from '@/utils';
import { zodResolver } from '@hookform/resolvers/zod';
import { Button, HStack, Select, VStack } from '@navikt/ds-react';
import { useId } from 'react';
import { Controller, useForm } from 'react-hook-form';
import * as z from 'zod';
import { alleInkluderingstilskuddstyper } from './inkluderingstilskuddsUtils';
import style from './TilskuddsutgiftSkjema.module.less';
import type { Props } from './TilskuddsutgiftSkjema';

const lagSkjema = (inkluderingstilskuddSats: number, totalBeløp: number) =>
    z.object({
        type: z.custom<InkluderingstilskuddsutgiftType>(
            (verdi) => alleInkluderingstilskuddstyper.some((type) => type === verdi),
            'Vennligst velg en type utgift',
        ),
        beløp: z
            .number({ error: 'Vennligst oppgi et kostnadsoverslag' })
            .max(
                inkluderingstilskuddSats - totalBeløp,
                `Det totale beløpet overskrider det maksimale beløpet på ${formaterPenger(inkluderingstilskuddSats)}`,
            ),
    });

const TilskuddsutgiftSkjemaGammel = (props: Props) => {
    const {
        leggTilTilskuddsutgift,
        totalBeløp,
        inkluderingstilskuddSats,
        onLagret,
        onAvbryt,
        lagretekst = 'Legg til utgift',
        children,
    } = props;

    const formId = useId();
    const schema = lagSkjema(inkluderingstilskuddSats, totalBeløp);
    const { register, control, handleSubmit, formState, getValues, reset } = useForm<z.infer<typeof schema>>({
        resolver: zodResolver(schema),
    });

    const [onSubmit, lagreKnappProps] = useLagreKnapp(async () => {
        const { type, beløp } = schema.parse(getValues());
        await leggTilTilskuddsutgift('', beløp, '', '', '', type);
        reset();
        onLagret?.();
    });

    const knappestorrelse = children ? 'medium' : 'small';

    const felter = (
        <form id={formId} onSubmit={handleSubmit(onSubmit)}>
            <VStack gap="space-16">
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
            </VStack>
        </form>
    );

    const knapper = (
        <>
            <LagreKnapp type="submit" form={formId} size={knappestorrelse} {...lagreKnappProps}>
                {lagretekst}
            </LagreKnapp>
            <Button
                type="button"
                size={knappestorrelse}
                variant="secondary"
                onClick={() => {
                    reset();
                    onAvbryt?.();
                }}
            >
                Avbryt
            </Button>
        </>
    );

    if (children) {
        return children({ felter, knapper });
    }

    return (
        <VStack gap="space-32">
            {felter}
            <HStack gap="space-16">{knapper}</HStack>
        </VStack>
    );
};

export default TilskuddsutgiftSkjemaGammel;
