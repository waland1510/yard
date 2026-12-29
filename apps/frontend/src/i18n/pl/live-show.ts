import * as at from '../../core/landmark-nodes';
import type { Exchange, Show, ShowScript } from '../../core/radio-lines';

/** Nothing {mate} does is in the past tense: it may be a nickname whose gender nobody knows. */
const script: ShowScript = {
  opening: [
    ['Witajcie, witajcie! Prezydent wyszedł na miasto, a ja mam na sobie dwa tysiące lampek!', 'Jedna się przepaliła.'],
    ['Dobry wieczór, Panem! Kto się cieszy?', 'To obowiązkowe, Caesarze. Cieszą się wszyscy.'],
    ['I ruszył! Wyszedł własnymi drzwiami!', 'Tymi z napisem „Wyjście”. Wyższa szkoła jazdy.'],
    ['Panem, pościg ruszy na mój znak!', 'Ruszył, gdy machałeś.'],
    ['Oczy na bramę pałacu!', 'Zwłaszcza oczy strażnika, który ją otworzył.'],
    ['Czujesz tę elektryzującą atmosferę?', 'Twoja marynarka jest podłączona do mojego fotela.'],
  ],
  taxi: [
    ['Rydwan! I płonie tylko troszeczkę!', 'Przepisy dopuszczają właśnie „troszeczkę”.'],
    ['Ależ te konie pędzą!', 'Płacą im kostkami cukru. Czyli lepiej niż mnie.'],
    ['Biały garnitur! Płomienie! Dramat!', 'Rachunek z pralni.'],
    ['Proszę państwa, wsiadł do rydwanu!', 'I nie włączył kierunkowskazu. Zanotowałem.'],
    ['Jeden koń dogania drugiego!', 'Ciągną ten sam rydwan.'],
  ],
  bus: [
    ['Poduszkowiec! Smukły, srebrny, bezszelestny!', 'I spóźniony o jedenaście minut.'],
    ['Wzbił się w przestworza!', 'Na dwa metry. Tak jest w ulotce.'],
    ['Czy na pokładzie podają napoje?', 'Podają jeden. Też się unosi.'],
    ['Prezydent w komunikacji publicznej!', 'Poprosił, żeby była trochę mniej publiczna.'],
    ['Jakie piękne ujęcie z powietrza!', 'To spód poduszkowca.'],
  ],
  underground: [
    ['Pociąg trybutów! Trzysta kilometrów na godzinę!', 'I znowu miejsce tyłem do kierunku jazdy.'],
    ['Mają tam wagon restauracyjny. Cały w mahoniu!', 'Ktoś już wbił nóż w stół.'],
    ['Prosto w tunel, i to z klasą!', 'I z bułką. Bufet zgłosił już stratę.'],
    ['Następna stacja: chwała!', 'Następna stacja jest w rozkładzie. To pociąg.'],
    ['Mamy kamerę w pociągu?', 'Tak. Już jest w następnym dystrykcie.'],
  ],
  streak: [
    ['Znowu {ride}! To już {n} razy z rzędu!', 'Jeszcze raz i dostanie kanapkę gratis.'],
    ['{N} razy pod rząd! Znalazł swój popisowy numer!', 'Znalazł jedyny biletomat, który działa.'],
    ['{Ride}, {ride}, {ride}! Uwielbiam motywy przewodnie!', 'A ja rozkłady jazdy. Różnimy się.'],
    ['Znowu! To strategia? A może miłość?', 'To {ride}. {N} razy. To karta stałego klienta.'],
  ],
  secret: [
    ['Srebrny spadochron! Ktoś go tam uwielbia!', 'Ktoś tam odpisuje go sobie od podatku.'],
    ['Podarunek od sponsora! Co jest w środku?', 'Regulamin zabrania mi zdradzać. Zupa.'],
    ['Zniknął! Czysta tajemnica! Gdzie nasza kamera?', 'Poszła za gęsią. Trafiła się wyjątkowo udana gęś.'],
    ['Czym pojechał? Tego nie dowiemy się nigdy!', 'Mieliśmy jedno zadanie, Caesarze. Kamery.'],
    ['Tłum wstrzymuje oddech!', 'Tłumowi pokazano tabliczkę „wstrzymać oddech”.'],
    ['Tajny bilet! Co pokażemy widzom?', 'Twoją twarz. Tak jest w umowie.'],
  ],
  double: [
    [
      'Ćwierćwiecze Poskromienia! Dwa ruchy w jednej turze!',
      'Tak stoi w regulaminie. Drobnym drukiem. Sam go dopisał.',
    ],
    ['Dwa ruchy! Cofnijcie! Pokażcie to jeszcze raz!', 'Nie da się cofnąć. To jest na żywo. Już to przerabialiśmy.'],
    ['Tik-tak! Obiegł cały zegar!', 'A ja nawet nie rozpakowałem kanapki.'],
    ['Dwa razy! Mam gęsią skórkę!', 'To od lampek. Grzeją się.'],
    ['Dwa ruchy! Można powtórkę?', 'Bylibyśmy cztery ruchy do tyłu.'],
  ],
  sighting: [
    ['Oto i on, {where}! I cóż to za broda!', 'Twarz ma czterdzieści metrów. Prędzej czy później byśmy go znaleźli.'],
    ['{Where}! Niebo pokazuje jego lepszy profil!', 'Zatwierdził oba profile. Na piśmie.'],
    ['Bum! {X}, {where}!', 'To było konfetti. Proszę już wstać z ziemi.'],
    ['Jest {where}! Promienieje! Czy on promienieje?', 'To biały garnitur, Caesarze. W świetle reflektorów tak ma.'],
    ['{X} {where}! Spojrzał prosto na mnie!', 'Spojrzał w kamerę. Kamerę przeniesiono już na inne stanowisko.'],
    ['Widziano go {where}! I ani jednego uśmiechu!', 'To był uśmiech.'],
    ['Na żywo {where}! Co za uśmiech!', 'To plakat. On jest tuż za nim.'],
    ['Tam! {Where}! Zatrzymać obraz!', 'Gdyby tak dało się zatrzymać i jego.'],
  ],
  arrive: [
    ['{Mate} robi wielkie wejście {where}!', 'Wyjściem. Bramka kręci się do tej pory.'],
    ['A oto {mate} {where}! Pomachaj nam, skarbie!', '{Mate} macha do posągu. Posąg zachowuje się grzeczniej.'],
    ['{Mate}, na żywo {where}!', 'Prosiliśmy o komentarz. Usłyszeliśmy, którędy do toalety.'],
    ['{Mate} już {where}! Co za stylizacja!', 'Stylizacja owszem. Szkoda tylko tego wieszaka.'],
    ['Och, {mate} {where}! Czy to pułapka?', 'Do pułapki nie byłoby kolejki.'],
  ],
  'last-ticket': [
    [
      '{Mate} ma już tylko jeden bilet na {ride.acc}! Co za napięcie!',
      'Tuż obok stoi biletomat. Nikt nie pisnął ani słowa.',
    ],
    ['{Mate} i ostatni bilet na {ride.acc}! Czy zostanie mądrze wykorzystany?', 'Mam to tutaj w scenariuszu. „Nie”.'],
  ],
  'out-of-tickets': [
    ['{Mate} nie ma już biletów na {ride.acc}!', 'Buty, Caesarze. Zaraz zobaczymy buty w akcji.'],
    [
      'Koniec biletów na {ride.acc}! {Mate} liczy na was, widzowie!',
      'Można ufundować bilet. Bardzo prosimy, tym razem nie zupę.',
    ],
  ],
  quiet: [
    ['{N.rounds} i ani śladu! Siedzę na samym brzeżku fotela!', 'To taboret. Cały jest brzeżkiem.'],
    ['Gdzie on jest? {N.rounds} czystego napięcia!', 'Od wtorku pokazujemy ten sam krzak róż. Ma już fanklub.'],
    ['Cicho, prawda? Za cicho!', 'Moglibyśmy się tym nacieszyć, Caesarze. Chociaż raz.'],
    ['Od {n.rounds.gen} ani widu, ani słychu!', 'Krzak róż dostał propozycję własnego programu.'],
  ],
  soon: [
    ['Lada chwila! Szykować armatę!', 'Kto grzebał w konfetti? Tu jest kanapka.'],
    ['Trzymajcie się! Zaraz rozbłyśnie niebo!', 'Kto ma perukę, niech ją teraz przytrzyma.'],
    ['W następnym ruchu zobaczymy tę twarz!', 'Charakteryzacja już wie. Płacze.'],
    ['Nie mrugaj, Panem!', 'Mrugać wolno. Komisja zatwierdziła jedno mrugnięcie.'],
  ],
  late: [
    ['Już tylko {rounds} do końca! Brak mi tchu!', 'To gorset. Przez cały wieczór to był gorset.'],
    ['{Left}! Zdążą go złapać?', 'Ja stawiałem na gęś.'],
    ['To już prawie koniec! Ja nie płaczę, to wy płaczecie!', 'Odkleiła ci się rzęsa. Lewa. Pływa w mojej zupie.'],
    [
      '{Rounds}, Claudiusie! Historia dzieje się na naszych oczach!',
      'Napisałem dwa zakończenia. Z każdym chętnie pójdę do domu.',
    ],
  ],
  idle: [
    ['Oddajmy głos naszym ekspertom!', 'To my jesteśmy naszymi ekspertami.'],
    ['Zdradź nam, Claudiusie, kogo masz dziś na sobie?', 'Koszulę.'],
    ['Prezydent przysłał nam uroczy liścik!', 'Napisał „przestańcie filmować”. Różami.'],
    ['Haymitch, jakaś rada dla naszych widzów?', 'Radzi przeżyć. I prosi, żebyśmy mówili ciszej.'],
    ['Effie mówi, że to będzie wielki, wielki, wielki dzień!', 'Mówi tak również o dniu wywozu śmieci.'],
    ['A teraz słowo od naszych sponsorów!', 'To słowo brzmi „zwrot”.'],
    ['Peeta znowu się zakamuflował! Widzicie go gdzieś?', 'Opierasz się o niego.'],
    ['Czy telewizja na żywo nie jest cudowna?', 'Miałem prowadzić pogodę. Kształciłem się na pogodę.'],
    ['Kot Jaskier bije rekordy popularności!', 'Odmówił wywiadu. Pazurami.'],
    ['Kosogłosy śpiewają razem z nami!', 'Nauczyły się mojego dzwonka.'],
    ['Mamy pytanie od widza!', 'Twoja mama chce odzyskać marynarkę.'],
  ],
};

