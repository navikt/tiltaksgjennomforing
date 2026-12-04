import { useSyncExternalStore } from 'react';
import { BodyShort, Box, HStack, ReadMore, Switch, VStack } from '@navikt/ds-react';

import { settInternSporingsvalg, useInternSporingAktiv } from './internSporingsvalg';
import { abonnerPaSporingsRolle, hentSisteKjenteSporingsflate } from './sporing';

// Ligger i felles layout, slik at bryteren også vises på offentlige sider der intern sporing fortsetter.
function SporingInfo() {
    const sporingAktiv = useInternSporingAktiv();
    const flate = useSyncExternalStore(abonnerPaSporingsRolle, hentSisteKjenteSporingsflate);

    if (flate !== 'intern') {
        return null;
    }

    return (
        <Box
            as="footer"
            background="raised"
            borderColor="neutral-subtle"
            borderWidth="1 0 0 0"
            padding="space-16"
            marginBlock="space-32 space-0"
        >
            <VStack gap="space-8">
                <HStack gap="space-16" align="center" justify="space-between" wrap>
                    <BodyShort size="small">
                        Vi samler inn statistikk om hvordan løsningen brukes, slik at vi kan forbedre den.
                    </BodyShort>
                    <Switch
                        size="small"
                        checked={sporingAktiv}
                        onChange={(event) => settInternSporingsvalg(event.target.checked)}
                    >
                        Samle statistikk
                    </Switch>
                </HStack>
                <ReadMore size="small" header="Hva samler vi inn?">
                    <VStack gap="space-8">
                        <BodyShort size="small">
                            Vi registrerer hvilke sider som blir åpnet, hvilken type side det er, hvilken side du kom
                            fra og hvilken rolle du er logget inn med. Fødselsnummer og Nav-ident blir fjernet før
                            dataene sendes, og vi lagrer ikke søkeord eller annet innhold fra adressefeltet.
                        </BodyShort>
                        <BodyShort size="small">
                            Statistikken brukes til å forbedre løsningen, ikke til å følge med på den enkelte veileder
                            eller beslutter. Du kan skru den av når du vil. Valget lagres i nettleseren din.
                        </BodyShort>
                    </VStack>
                </ReadMore>
            </VStack>
        </Box>
    );
}

export default SporingInfo;
