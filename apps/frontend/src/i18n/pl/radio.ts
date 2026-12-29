import * as at from '../../core/landmark-nodes';
import type { RadioFacts, RadioScript } from '../../core/radio-lines';
import type { Words } from '../facts';
import type { Wording } from '../wording';
import { show } from './live-show';
import { form } from './numbers';
import { declined, fugitiveOf } from './people';
import { placeForms } from './places';
import { ticket } from './tickets';
import { transit } from './transit-show';

/** Masculine, for "razy" and "dni". */
const NUMBERS = ['zero', 'jeden', 'dwa', 'trzy', 'cztery', 'pięć', 'sześć', 'siedem', 'osiem', 'dziewięć', 'dziesięć'];
const OF_NUMBERS = [
  'zera',
  'jednej',
  'dwóch',
  'trzech',
  'czterech',
  'pięciu',
  'sześciu',
  'siedmiu',
  'ośmiu',
  'dziewięciu',
  'dziesięciu',
];

const ofRounds = (count: number) => form(count, { one: 'runda', few: 'rundy', many: 'rund', other: 'rund' });

function rounds(count: number): string {
  if (count === 1) return 'jedna runda';
  if (count === 2) return 'dwie rundy';
  return NUMBERS[count] ? `${NUMBERS[count]} ${ofRounds(count)}` : 'milion rund';
}

const left = (count: number) =>
  `${form(count, { one: 'została', few: 'zostały', many: 'zostało', other: 'zostało' })} ${rounds(count)}`;

/** `left` is a sentence's verb and subject together, because the verb depends on the number: "zostały trzy rundy". */
function words({ theme, ride, stop, mate, count, roundsLeft }: RadioFacts): Words {
  const fugitive = fugitiveOf(theme);
  const place = stop && placeForms(stop);
  const by = ride && ticket(theme, ride);
  const who = mate && declined(mate);
  return {
    x: fugitive.nom,
    'x.gen': fugitive.gen,
    'x.acc': fugitive.acc,
    ride: by?.nom,
    'ride.acc': by?.acc,
    n: count === undefined ? undefined : (NUMBERS[count] ?? 'milion'),
    'n.rounds': count === undefined ? undefined : rounds(count),
    'n.rounds.gen':
      count === undefined ? undefined : `${OF_NUMBERS[count] ?? 'miliona'} ${count === 1 ? 'rundy' : 'rund'}`,
    place: place?.name,
    where: place?.where,
    mate: who?.nom,
    'mate.voc': who?.voc,
    rounds: roundsLeft === undefined ? undefined : rounds(roundsLeft),
    left: roundsLeft === undefined ? undefined : left(roundsLeft),
  };
}

const temperament: Wording['radio']['temperament'] = {
  veteran: 'trzydzieści lat służby',
  rookie: 'pierwszy tydzień',
  stickler: 'chodzący regulamin',
  theorist: 'ma teorię',
  hungry: 'bez obiadu',
  fugitive: 'na waszej częstotliwości',
};