const places: Show['places'] = {
  [at.REGENTS_PARK]: [
    ['{Mate} w lesie treningowym! Posłuchajcie tych ptaszków!', 'One cię przedrzeźniają. Trzeba przyznać, że celnie.'],
  ],
  [at.MARYLEBONE]: [
    [
      '{Mate} w lokalu „Pod Laurem”, gdzie do kolacji podają widowisko!',
      'Widowisko to my. Zupa ma lepszą oglądalność.',
    ],
  ],
  [at.BAKER_STREET]: [
    [
      '{Mate} na Baker Street! Obwieszczenie głosi, że ukrywają się tu rebelianci!',
      'To marna kryjówka. Wisi na niej obwieszczenie.',
    ],
  ],
  [at.CAMDEN_MARKET]: [
    ['{Mate} na Ćwieku! Co jest w tym gulaszu?', 'Tabliczka mówi: „O nazwiska nie pytać”. Gulaszu to też dotyczy.'],
  ],
  [at.KINGS_CROSS]: [
    ['{Mate} na czerwonym dywanie, tuż przy peronie!', 'Prosimy nie stać na dywanie. Tak, {mate.voc}, to do ciebie.'],
  ],
  [at.NOTTING_HILL]: [
    ['{Mate} w Alei Stylistów! Dawajcie tę wielką perukę!', 'Ta wielka stoi w rusztowaniach, Caesarze.'],
  ],
  [at.HYDE_PARK]: [
    ['{Mate} tuż przy złotym Rogu Obfitości!', 'To nie jest zjeżdżalnia, {mate.voc}. Od dziś wisi tam tabliczka.'],
  ],
  [at.OXFORD_CIRCUS]: [
    ['{Mate} w alei parad! Słyszycie ten tłum?', 'Oczekuje się wiwatów. Tak jest napisane na barierce.'],
  ],
  [at.CHINATOWN]: [['{Mate} na ulicy Spadochronów! Podarunki co godzinę!', 'Godzina płatna osobno. Spadochron też.']],
  [at.PICCADILLY_CIRCUS]: [
    ['{Mate} na wszystkich ekranach! Czterdzieści metrów wzrostu!', 'I szpinak między zębami. W 4K.'],
  ],
  [at.TRAFALGAR_SQUARE]: [
    ['{Mate} na Blaszanej Paradzie! Każda platforma jest nakręcana!', 'Po pięciu minutach stają. {Mate} też.'],
  ],
  [at.COVENT_GARDEN]: [['{Mate} na pokazie mody! Ta suknia płonie!', 'Ma płonąć. Odstaw to wiadro, {mate.voc}.']],
  [at.LEICESTER_SQUARE]: [
    ['{Mate} na mojej scenie! Mojej własnej scenie!', 'I w twoim własnym fotelu. Ja bym odpuścił.'],
  ],
  [at.NATURAL_HISTORY_MUSEUM]: [
    [
      '{Mate} w Galerii Zwycięzców! Ile tu złota!',
      'Każdy posąg jest o pół metra wyższy od swojego zwycięzcy. Mierzyłem.',
    ],
  ],
  [at.BUCKINGHAM_PALACE]: [
    [
      '{Mate} przed rezydencją prezydenta! Co za zapach róż!',
      'Nikogo nie ma w domu. Na tym polega cały dzisiejszy wieczór.',
    ],
  ],
  [at.SOMERSET_HOUSE]: [['{Mate} w Ośrodku Szkoleniowym! Cóż za forma!', 'Słomiany manekin prowadzi na punkty.']],
  [at.MILE_END]: [['{Mate} na nabrzeżu Czwartego Dystryktu! Czujecie to morze?', 'To drugie śniadanie Finnicka.']],
  [at.WESTMINSTER]: [
    [
      '{Mate} pod Pałacem Sprawiedliwości! Prezydent przemawia w samo południe!',
      'Może się odrobinę spóźnić. Akurat go gonią.',
    ],
  ],
  [at.TOWER_BRIDGE]: [
    [
      '{Mate} przy Bramie Rzecznej! Wszyscy na pokład, płyniemy do dystryktów!',
      'Trzecie molo. Uwaga na odstęp. Ma dwa metry.',
    ],
  ],
  [at.TOWER_HILL]: [
    [
      '{Mate} pod koszarami Strażników Pokoju! Jaki tu porządek!',
      'Obowiązuje cisza nocna. Wszyscy już w łóżkach, Caesarze.',
    ],
  ],
  [at.ST_PAULS]: [['{Mate} pod Wielką Kopułą! Ani jednego szwu, prawda?', 'Jeden jest. Wisi na nim tabliczka.']],
  [at.BANK]: [['{Mate} na Giełdzie Sponsorów! Jakie są szanse?', 'Marne. Wydrukowano je już na kubkach.']],
  [at.LIVERPOOL_STREET]: [
    ['{Mate} na Dworcu Trybutów! Pociągi ze wszystkich dystryktów!', 'Wszystkie opóźnione. Tylko to łączy dystrykty.'],
  ],
  [at.WATERLOO]: [['{Mate} pod wielkim zegarem! Tik-tak!', 'O dwunastej piorun. O czwartej mgła. Herbata nigdy.']],
  [at.BOND_STREET]: [
    [
      '{Mate} w salonie „Popiół i Jedwab”! Suknie podpalane na zamówienie!',
      'Proszę się odsunąć. To była przymierzalnia.',
    ],
  ],
  [at.BATTERSEA]: [
    ['{Mate} pod elektrownią Piątego Dystryktu! Ależ moc!', 'Jeden człowiek na rowerze, Caesarze. Pomachaj mu.'],
  ],
  [at.HOLBORN]: [['{Mate} w sterowni igrzysk! Ile tu guzików!', 'Kto ruszał pogodę? W moim gabinecie pada grad.']],
};

