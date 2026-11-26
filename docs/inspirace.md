# Inspirace pro třetí kolo (26. 11. 2026)

Zdroje: Awwwards (Sites of the Day, čestná uznání, nominace), Codrops. Godly nepomohlo, `godly.website`
přesměrovává na recent.design a oborového tam nic není.

Jak to číst: všechny odkazy se při průzkumu načetly. Písma a knihovny jsou vyčtené ze zdrojového kódu.
Weby jsme neprocházeli v prohlížeči (Roman hraje, headless Chrome jsme na cizí weby nepouštěli), takže
popis interakcí vychází z popisků na Awwwards a z kódu, ne z vlastního pozorování. Z žádného webu se
nepřebírá vzhled 1:1, jen princip.

## Vybrané weby

| Web | Odkaz | Co si bereme | Proč to sedí na STRUTTURA | Kde to je v našem webu |
| --- | --- | --- | --- | --- |
| Marvell Tile & Stone (SOTD 7. 5. 2026) | https://www.marvellco.com.au/ · https://www.awwwards.com/sites/marvell-tile-stone | Dva tóny (světlá + jedna tmavá), žádná třetí barva. Realizace jako mozaika s různými výřezy téže zakázky. | Oborově nejbližší oceněný web: řemeslná firma s prémiovým tónem. | Paleta grafit + křída, mosaz jen na akci a průběh. Sekce Realizace s různými poměry stran. |
| Petralithe (čestné uznání 18. 11. 2025) | https://www.petralithe.com/ · https://www.awwwards.com/sites/petralithe | Montáž ve třech krocích, každý krok má vlastní obraz. Materiál ukázaný zblízka. | Také minerální pryskyřice, prodávaná přes povrch. | Postup: pět kroků, každý s vlastním obrazem, který drží na místě, zatímco text projíždí. |
| Dirty Hands (nominace) | https://dirtyhands.space/ · https://www.awwwards.com/sites/dirtyhands-interior-ceramics | Stopa materiálu za kurzorem. Nebereme zvuk ani vstupní bránu. | U nás stopu nahrazuje světlo, které jde po hladině za kurzorem. | Vzorník: odlesk okna na lité ploše sleduje kurzor. |
| Palet (čestné uznání 4. 4. 2024) | https://palet.shop/ · https://www.awwwards.com/sites/palet-bespoke-ceramic-tiles | Hero je jedna věta a jedno tlačítko. Vzorek jako hlavní ovládací prvek. | Zákazník si chce odstín osahat dřív, než zavolá. | Úvod: jedna věta přes celou šířku, jedna akce. Vzorník s velkými vzorky. |
| DC Carpentry & Construction (nominace 12. 11. 2026) | https://dcspaces.co.uk/ · https://www.awwwards.com/sites/dc-carpentry-construction | Telefon a nezávazná nabídka vidět pořád. Zakázka etapu po etapě. Jde to bez WebGL a s malým HTML. | Stejně velká řemeslná firma. | Hlavička s telefonem a tlačítkem poptávky po celou dobu, na mobilu pevná lišta dole. |
| Nakagawa (čestné uznání 30. 10. 2026) | https://nakagawa-corp.com/ · https://www.awwwards.com/sites/nakagawa-co-ltd | Fotky s popisky toho, co není vidět. Nebereme načítací obrazovku s procenty. | Naše téma je přesně tohle: co je pod povrchem. | Skladba: jádrový vývrt, jediná připnutá scéna stránky. |
| Belgrade Arbor (SOTD 17. 10. 2026) | https://belgradearbor.rs/en · https://www.awwwards.com/sites/belgrade-arbor | Jeden motiv z námětu se vrací až do patičky. | Náš motiv je hladina, která se sama srovná. | Hrana každé nové plochy přiteče prohnutá a srovná se do roviny, od úvodu po patičku. |
| Santal (SOTD 15. 11. 2026) | https://santalarch.com · https://www.awwwards.com/sites/santal | Jedno bezpatkové písmo ve velkém měřítku, hero jako jediná věta. Nebereme nekonečný posun a intro. | Logo STRUTTURA je tučný grotesk, velké písmo z něj vychází. | Titulky v Archivu ve velikosti kolem 8 vw, text v Instrument Sans. |
| Still / Form (čestné uznání 1. 11. 2026) | https://stillform.homes/ · https://www.awwwards.com/sites/still-form | Titulek z úvodu se zopakuje v závěru, patička jako redakční závěr, ne mapa webu. | Tvrzení „z jednoho kusu“ má stránku otevřít i zavřít. | Závěr před formulářem a jméno přes celou šířku v patičce. |

## Techniky z Codrops

| Návod | Odkaz | Co si bereme |
| --- | --- | --- |
| SVG Mask Transitions on Scroll | https://tympanus.net/codrops/2026/03/11/svg-mask-transitions-on-scroll-with-gsap-and-scrolltrigger/ | Přechod mezi plochami maskou místo střihu. U nás jedna křivka SVG na hraně sekce, bez GSAP. |
| Sticky Grid Scroll | https://tympanus.net/codrops/2026/03/02/sticky-grid-scroll-building-a-scroll-driven-animated-grid/ | Připnutá scéna s jednou časovou osou rozdělenou na fáze. Vzor pro jádrový vývrt. |
| Dual-Scene Fluid X-Ray Reveal | https://tympanus.net/codrops/2026/03/23/building-a-dual-scene-fluid-x-ray-reveal-effect-in-three-js/ | Jen princip povrch a pod ním vrstvy. Three.js nepřidáváme. |
| Kinetic Typography | https://tympanus.net/codrops/2026/11/10/kinetic-typography-gsap/ | Text, který se plní inkoustem v tempu čtení, s ohledem na výkon a omezený pohyb. |

## Co se na oceněných webech opakuje a co z toho držíme

1. Dva tóny a jeden akcent.
2. Dvě písma, jedno výrazné a jedno neutrální. Největší text stránky kolem 8 vw.
3. Krátké hero: pár slov, obraz přes celou obrazovku, nejvýš jedno tlačítko.
4. Jedna připnutá scéna na stránku.
5. Velké fotky s ostrými rohy.
6. Proces má 3 až 6 kroků a každý má vlastní obraz.
7. Závěr opakuje úvod.
8. Mobil se navrhuje zvlášť.

## Co nepřebíráme

1. Načítací obrazovky a vstupní brány. Zdržují a známku za design nezvedají.
2. 3D prohlídky, nekonečný posun, zvuk, únos kolečka myši. Posun je nativní.
3. Text 9 až 13 px a text přes fotku bez klidné plochy.
4. Schovanou navigaci a kontakt.
5. Druhý efekt ve WebGL. Na stránce je jediný (vzorník), spouští se až u něj a úvod stojí na ostré fotce.