const shared: RadioScript = {
  opening: {
    veteran: [
      'Próba łączności. Kto mnie słyszy, niech się tak nie cieszy.',
      'Nowe baterie. Stary szum. Ruszamy.',
      'Najpierw wyjścia. Wszyscy o nich zapominają.',
    ],
    rookie: [
      'Raz, dwa, próba. Działa? Zawsze {me:chciałem|chciałam} powiedzieć „bez odbioru”. Bez odbioru! Halo? Czemu nikt nie odpowiada?',
      'Słychać mnie? Dobrze. To mój pewny głos.',
      'Pierwszy ślad! Aha. To mój but.',
    ],
    stickler: [
      'Uwaga, wszyscy. Na tym kanale tylko sprawy służbowe. I żadnego „poszłem”.',
      'Uruchomić stopery. Kto gwiżdże, niech przestanie.',
      'Mówimy po kolei. Najpierw ja.',
    ],
    theorist: [
      'Wiem już, jak to się skończy. Mam tylko mały kłopot ze środkiem.',
      'A jeśli pierwszy ruch to wiadomość? Dla kogo?',
      'Mam dwie teorie. Za chwilę będzie trzecia.',
    ],
    hungry: [
      'Zanim ruszymy: kto wziął kanapki? Nikt? Z kim ja pracuję.',
      'Weźcie mapę. Mam ręce pełne tostów.',
      'Jeśli skończymy do szóstej, znam dobry lokal.',
    ],
    fugitive: [
      'Dobry wieczór państwu. Proszę sobie nie przeszkadzać, ja tu tylko słucham.',
      'Słyszę wasze oddechy. Już się denerwujecie?',
      'Dać wam fory? Za późno.',
    ],
  },
  streak: {
    veteran: [
      'Znowu {ride}. Albo sentyment, albo {x:się zgubił|się zgubiła}.',
      '{N} razy z rzędu {ride}. {me:Miałem|Miałam} małżeństwa z krótszym stażem.',
    ],
    rookie: [
      'Już {n} razy {ride}! Czy to jest trop? Wygląda jak trop!',
      '{N} razy z rzędu! Jeszcze raz {ride} i dyżurny wisi mi funta!',
    ],
    stickler: [
      'Ponownie {ride}. To już {n} razy. Prowadzę na to osobną rubrykę.',
      'Znów {ride}. Ktoś tu najwyraźniej zbiera naklejki na maskotkę.',
    ],
    theorist: [
      '{Ride}, {n} razy. To się układa w jakieś słowo. Chwila. Układa się w „{ride}”.',
      '{N} razy {ride}. Nikt nie robi tego przypadkiem. Oprócz mojej ciotki.',
    ],
    hungry: [
      'Znowu {ride}? Ja bym nie {me:zjadł|zjadła} tego samego {n} dni z rzędu. Dobra, {me:zjadłbym|zjadłabym}.',
      '{N} razy to samo. Nawet ja czasem zmieniam ser na szynkę.',
    ],
  },
  secret: {
    veteran: [
      'Bilet schowany. Za moich czasów złodziej stał w kolejce jak człowiek.',
      'Ślady zatarte. I dobrze, inaczej {me:byłbym urażony|byłabym urażona}.',
    ],
    rookie: [
      '{x:Schował|Schowała} bilet! To tak można? Można. Aha.',
      'W notesie mam słowo „tajemnica”. Podkreślone. Dwa razy!',
    ],
    stickler: [
      'Podróż środkiem nieujawnionym. Jest na to paragraf. Mojego autorstwa.',
      'W formularzu mam na to rubrykę. Rubryka „inne”.',
    ],
    theorist: [
      'Coś ukrywa. I właśnie to próbuje przed nami ukryć.',
      'To mogło być cokolwiek. Do tego {me:zawęziłem|zawęziłam} listę.',
    ],
    hungry: [
      'Nie przyzna się, czym jeździ. Ja tak mam z ciastkami.',
      'Nie wiadomo, jak {x:uciekł|uciekła}. I druga zagadka: kto ma mój termos?',
    ],
    fugitive: [
      'Jak {me:jechałem|jechałam}? Wygodnie, dziękuję.',
      'Bilet? {me:Pokazałbym|Pokazałabym}, ale wszystkim byłoby głupio.',
      'Odrobina tajemnicy dobrze robi każdemu związkowi. Naszemu też.',
      'Bilet jest wasz. Historia zostaje ze mną.',
    ],
  },
  double: {
    veteran: [
      'Dwa ruchy naraz. Ja po jednym muszę chwilę posiedzieć.',
      'Pośpiech? Świetnie. Gdy się człowiek spieszy, to się pościg cieszy.',
    ],
    rookie: [
      'Dwa razy! A ja dopiero {me:zapisałem|zapisałam} pierwszy!',
      'A my też możemy dwa razy? Nie? Tylko pytam.',
    ],
    stickler: [
      'Dwa ruchy. {me:Sprawdziłem|Sprawdziłam} w regulaminie: wolno. Skargę i tak {me:złożyłem|złożyłam}.',
      'Dwa ruchy w jednej turze. Niektórych w domu uczono czekać na swoją kolej.',
    ],
    theorist: [
      'Dwa ruchy. Jeden to blef. Może oba. Potrzebna mi większa serwetka.',
      'Dwa naraz. {X} wie, że {me:byłem|byłam} o krok od przełomu.',
    ],
    hungry: [
      'Dwa ruchy? Ja przez cały dzień {me:zrobiłem|zrobiłam} dwa. Oba do lodówki.',
      'Dwa podejścia, jedno po drugim. Znam to z bufetu.',
    ],
    fugitive: [
      'Na każdy wasz krok mam dwa swoje. Proszę nie zostawać w tyle.',
      '{me:Poczekałbym|Poczekałabym}, ale tak ładnie staliście.',
      'Mrugnęliście. Dwa razy.',
    ],
  },
  sighting: {
    veteran: [
      'Widziano {x:go|ją} {where}. A ja w nowych butach.',
      '{X} {where}, jak gdyby nigdy nic. Trzydzieści lat służby, a dalej boli.',
      '{Where}. Pięknie. Kolejne miejsce, w którym już nigdy nie odpocznę.',
      '{Where}. Patrzcie, kto wyjdzie, gdy wejdziemy.',
    ],
    rookie: [
      '{Where}! Wiem, gdzie to jest! Mniej więcej! Biegnę!',
      'To {x:on|ona}! {Where}! Na plakacie {x:był niższy|była niższa}!',
      '{Where}! Mam to na mapie! Cały czas {me:trzymałem|trzymałam} tam kciuk!',
      '{Where}! Zajmę się tym! Gdzie ta północ?',
    ],
    stickler: [
      'Ujawnienie {where}. Wpisane tuszem. Proszę tam niczego nie dotykać.',
      '{Where}. {me:Wbiłem|Wbiłam} w mapę pinezkę. I drugą, dla powagi.',
      'Widziano {x:go|ją} {where}. Zapiszcie godzinę. Nie, tę prawdziwą.',
      '{Where}. Najpierw zapiszcie godzinę, potem biegnijcie.',
    ],
    theorist: [
      '{Where}. {me:Miałem|Miałam} to zakreślone. Wszystko {me:miałem|miałam} zakreślone, ale jednak.',
      '{Where}. Dokładnie tak {me:przewidziałem|przewidziałam}. Poza adresem.',
      '{Where}. No jasne. To oczywiste, odkąd mi powiedziano.',
      '{Where}. To wyjaśnia pierwszy ruch. Prawie.',
    ],
    hungry: [
      '{Where}? Tam obok mają świetne pączki. Podaję wyłącznie operacyjnie.',
      'Jest {where}. Nikt niczego nie je, dopóki nie dojadę.',
      '{Where}. {me:Byłbym|Byłabym} tam w porze obiadu, gdybym {me:miał|miała} obiad.',
      '{Where}. Trafię tam z zamkniętymi oczami. Po zapachu kawy.',
    ],
    fugitive: [
      'Tak, to ja {me:stałem|stałam} {where}. {me:Pomachałbym|Pomachałabym}, ale zaraz byście to zapisali.',
      '{Where}. Na plakat proszę lewy profil.',
      'Uroczo {where}. Polecam każdemu, kogo akurat nikt nie goni.',
      'Już wiecie, gdzie {me:byłem|byłam}. Historia to taki niedoceniany przedmiot.',
      'Podobał się płaszcz? {me:Włożyłem|Włożyłam} specjalnie dla was.',
      '{Where}. Mam nadzieję, że to mój lepszy profil.',
    ],
  },
  arrive: {
    veteran: [
      'Jestem {where}. Kolana dojadą za jakieś dziesięć minut.',
      '{Place}. Kiedyś kogoś tu {me:zamknąłem|zamknęłam}. Do dziś przysyła kartki na święta.',
    ],
    rookie: [
      'Jestem {where}! Trzymam pozycję! Tak się trzyma pozycję?',
      'Stoję {where} i ktoś zapytał mnie o drogę! {me:Wysłałem|Wysłałam} go do was!',
    ],
    stickler: [
      'Zajmuję pozycję {where}. {me:Wylegitymowałem|Wylegitymowałam} już jednego gołębia.',
      '{Place}. Nikt tu nie stoi po prawej stronie. Trochę mi zejdzie.',
    ],
    theorist: [
      'Jestem {where}. Coś mi tu śmierdzi. Możliwe, że kanalizacja.',
      '{Place}. Na miejscu {x.gen} nigdy bym tu nie {me:przyszedł|przyszła}. Więc jestem.',
    ],
    hungry: [
      'Jestem {where}. Najpierw przeszukam piekarnię. Bardzo dokładnie.',
      '{Place}: teren zabezpieczony. Hot dog też. Więcej pytań nie przyjmuję.',
    ],
  },
  colleague: {
    veteran: [
      '{Mate} już {where}. Zwiedzamy w niedziele, nie na służbie.',
      '{Mate} stoi {where}. Jeśli jest tam ławka, to ją rezerwuję.',
    ],
    rookie: [
      '{Mate} stoi {where}, a ja przy koszu na śmieci. Nie zazdroszczę. Zdobywam doświadczenie.',
      '{Mate.voc}, jeśli stoisz {where}, to pomachaj! O, macha! Nie, to nie ty.',
    ],
    stickler: [
      '{Mate.voc}, skoro już stoisz {where}, wsadź koszulę w spodnie. Ludzie robią zdjęcia.',
      'Odnotowuję: {mate}, {place}. Cztery minuty opóźnienia. Tak, mamy harmonogram.',
    ],
    theorist: [
      '{Mate} {where}. Trójkąt się domyka. Proszę nie pytać, jaki trójkąt.',
      '{Mate} {where}, ja tutaj. {X} jest gdzieś pomiędzy. Czyli w Londynie.',
    ],
    hungry: [
      '{Mate.voc}, skoro już jesteś {where}, weź mi coś z frytkami.',
      '{Mate} jest {where}. Tam na rogu dają jeść. Ja nic nie sugeruję.',
    ],
  },
  'last-ticket': {
    veteran: ['Ostatni bilet na {ride.acc}. Zachowam go na coś, dla czego warto wstać z ławki.'],
    rookie: ['Został mi jeden bilet na {ride.acc}! A ja {me:myślałem|myślałam}, że to pamiątki!'],
    stickler: ['Jeden bilet na {ride.acc}. Spoczywa w kopercie z napisem „bilet”.'],
    theorist: [
      'Ostatni bilet na {ride.acc}. {X} chce, żebym go {me:użył|użyła}. Więc nie użyję. Chyba że właśnie tego chce.',
    ],
    hungry: ['Ostatni bilet na {ride.acc}. {me:Znalazłem|Znalazłam} go w kanapce.'],
  },
  'out-of-tickets': {
    veteran: ['Skończyły mi się bilety na {ride.acc}. Podobno spacery są zdrowe. Mówią to ci, co siedzą.'],
    rookie: ['Nie mam już biletów na {ride.acc}. Jest na to formularz? Na pewno jest formularz.'],
    stickler: ['Bilety na {ride.acc} wykorzystane. Odcinki zachowuję. Chronologicznie.'],
    theorist: ['Koniec biletów na {ride.acc}. Teraz {x} w życiu nie zgadnie, dokąd idę. Ja też nie.'],
    hungry: ['Nie mam biletów na {ride.acc}. {me:Przeszukałem|Przeszukałam} kieszenie. Jest za to krówka.'],
  },
  quiet: {
    veteran: [
      '{N.rounds} i nic. Kiedyś całą noc {me:pilnowałem|pilnowałam} pomnika. Więcej się działo.',
      'Ani widu, ani słychu. Albo to geniusz, albo drzemka. Mnie bliżej do drzemki.',
    ],
    rookie: [
      'Strasznie cicho. Zawsze jest tak cicho? Mogę coś zanucić.',
      'Przez dziesięć minut {me:śledziłem|śledziłam} podejrzaną postać. To była skrzynka na listy.',
    ],
    stickler: [
      '{N.rounds} bez ujawnienia. {me:Ułożyłem|Ułożyłam} podejrzenia alfabetycznie.',
      'Wciąż nic. I proszę przestać zgłaszać koty.',
    ],
    theorist: [
      '{N.rounds} ciszy. To nie jest cisza. To ktoś, kto milczy.',
      'A jeśli {x} to ktoś z nas? {me:Zrobiłem|Zrobiłam} listę podejrzanych. Jestem na niej.',
    ],
    hungry: [
      'Od {n.rounds.gen} nic. W całej okolicy słychać tylko mój brzuch.',
      'Jeśli {x} siedzi teraz w cieple nad kartą dań, to się obrażę.',
    ],
    fugitive: [
      'Taka cisza, że słychać, jak myślicie. A nie, to deszcz.',
      'Dalej szukacie? {me:Zdążyłem|Zdążyłam} przeczytać gazetę. Piszą o mnie.',
      'Powiedzcie coś. Noc długa, a książkę {me:zostawiłem|zostawiłam} w domu.',
    ],
  },
  soon: {
    veteran: ['W następnej rundzie {x} musi się pokazać. Buty na nogi. W miarę możliwości oba.'],
    rookie: ['W następnej rundzie {x:go|ją} zobaczymy! Aż się {me:uczesałem|uczesałam}!'],
    stickler: [
      'Następna runda: ujawnienie. Proszę zaostrzyć ołówki.',
      'Za rundę {x:go|ją} zobaczymy. Zakaz mrugania. To polecenie służbowe.',
    ],
    theorist: [
      'Za rundę wszystko się wyjaśni. Do tego czasu mam rację.',
      'Za rundę {x} pokaże twarz. Mam już portret pamięciowy. Wyszedł głównie kapelusz.',
    ],
    hungry: ['{X} będzie lada chwila. Moja pizza też miała być. Dwie godziny temu.'],
  },
  late: {
    veteran: ['{Left}. Katar trwa u mnie dłużej.', 'Noc się kończy. Łapcie {x:go|ją}, póki jeszcze czuję stopy.'],
    rookie: [
      'Już tylko {rounds}! A ja {me:powiedziałem|powiedziałam} mamie, że już {x:go|ją} mamy!',
      'Jak nam ucieknie, proponuję zwalić na pogodę.',
    ],
    stickler: [
      '{Left}. Piszę już dwa raporty. Jeden z nich jest optymistyczny.',
      'Czas nagli. {me:Przeszedłem|Przeszłam} właśnie na czerwonym. Nie chcę o tym mówić.',
    ],
    theorist: [
      '{Left}. Wszystko idzie zgodnie z planem. Plan to teraz głównie bieganie.',
      'Teraz albo nigdy. Na razie prowadzi „nigdy”.',
    ],
    hungry: [
      '{Left}, a mnie się odechciało jeść. Proszę wezwać lekarza.',
      'Jak to się skończy, zjem materiał dowodowy.',
    ],
    fugitive: [
      '{Left}. Zaczynam się pakować.',
      'Już prawie świt. {me:Zaprosiłbym|Zaprosiłabym} was na śniadanie, ale przyniesiecie kajdanki.',
      'Głowy do góry. Taki spacer to samo zdrowie.',
    ],
  },
  idle: {
    veteran: [
      'Mam buty starsze niż {x}.',
      'Kto tak dyszy na tym kanale? Dobrze ci idzie. Nie przestawaj.',
      'Trzydzieści lat służby, a herbata dalej smakuje jak deszcz.',
      'Moje stopy złożyły wniosek o wcześniejszą emeryturę. Popieram.',
      'To klikanie? Ktoś się opiera o przycisk.',
    ],
    rookie: [
      '{me:Krzyknąłem|Krzyknęłam} „nie ruszać się!” do pomnika. Posłuchał!',
      'Czy to źle, jeśli mapa była do góry nogami? Teoretycznie? Od początku?',
      'Niechcący {me:zagwizdałem|zagwizdałam}. Przepraszam wszystkich. A najbardziej tego konia.',
      'Lupę dostaje się od razu czy dopiero po okresie próbnym?',
      'Jak szybko wolno biegać na służbie?',
    ],
    stickler: [
      'Przypominam: „ej, ty” nie jest zatwierdzonym kryptonimem.',
      'Za wystawanie na rogu {me:udzieliłem|udzieliłam} sobie pouczenia. Przyjęte ze skruchą.',
      'Ktoś oddał radio całe lepkie. Będę zdejmować odciski palców.',
      'Kto tak pstryka długopisem? Znajdę cię szybciej niż {x.acc}.',
      'Przy takim złożeniu mapy tracimy całą dzielnicę.',
    ],
    theorist: [
      'Wiem, jak {x} to robi. Nie wiem tylko co.',
      'Podejrzani są wszyscy. Zwłaszcza ten gołąb. Widzę go już na drugim przystanku.',
      'Przypadki nie istnieją. Zabawne, akurat {me:miałem|miałam} to powiedzieć.',
      '{me:Zaufałem|Zaufałam} instynktowi. Teraz błądzimy razem.',
      'Po połączeniu kropek wychodzi kaczka.',
    ],
    hungry: [
      'Czy ktoś jeszcze czuje smażoną cebulkę, czy to już nadzieja?',
      '{me:Zgłosiłem|Zgłosiłam} się, bo {me:usłyszałem|usłyszałam} „obiad”. Mówili „obława”.',
      'Raport z obserwacji: budka z frytkami zamknięta. Morale również.',
      'Ktoś je chipsy na tym kanale. Żądam nazwiska. I smaku.',
      'To szeleści moja paczka chipsów. Przepraszam.',
    ],
  },
};