/** The guest is always a character, so `{mate:…|…}` may agree with them. */
const sofa: readonly Exchange[] = [
  ['{Mate.voc}! {mate:Złapałeś|Złapałaś} prezydenta! Jakie to uczucie?', 'Jak wtorek. Tylko dłuższy.'],
  ['I nagle stał przed tobą, {where}! Co powiedział?', 'Zapytał, czy {mate:byłem umówiony|byłam umówiona}.'],
  ['Czy chociaż przez chwilę {mate:się bałeś|się bałaś}?', 'Peruk.'],
  ['Jak on pięknie uciekał! Prawda, że pięknie?', 'On szedł. Żwawo. Biegaliśmy my.'],
  ['Kilka słów do prezydenta?', 'W drodze powrotnej proszę uważać na róże.'],
  ['{mate:Zrobiłbyś|Zrobiłabyś} to wszystko jeszcze raz?', 'Podobno zaczynamy za minutę.'],
  ['Jeden uśmiech dla widzów przed telewizorami?', 'Właśnie był.'],
  ['Na co wydasz wygraną?', 'Na chleb.'],
  ['Co było najtrudniejsze?', 'Przedostanie się przez twoją ekipę filmową.'],
  ['Co powiesz narodowi?', 'Mogę odzyskać płaszcz?'],
];

const standBy: Show['standBy'] = {
  title: 'Przepraszamy za usterki',
  notes: [
    'Zgubiliśmy prezydenta. Zgubiliśmy również kamerę numer cztery.',
    'Nic się nie stało. Prezydent jest dokładnie tam, gdzie chce być.',
    'W następnym programie: półtorej godziny róży.',
    'Zwroty wypłacamy w zupie.',
    'Prezydent czuje się dobrze. Dobrze się czuje. Proszę przestać pytać.',
    'Caesar płacze. Brokatem. To dłuższa historia.',
  ],
};

export const show: Show = {
  live: 'NA ŻYWO',
  host: 'Caesar Flickerman',
  foil: 'Claudius Templesmith',
  channel: 'Telewizja Kapitolu, na żywo',
  sofaTitle: 'Na kanapie u Caesara',
  sofa,
  standBy,
  script,
  places,
};
