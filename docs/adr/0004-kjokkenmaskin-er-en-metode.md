# Kjøkkenmaskin er en metode, ikke en ny oppskrift

Appen er laget for eltefritt brød, men lar brukeren elte i kjøkkenmaskin.
Metode (Eltefri eller Kjøkkenmaskin) er et eget valg ved siden av heveform og
hevemetode. Eltefri er standard.

I en eltefri deig er det tiden som bygger glutenet, og derfor er korteste
bulkheving i Klassisk 4 timer. Maskinen gjør den jobben på forhånd, så med
Kjøkkenmaskin er grensen 1 time. Hevebudsjettet (ADR 0001) regnes likt for
begge. Gjærbrød etterhever 1 time i stedet for 1,5 i Klassisk, som i de eltede
oppskriftene vi har sammenlignet med. Hydrering og steking er uendret.

## Deigtemperaturen er en antakelse

Maskinen varmer deigen, så vanntemperaturen sier lite om hvor varm den blir.
Vi regner med 24 °C etter elting og spør ikke brukeren. To grader feil flytter
gjærmengden rundt 6 % ved kort heving og 2 % ved 14 timer. Temperaturen kan
heller ikke måles før gjæren er i deigen.

## Vurderte alternativer

- **Valgfri deigtemperatur.** Et valg til, for en forskjell som er mindre enn
  usikkerheten i modellen.
- **Elting for hånd, som i Eltevill.** Deig på 70–75 % hydrering er klissete å
  elte for hånd, og eltefri dekker behovet for å slippe maskin.

## Konsekvenser

- Valget av vanntemperatur skjules med Kjøkkenmaskin. Oppskriften ber om kaldt
  vann.
- Bakeplanen får et eltesteg på 15 minutter. Det er et anslag.
- Surdeig hever ikke raskere av å bli eltet. Surdeigskoblingen er uendret, og
  gevinsten er bare at deigen ikke må brettes.
- Hydreringsområdene er satt for eltefri deig og kan være litt høye for noen
  maskiner.