const classic: RadioScript = {
  taxi: {
    veteran: [
      'Taksówka. Oby trafił na gadatliwego. Należy mu się.',
      'Czarna taksówka w czarną noc. Czyli szukamy czegoś ciemnego.',
    ],
    rookie: [
      'Wziął taksówkę! Mogę powiedzieć „za tą taksówką!”? Ćwiczyłam przed lustrem!',
      'Taksówka! Łapać drugą czy biec jak w filmie?',
    ],
    stickler: ['Taksówka. Mam nadzieję, że bierze paragony. Ja bym brał.'],
    theorist: ['Taksówka. Kierowca coś wie. Oni wiedzą wszystko. Zwłaszcza o polityce.'],
    hungry: ['Taksówka? Przy mojej pensji to obiad z dwóch dań i kompot.'],
  },
  bus: {
    veteran: [
      'Nocny autobus. Szukamy człowieka, który żałuje swoich decyzji.',
      'Nie goń autobusu. Dogonisz go na światłach.',
    ],
    rookie: ['Jest w autobusie! Na pewno na górze, z samego przodu! Ja bym tam siedziała!'],
    stickler: ['Pojechał autobusem. Mam nadzieję, że ustąpił miejsca.'],
    theorist: ['Autobus. Czekasz całą noc na trop, a przyjeżdża „zjazd do zajezdni”.'],
    hungry: ['Autobus. Na górze ktoś je frytki. Zawsze ktoś je frytki.'],
  },
  underground: {
    veteran: [
      'Jest w metrze. Mój parasol też, od 1987 roku. Jakby co, jest w kratkę.',
      'Metro, i to w noc remontów. Ten człowiek ma nerwy ze stali.',
    ],
    rookie: ['Metro! To kto ma uważać na odstęp, on czy ja? Oboje? Dobra, oboje.'],
    stickler: ['Metro. Jeśli na ruchomych schodach stał po lewej, proszę dopisać to do zarzutów.'],
    theorist: [
      'Zszedł do podziemia. Powtarzam to od tygodni, ale teraz dosłownie.',
      'Jeśli złożę plan metra dokładnie tu, mamy go.',
    ],
    hungry: ['Metro. Ciepło, duszno i czyjś kebab. Prawie mu zazdroszczę.'],
  },
  secret: {
    theorist: ['Tajny bilet. Może to prom. To nigdy nie jest prom. I właśnie dlatego to prom.'],
    stickler: ['Tajny bilet. Nieskasowany. Kontroler będzie mi się tłumaczył.'],
  },
  idle: {
    veteran: ['Idzie mgła. I dobrze. Korzystniej w niej wyglądam.'],
    stickler: ['Zegar na mojej ulicy spóźnia się cztery minuty. Powiadomiłem Big Bena.'],
  },
};

