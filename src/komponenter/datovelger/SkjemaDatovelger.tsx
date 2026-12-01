import { DatePicker, useDatepicker } from '@navikt/ds-react';
import { addDays, isValid, parseISO } from 'date-fns';
import { datoVedMidnatt, formaterDato } from '@/utils/datoUtils';
import { useEffect, useRef } from 'react';

export interface Props {
    label: string;
    description?: string;
    onChange: (dato?: string) => Promise<void> | void;
    minDate?: Date;
    maxDate?: Date;
    error?: string | boolean;
    value?: string;
}

const SkjemaDatovelger = (props: Props) => {
    const { label, description, onChange, minDate, maxDate, error, value } = props;

    const forrigeValueRef = useRef(value);
    const nullstillerRef = useRef(false);

    const parsedValue = value ? parseISO(value) : undefined;
    const defaultSelected = parsedValue && isValid(parsedValue) ? datoVedMidnatt(parsedValue) : undefined;
    const { datepickerProps, inputProps, reset } = useDatepicker({
        fromDate: datoVedMidnatt(minDate),
        toDate: datoVedMidnatt(maxDate),
        inputFormat: 'dd.MM.yyyy',
        allowTwoDigitYear: false,
        defaultSelected,
        onValidate: (val) => {
            if (val.isBefore && minDate) {
                return onChange(formaterDato(addDays(minDate, -1), 'yyyy-MM-dd'));
            }
            if (val.isAfter && maxDate) {
                return onChange(formaterDato(addDays(maxDate, 1), 'yyyy-MM-dd'));
            }
            if (val.isInvalid) {
                return onChange('Invalid');
            }
        },
        onDateChange: (dato) => {
            if (!nullstillerRef.current) {
                onChange(dato ? formaterDato(dato, 'yyyy-MM-dd') : undefined);
            }
        },
    });

    const resetRef = useRef(reset);
    resetRef.current = reset;

    useEffect(() => {
        if (forrigeValueRef.current && !value) {
            nullstillerRef.current = true;
            resetRef.current();
            nullstillerRef.current = false;
        }
        forrigeValueRef.current = value;
    }, [value]);

    return (
        <DatePicker {...datepickerProps}>
            <DatePicker.Input
                {...inputProps}
                placeholder="dd.mm.åååå"
                label={label}
                description={description}
                error={error}
            />
        </DatePicker>
    );
};

export default SkjemaDatovelger;