const harryPotter: RadioScript = {
  taxi: {
    veteran: ['Teleportacja. Trzask i po niej. Stała czujność! I zatyczki do uszu.'],
    rookie: ['Teleportowała się! Ja przy ostatniej próbie zostawiłam brew w Kornwalii.'],
    stickler: ['Cel, wola, namysł. Dwa z trzech mogę jej zaliczyć.'],
    theorist: [
      'Teleportowała się. Poczułem to w bliźnie. Albo krzywo na niej spałem.',
      'To trzask teleportacji czy moich okularów?',
    ],
    hungry: ['Teleportacja na pusty żołądek? Wariatka. Ale szacunek.'],
  },
  bus: {
    veteran: ['Błędny Rycerz? To wystarczająca kara jak na jedną noc.'],
    rookie: ['Błędny Rycerz! Przewróciłam się tam już na każdym piętrze!'],
    stickler: ['Błędny Rycerz nie ma pasów bezpieczeństwa. Poduszki się nie liczą.'],
    theorist: ['Błędny Rycerz. Nikt jej nie widział. Tam wszyscy jadą z zamkniętymi oczami.'],
    hungry: [
      'Błędny Rycerz. Za herbatę się dopłaca. Warto. Starcza na całe ubranie.',
      'Szybko, zanim autobus przerobi mi obiad na zupę.',
    ],
  },
  underground: {
    veteran: ['Sieć Fiuu. Sprawdzić wszystkie kominki. Potem sprawdzić, co za plecami.'],
    rookie: ['Sieć Fiuu! Zawsze wypadam w cudzej kuchni. Trzymają tam dla mnie dodatkowy talerz.'],
    stickler: [
      'Sieć Fiuu wymaga wyraźnej wymowy. Czyli większość z was odpada.',
      'Czysty kominek w takiej chwili jest wysoce podejrzany.',
    ],
    theorist: ['Idźcie za sadzą. To zawsze jest sadza. Chyba że to zwykły komin.'],
    hungry: ['Sieć Fiuu. Jedno przejęzyczenie i mijasz się z kolacją. Śni mi się to po nocach.'],
  },
  secret: {
    rookie: ['Skoro jest niewidzialna, to skąd wiecie, że jej już nie złapałam?'],
    theorist: ['Pelerynę-niewidkę poznam zawsze. Po tym, że jej nie widać.'],
    hungry: ['Niewidzialna? Posypać mąką. Mam mąkę. Nie pytajcie.'],
  },
  double: {
    veteran: ['Zmieniacz czasu. Ona zrobiła dwa ruchy, a postarzałem się ja.'],
    stickler: ['Zmieniacz czasu. Ja na swoim chodziłam na dodatkowe lekcje.'],
  },
  idle: {
    veteran: ['Jedno oko na ulicę, drugie na dachy. To dar. Choć głównie migrena.'],
    rookie: ['Znowu mam różowe włosy. Zawsze tak jest, kiedy staram się nie rzucać w oczy.'],
    hungry: ['Jeśli ktoś zobaczy pająka, to mnie tu nie było.'],
  },
};

const barbie: RadioScript = {
  taxi: {
    veteran: [
      'Różowy kabriolet. To ja ją nauczyłem nim parkować. I gdzie „dziękuję”?',
      'Szukajcie auta z lepszym manikiurem niż mój.',
    ],
    rookie: ['Różowy kabriolet! Za tym brokatem!'],
    stickler: ['Różowy kabriolet. Oby włączyła kierunkowskaz. Z wdziękiem, ale włączyła.'],
    theorist: ['Różowy kabriolet. A może róż tylko chce, żebyśmy tak myśleli?'],
    hungry: ['Otwarty dach w taką pogodę? Przecież kanapki zmokną!'],
  },
  bus: {
    veteran: ['Kamper Marzeń. Za moich czasów był Namiot Marzeń. Przeciekał.'],
    rookie: ['Kamper Marzeń! Oni mają piętrowe łóżka! A my mamy przeciąg!'],
    stickler: ['Kamper Marzeń. Bardzo chciałabym zobaczyć abonament parkingowy.'],
    theorist: [
      'Kto ucieka kamperem? Ktoś, kto wszystko zaplanował. Ze śniadaniem włącznie. Aż ciarki.',
      'A jeśli kamper to po prostu torebka na kółkach?',
    ],
    hungry: ['Kamper Marzeń ma lodówkę. Powtarzam: lodówkę. Wszystkie patrole za mną.'],
  },
  underground: {
    veteran: ['Zjeżdżalnia Marzeń. Moje biodra biorą to do siebie.'],
    rookie: ['Zjeżdżalnia Marzeń! Mogę zjechać? Służbowo?', 'Stąd widzę rozbryzgi! Zostawcie mi ręcznik!'],
    stickler: ['Na Zjeżdżalni Marzeń pojedynczo i nogami do przodu. Jest tabliczka.'],
    theorist: ['Wszyscy pytają, dokąd prowadzi zjeżdżalnia. Nikt nie pyta, kto zbudował drabinkę.'],
    hungry: ['Po obiedzie nie wolno zjeżdżać. Mnie to dziś nie dotyczy.'],
  },
  secret: {
    veteran: ['Znowu przebranie. Miała już więcej zawodów niż ja krawatów.'],
    rookie: ['Może być każdym! Czy ty to ona? Powiedz coś, co powiedziałabyś tylko ty!'],
    theorist: ['Przebranie. Czyli szukamy kogoś, kto jej nie przypomina. To prawie wszyscy.'],
  },
  double: {
    rookie: ['Sprint! W szpilkach! Nawet nie jestem zła!'],
    stickler: ['Dwa ruchy i zmiana stroju. Jestem pod wrażeniem. I wypisuję mandat.'],
  },
  idle: {
    theorist: ['Nie potrzebuję teorii, żeby coś znaczyć. Ale mam ich kilka.'],
    hungry: ['W kuchni marzeń tort jest z plastiku. Nie pytajcie, skąd wiem.'],
  },
};

const themed: Wording['radio']['themed'] = {
  classic,
  'harry-potter': harryPotter,
  barbie,
  'hunger-games': {},
  toronto: {},
};

const shows: Wording['radio']['shows'] = { 'hunger-games': show, toronto: transit };

const places: Wording['radio']['places'] = {
  [at.REGENTS_PARK]: ['Regent’s Park. W zoo mówią, że stan się zgadza. Pingwiny liczyli dwa razy.'],
  [at.MARYLEBONE]: ['Marylebone. Umiem to napisać albo wymówić. Nigdy jedno i drugie.'],
  [at.BAKER_STREET]: ['Baker Street. Dziewięć osób już mi wytłumaczyło, jak one by to rozwiązały.'],
  [at.CAMDEN_MARKET]: ['Camden Market. Długi płaszcz, radio w ręku, a i tak wyglądam tu najnormalniej.'],
  [at.KINGS_CROSS]: ['King’s Cross. Ktoś wjechał wózkiem w ścianę. I patrzy z pretensją na mnie.'],
  [at.HYDE_PARK]: ['Hyde Park. Jakiś pan krzyczy ze skrzynki. Nie nasz, ale na wszelki wypadek notuję.'],
  [at.OXFORD_CIRCUS]: ['Oxford Circus. Ani lwów, ani trapezu. Poproszę zwrot pieniędzy.'],
  [at.CHINATOWN]: ['Chinatown. Ciasteczko z wróżbą mówi: „Obejrzyj się”. Za mną kaczka.'],
  [at.PICCADILLY_CIRCUS]: ['Piccadilly Circus. Tak tu jasno, że można czytać nakaz. Gdyby ktoś go wziął.'],
  [at.TRAFALGAR_SQUARE]: ['Trafalgar Square. Nelson ma najlepszy widok w mieście i milczy jak pomnik.'],
  [at.COVENT_GARDEN]: ['Covent Garden. Mim wszystko widział. Przesłuchanie idzie słabo.'],
  [at.LEICESTER_SQUARE]: ['Leicester Square. Rozwinęli czerwony dywan. Nie mówcie im, że to tylko ja.'],
  [at.BUCKINGHAM_PALACE]: ['Pałac Buckingham. Pytam gwardzistę, czy coś widział. Nie zaprzecza.'],
  [at.MILE_END]: ['Mile End, czyli koniec mili. Moje stopy naliczyły siedem.'],
  [at.WESTMINSTER]: ['Westminster. Podejrzanych typów pełno. Żaden nie jest nasz.'],
  [at.TOWER_BRIDGE]: ['Tower Bridge. Jak go podniosą razem ze mną, chcę dodatek za pracę na wysokości.'],
  [at.TOWER_HILL]: ['Tower Hill. Kruki patrzą, jakbym {me:był im winien|była im winna} pieniądze.'],
  [at.ST_PAULS]: ['Katedra Świętego Pawła. Szepczę: „Jest tu kto?”. Ktoś mnie ucisza.'],
  [at.BANK]: ['Bank Anglii. Wszystko pozamykane na klucz. Miła odmiana.'],
  [at.LIVERPOOL_STREET]: ['Liverpool Street. Do Liverpoolu kawał drogi. Reklamację {me:złożyłem|złożyłam} na piśmie.'],
  [at.WATERLOO]: ['Waterloo. Dał nam przykład Bonaparte, jak tego nie robić.'],
  [at.BOND_STREET]: ['Bond Street. Nie stać mnie, żeby tu stać.'],
  [at.HOLBORN]: ['Holborn. W środku jest nieme L. Pracuje pod przykrywką.'],
};

const speech: Wording['radio']['speech'] = { lang: 'pl-PL', prefer: /krzysztof|marek|adam|jacek/i, avoid: /female/i };

const loudspeaker: Wording['radio']['loudspeaker'] = {
  lang: /^pl-PL$/,
  prefer: /zosia|ewa|paulina|female/i,
  avoid: /compact/i,
};

export const radio: Wording['radio'] = { temperament, shared, themed, places, shows, words, speech, loudspeaker };
