import type {
  AuditLogEntry,
  Equipment,
  Worker,
  Workshop,
  WorkshopMatch,
} from '../types';

export const INITIAL_EQUIPMENT: Equipment[] = [
  {
    id: 'eq_jaw_crusher',
    modelCode: 'SMD-110',
    oked: 'B07',
    name: {
      uz: "Jag'li maydalagich (SMD-110)",
      ru: 'Щековая дробилка (СМД-110)',
    },
    shortDesc: {
      uz: 'Yirik metall rudalarini birlamchi maydalash uchun og‘ir jag‘li press-agregat.',
      ru: 'Тяжёлый агрегат первичного дробления крупнокусковых металлических руд.',
    },
    imageUrl: '/src/assets/images/eq_jaw_crusher_1796506714798.jpg',
    blueprintType: 'crusher',
    aliases: [
      'щек. дробилка',
      'щековая дробилка смд-110',
      'jaw crush.',
      'jaw crusher',
      'drobilka shchekovaya',
      "jag'li maydalagich",
      'смд-110',
      'smd-110',
    ],
    processes: [
      { uz: 'Birlamchi maydalash', ru: 'Первичное дробление' },
      { uz: 'Ruda qabul qilish', ru: 'Приёмка руды' },
    ],
    maxSeverity: 'critical',
    lotoRequired: true,
    lotoCode: 'LOTO-CR-01',
    permitType: {
      uz: 'Naryad-ruxsatnoma · A toifa',
      ru: 'Наряд-допуск · Категория А',
    },
    ppe: ['helmet', 'respirator', 'earmuffs', 'goggles', 'boots'],
    hazards: [
      {
        id: 'hz_cr_1',
        name: { uz: "Ezilish va qisilib qolish xavfi", ru: 'Опасность раздавливания и защемления' },
        severity: 'critical',
        description: {
          uz: "Maydalash kamerasida tiqilgan rudani ishlayotgan dvigatelda tozalash o'limga olib kelishi mumkin.",
          ru: 'Расчистка застрявшей руды в камере при работающем приводе несёт смертельный риск.',
        },
        controlMeasure: {
          uz: "To'liq energiyani uzish (LOTO-CR-01), maxovik to'xtaganini tekshirish va gidrobolg'a ishlatish.",
          ru: 'Полная изоляция энергии (LOTO-CR-01), проверка остановки маховика и применение гидромолота.',
        },
      },
      {
        id: 'hz_cr_2',
        name: { uz: 'Ruda parchalari uchib chiqishi', ru: 'Выброс осколков руды' },
        severity: 'high',
        description: {
          uz: "Qabul bunkeri ustida qattiq kvars rudasi sinishi natijasida yuqori tezlikdagi tosh sachrashi.",
          ru: 'Разлёт кусков твёрдой кварцевой руды над приёмным зевом при разрушении.',
        },
        controlMeasure: {
          uz: "Himoya panjarasi (zanjirli parda) yopiq bo'lishi va xavfli zonaga kirmaslik.",
          ru: 'Закрытая цепная завеса и запрет нахождения в опасной зоне зева.',
        },
      },
      {
        id: 'hz_cr_3',
        name: { uz: 'Kremniy changi va shovqin (>98 dBA)', ru: 'Кремниевая пыль и шум (>98 дБА)' },
        severity: 'high',
        description: {
          uz: "Silikoz kasalligi va eshitish qobiliyatining qaytarilmas pasayish xavfi.",
          ru: 'Риск развития силикоза и необратимой потери слуха.',
        },
        controlMeasure: {
          uz: 'Aspiratsiya tizimini yoqish, FFP3 respirator va shovqin yutuvchi quloqchin taqish.',
          ru: 'Работающая аспирация, респиратор FFP3 и противошумные наушники.',
        },
      },
    ],
    standards: ['ISO 12100', 'ISO 21873-1', 'GOST 12.2.003', 'NGMK TB-104'],
    sourceCitation: {
      uz: "NGMK GMZ-2 Texnika xavfsizligi yo'riqnomasi №104, 4.2-band · SMD-110 zavod pasporti",
      ru: 'Инструкция по ОТ и ТБ НГМК ГМЗ-2 №104, п. 4.2 · Заводской паспорт СМД-110',
    },
    powerRating: '160 kW · 240 t/h',
    emergencyCase: {
      id: 'case_crusher_jam',
      title: {
        uz: 'Maydalash kamerasida yirik ruda tiqilishi',
        ru: 'Заклинивание крупного куска руды в камере',
      },
      scenario: {
        uz: "Jag'li maydalagich (SMD-110) kamerasida 650 mm li yirik ruda tiqilib qoldi. Dvigatel ishlab turibdi, tok kuchi keskin oshdi va kamera ustida mayda toshlar sachramoqda. 30 soniya ichida birinchi harakatingiz nima?",
        ru: 'В камере щековой дробилки (СМД-110) застрял негабарит руды 650 мм. Двигатель работает, ток резко возрос, из зева летят осколки. Каково ваше первое действие в течение 30 секунд?',
      },
      timeLimitSec: 30,
      hazardCategory: { uz: 'Mexanik ezilish · LOTO', ru: 'Механическое защемление · LOTO' },
      referenceStandard: 'LOTO-CR-01 · ISO 12100 · NGMK TB-104',
      options: [
        {
          id: 'opt_cr_a',
          text: {
            uz: "Avariyaviy to'xtatish (STOP) tugmasini bosish, ta'minotchi konveyerni uzish, LOTO-CR-01 qulfini o'rnatib maxovik to'liq to'xtashini kutish.",
            ru: 'Нажать кнопку аварийного останова (STOP), остановить питатель, установить замок LOTO-CR-01 и дождаться полной остановки маховика.',
          },
          isCorrect: true,
          scoreDelta: 8,
          feedback: {
            uz: "To'g'ri! NGMK TB-104 va ISO 12100 talabiga ko'ra, tiqilgan rudani bartaraf etishdan oldin asosiy dvigatel va ta'minotchi to'liq to'xtatiladi, LOTO-CR-01 bloki osiladi va nol energiya tekshiriladi.",
            ru: 'Верно! Согласно ТБ НГМК №104 и ISO 12100, до расчистки негабарита необходимо остановить привод и питатель, выполнить блокировку LOTO-CR-01 и проверить отсутствие энергии.',
          },
        },
        {
          id: 'opt_cr_b',
          text: {
            uz: "Dvigatelni o'chirmasdan uzun po'lat lom yordamida bunker chetidan turib rudani itarib tushirish.",
            ru: 'Не выключая двигатель, с края бункера протолкнуть камень длинным стальным ломом.',
          },
          isCorrect: false,
          scoreDelta: -12,
          feedback: {
            uz: "XAVFLI XATO! Ishlayotgan jag'lar lomni katta kuch bilan qaytarib uradi (o'lim xavfi). LOTO qoidasi va NGMK TB-104 4.2-bandi qo'pol buzildi.",
            ru: 'ОПАСНАЯ ОШИБКА! Движущиеся щёки с огромной силой отбросят лом (смертельная травма). Грубое нарушение LOTO и п. 4.2 ТБ НГМК №104.',
          },
        },
        {
          id: 'opt_cr_c',
          text: {
            uz: "Ustidan yana ruda yuklab, yirik toshni og'irlik bilan pastga bosib o'tkazish.",
            ru: 'Подать сверху дополнительную порцию руды, чтобы продавить негабарит весом.',
          },
          isCorrect: false,
          scoreDelta: -8,
          feedback: {
            uz: "Noto'g'ri! Qo'shimcha yuklama dvigatelning yonishiga, bunker toshib ketishiga va parcha sachrashiga olib keladi. Avval STOP va LOTO bajarilishi shart.",
            ru: 'Неверно! Дополнительная нагрузка вызовет перегрев привода, переполнение зева и выброс осколков. Сначала обязательны STOP и LOTO.',
          },
        },
      ],
      expectedKeywords: ['stop', 'toxtat', "to'xtat", 'loto', 'qulf', 'uzish', 'останов', 'замок', 'отключ', 'блокир', 'маховик', 'usta', 'мастер', 'gidro', 'гидро'],
      modelAnswer: {
        uz: "1) Avariyaviy STOP ni bosing va ruda uzatishni to'xtating. 2) Rubilnikni uzib LOTO-CR-01 shaxsiy qulfini osing. 3) Maxovik to'liq to'xtaganini tekshiring va smena ustasiga xabar bering. 4) Rudani faqat maxsus gidrobolg'a/ilgak bilan oling.",
        ru: '1) Нажмите аварийный STOP и остановите питатель. 2) Отключите рубильник и повесьте личный замок LOTO-CR-01. 3) Убедитесь в полной остановке маховика и вызовите мастера. 4) Удалите негабарит только штатным гидромолотом или манипулятором.',
      },
    },
  },
  {
    id: 'eq_belt_conveyor',
    modelCode: 'KL-1200',
    oked: 'B07',
    name: {
      uz: 'Tasmali konveyer (1200 mm)',
      ru: 'Ленточный конвейер (1200 мм)',
    },
    shortDesc: {
      uz: 'Maydalangan rudani sexlar o‘rtasida uzluksiz tashuvchi magistral tasmali liniya.',
      ru: 'Магистральная ленточная линия непрерывной транспортировки дроблёной руды между цехами.',
    },
    imageUrl: '/src/assets/images/eq_belt_conveyor_1796506714897.jpg',
    blueprintType: 'conveyor',
    aliases: [
      'лент. конвейер',
      'ленточный конвейер',
      'belt conveyor',
      'konveyer 1200',
      'tasmali konveyer',
      'транспортер ленточный',
      'кл-1200',
    ],
    processes: [
      { uz: 'Ruda tashish', ru: 'Транспортировка руды' },
      { uz: 'Birlamchi maydalash', ru: 'Первичное дробление' },
    ],
    maxSeverity: 'high',
    lotoRequired: true,
    lotoCode: 'LOTO-CV-04',
    permitType: {
      uz: 'Naryad-ruxsatnoma · B toifa',
      ru: 'Наряд-допуск · Категория Б',
    },
    ppe: ['helmet', 'respirator', 'earmuffs', 'goggles', 'boots'],
    hazards: [
      {
        id: 'hz_cv_1',
        name: { uz: 'Baraban va roliklarga tortib ketish', ru: 'Затягивание в барабаны и роликоопоры' },
        severity: 'critical',
        description: {
          uz: "Harakatlanayotgan tasma ostidagi to'kilgan rudani tozalashda kiyim yoki qo'l qisilib qolishi.",
          ru: 'Захват одежды или конечностей при уборке просыпи под движущейся лентой.',
        },
        controlMeasure: {
          uz: "Trosli avariyaviy o'chirgich, himoya to'siqlari va tozalashdan oldin LOTO-CV-04.",
          ru: 'Тросовый аварийный выключатель, защитные кожухи и LOTO-CV-04 перед уборкой.',
        },
      },
      {
        id: 'hz_cv_2',
        name: { uz: 'Tasma sirpanishi va yong‘in xavfi', ru: 'Пробуксовка ленты и риск возгорания' },
        severity: 'high',
        description: {
          uz: "Qotib qolgan rolik bilan ishqalanish natijasida rezina tasma qizib yonishi mumkin.",
          ru: 'Нагрев и воспламенение резинотросовой ленты от трения о заклинивший ролик.',
        },
        controlMeasure: {
          uz: 'Tezlik datchigi, harorat nazorati va yong‘in o‘chirish tizimi.',
          ru: 'Датчик скорости, контроль нагрева и система пожаротушения.',
        },
      },
    ],
    standards: ['ISO 5048', 'ISO 12100', 'GOST 12.2.022', 'NGMK TB-112'],
    sourceCitation: {
      uz: "NGMK TB-112 (Konveyer transporti xavfsizligi) · GOST 12.2.022-80",
      ru: 'ТБ НГМК №112 (Безопасность конвейерного транспорта) · ГОСТ 12.2.022-80',
    },
    powerRating: '110 kW · 2.5 m/s',
    emergencyCase: {
      id: 'case_conveyor_roller',
      title: {
        uz: 'Qotib qolgan rolik va tutun chiqishi',
        ru: 'Заклинивание ролика и задымление ленты',
      },
      scenario: {
        uz: "№4 tasmali konveyerda pastki rolik ruda bilan to'lib qotib qoldi. Rezina tasma ishqalanib o'tkir kuygan hid va tutun chiqarmoqda. 30 soniya ichida qanday harakat qilasiz?",
        ru: 'На ленточном конвейере №4 нижний ролик заклинил из-за просыпи руды. От трения ленты пошёл резкий запах гари и дым. Ваши действия в течение 30 секунд?',
      },
      timeLimitSec: 30,
      hazardCategory: { uz: 'Tortib ketish · Yong‘in', ru: 'Затягивание · Пожар' },
      referenceStandard: 'LOTO-CV-04 · GOST 12.2.022 · NGMK TB-112',
      options: [
        {
          id: 'opt_cv_a',
          text: {
            uz: "Avariyaviy trosni tortib konveyerni to'xtatish, dispetcherga xabar berish, o't o'chirgichni tayyorlash va LOTO-CV-04 qo'yish.",
            ru: 'Дёрнуть аварийный трос останова, сообщить диспетчеру, подготовить огнетушитель и установить LOTO-CV-04.',
          },
          isCorrect: true,
          scoreDelta: 8,
          feedback: {
            uz: "To'g'ri! Trosli o'chirgich liniyani darhol to'xtatadi, LOTO qayta tasodifiy yoqilishni oldini oladi va yong'in nazoratga olinadi.",
            ru: 'Верно! Тросовый выключатель мгновенно остановит линию, LOTO исключит случайный пуск, а очаг нагрева будет локализован.',
          },
        },
        {
          id: 'opt_cv_b',
          text: {
            uz: "Konveyer yurib turgan paytda belkurak bilan rolik tagidagi rudani tezda kurab olish.",
            ru: 'На ходу лопатой быстро выгрести просыпь из-под заклинившего ролика.',
          },
          isCorrect: false,
          scoreDelta: -12,
          feedback: {
            uz: "XAVFLI! Harakatlanayotgan konveyer ostida tozalash qat'iyan taqiqlanadi — belkurak va qo'lni rolik tortib ketadi.",
            ru: 'ОПАСНО! Уборка под движущейся лентой строго запрещена — риск мгновенного затягивания.',
          },
        },
        {
          id: 'opt_cv_c',
          text: {
            uz: "Smena oxirigacha kutib, tasma o'zi rudani surib chiqarishini kuzatish.",
            ru: 'Подождать до конца смены в расчёте, что лента сама сбросит породу.',
          },
          isCorrect: false,
          scoreDelta: -7,
          feedback: {
            uz: "Noto'g'ri! Tutun chiqayotgan tasma bir necha daqiqada alangalanib butun galereyada yong'in keltirib chiqarishi mumkin.",
            ru: 'Неверно! Тлеющая лента за считанные минуты может вызвать пожар по всей галерее.',
          },
        },
      ],
      expectedKeywords: ['tros', 'stop', "to'xtat", 'loto', 'dispetcher', "o'chir", 'трос', 'останов', 'пожар', 'диспетчер', 'огнетуш', 'замок'],
      modelAnswer: {
        uz: "1) Avariyaviy trosni tortib konveyerni to'xtating. 2) Dispetcher va smena ustasiga tutun haqida xabar bering. 3) Qizigan joyni o't o'chirgich/suv bilan sovuting. 4) LOTO-CV-04 o'rnatilgach rolikni tozalang.",
        ru: '1) Дёрните аварийный трос для останова. 2) Сообщите диспетчеру о задымлении. 3) Охладите узел огнетушителем/водой. 4) Очистку выполняйте только после блокировки LOTO-CV-04.',
      },
    },
  },
  {
    id: 'eq_ball_mill',
    modelCode: 'MShR-3600',
    oked: 'B07',
    name: {
      uz: 'Sharli tegirmon (MShR-3600)',
      ru: 'Шаровая мельница (МШР-3600)',
    },
    shortDesc: {
      uz: "Po'lat sharlar yordamida rudani flotatsiya uchun nozik yanchuvchi aylanuvchi baraban.",
      ru: 'Вращающийся барабан со стальными шарами для тонкого измельчения руды перед флотацией.',
    },
    imageUrl: '/src/assets/images/eq_ball_mill_1796506716120.jpg',
    blueprintType: 'mill',
    aliases: [
      'шаровая мельница',
      'мельница мшр',
      "mel'nitsa sharovaya",
      'ball mill',
      'sharli tegirmon',
      'мшр-3600',
      'mshr',
    ],
    processes: [
      { uz: 'Yanchish (Grinding)', ru: 'Измельчение' },
      { uz: 'Flotatsiyaga tayyorlash', ru: 'Подготовка к флотации' },
    ],
    maxSeverity: 'critical',
    lotoRequired: true,
    lotoCode: 'LOTO-BM-02',
    permitType: {
      uz: 'Naryad-ruxsatnoma · A toifa',
      ru: 'Наряд-допуск · Категория А',
    },
    ppe: ['helmet', 'earmuffs', 'respirator', 'goggles', 'boots', 'harness'],
    hazards: [
      {
        id: 'hz_bm_1',
        name: { uz: 'Aylanuvchi tishli toj (venets) xavfi', ru: 'Открытые зоны зубчатого венца' },
        severity: 'critical',
        description: {
          uz: "Katta inersiyali 40 tonnalik barabanning tasodifiy aylanishi yoki muvozanatdan burilishi.",
          ru: 'Самопроизвольный проворот тяжёлого барабана под действием смещённой шаровой загрузки.',
        },
        controlMeasure: {
          uz: 'Mexanik tormoz/stoper + LOTO-BM-02 elektr blokirovkasi (6 kV).',
          ru: 'Механический стопор барабана + электрическая блокировка LOTO-BM-02 (6 кВ).',
        },
      },
      {
        id: 'hz_bm_2',
        name: { uz: 'Ekstremal akustik shovqin (104 dBA)', ru: 'Экстремальный шум (104 дБА)' },
        severity: 'high',
        description: {
          uz: "Po'lat sharlarning futerovkaga urilishi natijasida doimiy yuqori shovqin.",
          ru: 'Постоянный ударный шум от падения стальных шаров на футеровку.',
        },
        controlMeasure: {
          uz: "Ikki pog'onali eshitish himoyasi (berushi + quloqchin) majburiy.",
          ru: 'Обязательна двойная защита слуха (беруши + наушники).',
        },
      },
    ],
    standards: ['ISO 12100', 'GOST 12.1.003', 'NGMK TB-118'],
    sourceCitation: {
      uz: "NGMK GMZ-2 Yanchish bo'limi TB yo'riqnomasi №118 · MShR-3600 pasporti",
      ru: 'Инструкция ТБ отделения измельчения НГМК ГМЗ-2 №118 · Паспорт МШР-3600',
    },
    powerRating: '1250 kW · 6 kV',
    emergencyCase: {
      id: 'case_mill_liner',
      title: {
        uz: 'Futerovka bolti bo‘shashi va pulpa oqishi',
        ru: 'Ослабление футеровочного болта и течь пульпы',
      },
      scenario: {
        uz: "MShR-3600 sharli tegirmon barabanidan aylanish paytida kuchli zarba ovozi eshitilib, bitta futerovka bolt joyidan pulpa otilib chiqmoqda. Birinchi harakatingiz?",
        ru: 'При вращении мельницы МШР-3600 слышен резкий металлический стук, из-под ослабленного футеровочного болта выбрасывается пульпа. Ваше первое действие?',
      },
      timeLimitSec: 30,
      hazardCategory: { uz: 'Yuqori inersiya · 6 kV', ru: 'Высокая инерция · 6 кВ' },
      referenceStandard: 'LOTO-BM-02 · ISO 12100 · NGMK TB-118',
      options: [
        {
          id: 'opt_bm_a',
          text: {
            uz: "Aylanish zonasidan darhol uzoqlashish, tegirmonni avariyaviy to'xtatish, 6 kV LOTO-BM-02 va mexanik stoper o'rnatishni so'rash.",
            ru: 'Немедленно отойти из зоны вращения, выполнить аварийный останов, запросить отключение 6 кВ (LOTO-BM-02) и установку стопора.',
          },
          isCorrect: true,
          scoreDelta: 8,
          feedback: {
            uz: "To'g'ri! Bo'shagan bolt katta tezlikda uzilib uchishi mumkin. 6 kV elektr uzish va barabanni mexanik qotirish shart.",
            ru: 'Верно! Сорванный болт опасен как снаряд. Перед осмотром обязательны отключение 6 кВ и механическая фиксация барабана.',
          },
        },
        {
          id: 'opt_bm_b',
          text: {
            uz: "Barabanga yaqinlashib, qaysi bolt bo'shaganini qo'l fonari bilan yaqindan tekshirish.",
            ru: 'Подойти вплотную к вращающемуся барабану с фонарём, чтобы рассмотреть номер болта.',
          },
          isCorrect: false,
          scoreDelta: -10,
          feedback: {
            uz: "Xavfli! Aylanayotgan barabandan otilgan pulpa va po'lat bolt og'ir jarohat yetkazadi.",
            ru: 'Опасно! Выброс пульпы и срыв болта на вращающемся барабане приведут к тяжёлой травме.',
          },
        },
        {
          id: 'opt_bm_c',
          text: {
            uz: "Reja bo'yicha keyingi smenada tortib qo'yish uchun jurnalga yozib qo'yish.",
            ru: 'Записать дефект в журнал для подтяжки на следующей плановой смене.',
          },
          isCorrect: false,
          scoreDelta: -7,
          feedback: {
            uz: "Noto'g'ri! Futerovka plitasi tushib ketsa baraban korpusi shikastlanadi va avariya yuz beradi.",
            ru: 'Неверно! Выпадение плиты футеровки приведёт к разрушению корпуса мельницы и аварии.',
          },
        },
      ],
      expectedKeywords: ['stop', "to'xtat", 'loto', '6 kv', '6кв', 'stoper', 'uzoq', 'останов', 'стопор', 'отойти', 'отключ', 'блокир'],
      modelAnswer: {
        uz: "1) Baraban yonidan xavfsiz masofaga chiqing. 2) Avariyaviy to'xtatishni bajaring. 3) Navbatchi elektrik orqali 6 kV LOTO-BM-02 va barabanga mexanik stoper qo'ydiring. 4) Faqat shundan so'ng boltni almashtiring.",
        ru: '1) Выйдите из опасной зоны барабана. 2) Выполните аварийный останов. 3) Через дежурного электрика оформите LOTO-BM-02 (6 кВ) и механический стопор. 4) Только затем выполняйте ремонт.',
      },
    },
  },
  {
    id: 'eq_flotation_cell',
    modelCode: 'FMR-63',
    oked: 'B07',
    name: {
      uz: 'Flotatsiya mashinasi (FMR-63)',
      ru: 'Флотомашина (ФМР-63)',
    },
    shortDesc: {
      uz: 'Kimyoviy reagentlar va havo pufakchalari yordamida qimmatli minerallarni ajratuvchi kamera.',
      ru: 'Флотационная камера для выделения ценных минералов с применением реагентов и аэрации.',
    },
    imageUrl: '/src/assets/images/eq_flotation_cell_1796506716779.jpg',
    blueprintType: 'flotation',
    aliases: [
      'флотомашина фмр-63',
      'флотомашина',
      'flotomashina fmr',
      'flotation cell',
      'flotatsiya mashinasi',
      'фмр-63',
      'fmr-63',
    ],
    processes: [
      { uz: 'Flotatsiya', ru: 'Флотация' },
      { uz: 'Reagentlar bilan boyitish', ru: 'Реагентное обогащение' },
    ],
    maxSeverity: 'critical',
    lotoRequired: true,
    lotoCode: 'LOTO-FL-07',
    permitType: {
      uz: 'Gaz-xavfli ishlar naryadi',
      ru: 'Наряд на газоопасные работы',
    },
    ppe: ['helmet', 'respirator', 'goggles', 'chemical_suit', 'dielectric_gloves', 'boots'],
    hazards: [
      {
        id: 'hz_fl_1',
        name: { uz: 'Zaharli reagent bug‘lari (HCN / ksantogenat)', ru: 'Токсичные пары реагентов (HCN / ксантогенат)' },
        severity: 'critical',
        description: {
          uz: "pH darajasi 9.5 dan pastga tushganda sianidli muhitda zaharli gaz ajralib chiqish xavfi.",
          ru: 'При снижении pH ниже 9.5 в цианистой среде возможен выброс смертельного газа HCN.',
        },
        controlMeasure: {
          uz: "Doimiy pH va gaz-analizator nazorati, ohak (CaO) dozalash, shaxsiy gaz detektori.",
          ru: 'Непрерывный контроль pH и газоанализаторы, дозировка извести, личный детектор.',
        },
      },
      {
        id: 'hz_fl_2',
        name: { uz: 'Impeller vali va sirpanchiq maydoncha', ru: 'Вал импеллера и скользкие площадки' },
        severity: 'high',
        description: {
          uz: "Reagent ko'pigi toshishi natijasida balandlikdan yiqilish va kimyoviy kuyish.",
          ru: 'Падение на мокром настиле при переливе пены и химический ожог кожи/глаз.',
        },
        controlMeasure: {
          uz: "To'siq panjaralari, avariyaviy ko'z yuvish dushi va kimyoviy himoya kostyumi.",
          ru: 'Ограждения, аварийный душ для промывки глаз и химзащитный костюм.',
        },
      },
    ],
    standards: ['ISO 45001', 'ICMC Cyanide Code', 'NGMK TB-205'],
    sourceCitation: {
      uz: "NGMK GMZ-2 Flotatsiya va reagent xo'jaligi TB №205 · ICMC xalqaro standarti",
      ru: 'ТБ НГМК ГМЗ-2 №205 (Флотация и реагентное хозяйство) · Кодекс ICMC',
    },
    powerRating: '75 kW · 63 m³',
    emergencyCase: {
      id: 'case_flotation_gas',
      title: {
        uz: 'pH pasayishi va gaz-analizator signali',
        ru: 'Падение pH и срабатывание газоанализатора',
      },
      scenario: {
        uz: "2-sex FMR-63 flotatsiya kamerasi yonida shaxsiy gaz detektoringiz HCN bo'yicha ogohlantiruvchi signal berdi (4.7 ppm), pH ko'rsatkichi 8.6 ga tushib ketdi. 30 soniya ichida nima qilasiz?",
        ru: 'У флотомашины ФМР-63 во 2-м цехе ваш личный газоанализатор подал сигнал тревоги по HCN (4.7 ppm), pH упал до 8.6. Ваши действия в течение 30 секунд?',
      },
      timeLimitSec: 30,
      hazardCategory: { uz: 'Kimyoviy / Gaz xavfi', ru: 'Химическая / Газовая опасность' },
      referenceStandard: 'ICMC Code · ISO 45001 · NGMK TB-205',
      options: [
        {
          id: 'opt_fl_a',
          text: {
            uz: "Avariyaviy ventilyatsiyani yoqib shamolga qarshi xavfsiz zonaga evakuatsiya bo'lish, dispetcher va GQP (gaz-qutqaruv) ga xabar berish.",
            ru: 'Включить аварийную вентиляцию, эвакуироваться в безопасную зону, оповестить диспетчера и ГСС (газоспасателей).',
          },
          isCorrect: true,
          scoreDelta: 9,
          feedback: {
            uz: "To'g'ri! HCN juda tez ta'sir qiluvchi zaharli gaz. Darhol evakuatsiya, shamollatish va pH ni masofadan tiklash (ohak/ishqor) talab etiladi.",
            ru: 'Верно! HCN — быстродействующий яд. Требуется немедленная эвакуация, вентиляция и дистанционное оповещение диспетчера/ГСС.',
          },
        },
        {
          id: 'opt_fl_b',
          text: {
            uz: "Oddiy chang respiratorini taqib, kamera ustiga engashib namuna olish.",
            ru: 'Надеть обычный пылевой респиратор и наклониться над камерой для отбора пробы.',
          },
          isCorrect: false,
          scoreDelta: -14,
          feedback: {
            uz: "O'LIM XAVFI! Oddiy chang respiratori (FFP3) HCN gazidan himoya qilmaydi! Darhol zonani tark etish shart.",
            ru: 'СМЕРТЕЛЬНАЯ ОПАСНОСТЬ! Пылевой респиратор не защищает от HCN! Необходимо немедленно покинуть зону.',
          },
        },
        {
          id: 'opt_fl_c',
          text: {
            uz: "Datchik noto'g'ri ishlayapti deb hisoblab, signalni o'chirib qo'yish.",
            ru: 'Списать сигнал на ложное срабатывание и отключить детектор.',
          },
          isCorrect: false,
          scoreDelta: -12,
          feedback: {
            uz: "Qat'iyan man etiladi! pH 8.6 ga tushishi bilan birga gaz signali real xavf belgisidir.",
            ru: 'Категорически запрещено! Падение pH до 8.6 вместе с сигналом датчика подтверждает реальную угрозу.',
          },
        },
      ],
      expectedKeywords: ['evakuat', 'chiq', 'ventilyat', 'dispetcher', 'shamol', 'ohak', 'эваку', 'вентиляц', 'диспетчер', 'гсс', 'выйти', 'противогаз'],
      modelAnswer: {
        uz: "1) Nafasni ushlab shamol yo'nalishiga ko'ndalang/qarshi xavfsiz zonaga chiqing. 2) Avariyaviy ventilyatsiya va signalizatsiyani ishga tushiring. 3) Dispetcher va GQP xizmatiga xabar bering. 4) Masofadan ishqor/ohak uzatishni oshiring.",
        ru: '1) Задержите дыхание и немедленно эвакуируйтесь в безопасную зону. 2) Включите аварийную вентиляцию и тревогу. 3) Сообщите диспетчеру и в ГСС. 4) Корректировку pH (известь) выполняйте дистанционно.',
      },
    },
  },
  {
    id: 'eq_slurry_pump',
    modelCode: 'GRAT-350/40',
    oked: 'B07',
    name: {
      uz: 'Shlam nasosi (GRAT-350/40)',
      ru: 'Шламовый насос (ГРАТ-350/40)',
    },
    shortDesc: {
      uz: 'Abraziv ruda pulpasi va shlamlarni yuqori bosimda haydovchi markazdan qochma nasos.',
      ru: 'Центробежный насос высокого давления для перекачки абразивной пульпы и шламов.',
    },
    imageUrl: '/src/assets/images/eq_slurry_pump_1796506717737.jpg',
    blueprintType: 'pump',
    aliases: [
      'шламовый насос грат',
      'шламовый насос',
      'насос грат',
      'slurry pump',
      'shlam nasosi',
      'грат-350',
      'grat',
    ],
    processes: [
      { uz: 'Pulpa haydash', ru: 'Перекачка пульпы' },
      { uz: 'Shlam uzatish', ru: 'Транспортировка шлама' },
    ],
    maxSeverity: 'high',
    lotoRequired: true,
    lotoCode: 'LOTO-SP-11',
    permitType: {
      uz: 'Bosim ostidagi tizim naryadi',
      ru: 'Наряд на работы под давлением',
    },
    ppe: ['helmet', 'goggles', 'dielectric_gloves', 'earmuffs', 'boots'],
    hazards: [
      {
        id: 'hz_sp_1',
        name: { uz: 'Yuqori bosimli pulpa otilishi (0.6 MPa)', ru: 'Выброс пульпы под давлением (0.6 МПа)' },
        severity: 'high',
        description: {
          uz: "Flanets qistirmasi yorilganda ishqoriy abraziv oqim ko'z va terini shikastlaydi.",
          ru: 'При прорыве прокладки фланца абразивная щелочная струя травмирует глаза и кожу.',
        },
        controlMeasure: {
          uz: 'Bosimni tushirish (drenaj), manometrni 0 MPa ga tekshirish, LOTO-SP-11.',
          ru: 'Сброс давления через дренаж, проверка 0 МПа по манометру, LOTO-SP-11.',
        },
      },
      {
        id: 'hz_sp_2',
        name: { uz: 'Elektr toki urishi (nam muhit)', ru: 'Поражение электротоком (влажная среда)' },
        severity: 'high',
        description: {
          uz: "Nasos stansiyasidagi nam pol va kabel shikastlanishi tufayli tok o'tishi.",
          ru: 'Токопроводящая влажная среда на полу насосной станции.',
        },
        controlMeasure: {
          uz: "Yerga ulash (zazemleniye), dielektrik qo'lqop va gilamcha.",
          ru: 'Заземление корпуса, диэлектрические перчатки и коврик.',
        },
      },
    ],
    standards: ['ISO 5199', 'ISO 12100', 'NGMK TB-134'],
    sourceCitation: {
      uz: "NGMK Nasos stansiyalari TB yo'riqnomasi №134 · GRAT-350 pasporti",
      ru: 'Инструкция ТБ насосных станций НГМК №134 · Паспорт ГРАТ-350',
    },
    powerRating: '90 kW · 350 m³/h',
    emergencyCase: {
      id: 'case_pump_flange',
      title: {
        uz: 'Chiqish flanetsidan bosimli pulpa sizishi',
        ru: 'Прорыв пульпы на напорном фланце',
      },
      scenario: {
        uz: "3-sex GRAT-350 shlam nasosining bosimli flanetsidan 0.55 MPa bosimda ishqoriy pulpa sachray boshladi, elektr shiti poliga suv yig'ilmoqda. Birinchi harakatingiz?",
        ru: 'На напорном фланце шламового насоса ГРАТ-350 (3-й цех) началась течь щелочной пульпы под давлением 0.55 МПа, жидкость затапливает пол у электрощита. Ваше первое действие?',
      },
      timeLimitSec: 30,
      hazardCategory: { uz: 'Bosim · Elektr xavfi', ru: 'Давление · Электроопасность' },
      referenceStandard: 'LOTO-SP-11 · ISO 5199 · NGMK TB-134',
      options: [
        {
          id: 'opt_sp_a',
          text: {
            uz: "Zaxira nasosga o'tkazish (yoki masofadan o'chirish), kirish-chiqish zadvijkalarini yopish, bosimni 0 MPa ga tushirib LOTO-SP-11 o'rnatish.",
            ru: 'Перейти на резервный насос (или дистанционно остановить), закрыть задвижки, сбросить давление до 0 МПа и установить LOTO-SP-11.',
          },
          isCorrect: true,
          scoreDelta: 8,
          feedback: {
            uz: "To'g'ri! Bosimli quvurda boltni tortish taqiqlanadi. Avval masofadan o'chirish, drenaj orqali 0 MPa ga tushirish va LOTO-SP-11 bajariladi.",
            ru: 'Верно! Подтягивать болты под давлением запрещено. Сначала дистанционный останов, сброс до 0 МПа и LOTO-SP-11.',
          },
        },
        {
          id: 'opt_sp_b',
          text: {
            uz: "Nasos ishlab turganida gayka kaliti bilan flanets boltlarini qattiqroq tortib qo'yish.",
            ru: 'На работающем насосе подтянуть гаечным ключом болты фланца.',
          },
          isCorrect: false,
          scoreDelta: -11,
          feedback: {
            uz: "XAVFLI! Bosim ostida bolt uzilib, ishqoriy pulpa to'g'ridan-to'g'ri yuz va ko'zga otiladi.",
            ru: 'ОПАСНО! Под давлением болт может сорвать, и струя щёлочи попадёт в лицо и глаза.',
          },
        },
        {
          id: 'opt_sp_c',
          text: {
            uz: "Ho'l poldan o'tib yalang qo'l bilan shitdagi rubilnikni o'chirish.",
            ru: 'Пройти по луже пульпы и голыми руками выключить рубильник на щите.',
          },
          isCorrect: false,
          scoreDelta: -10,
          feedback: {
            uz: "XAVFLI! Nam polda dielektrik himoyasiz elektr shitiga tegish tok urishiga olib keladi.",
            ru: 'ОПАСНО! Прикосновение к щиту на мокром полу без диэлектрических СИЗ грозит поражением током.',
          },
        },
      ],
      expectedKeywords: ['zaxira', 'masofa', "o'chir", 'zadvijka', 'bosim', 'drenaj', 'loto', 'dielektrik', 'резерв', 'дистанц', 'задвижк', 'давлен', 'дренаж'],
      modelAnswer: {
        uz: "1) Pultdan masofadan nasosni o'chiring va zaxira nasosni ishga tushiring. 2) Zadvijkalarni yopib drenaj orqali bosimni 0 MPa ga tushiring. 3) LOTO-SP-11 o'rnating va elektr xavfsizligini ta'minlang.",
        ru: '1) Дистанционно остановите насос с пульта и включите резерв. 2) Закройте задвижки и сбросьте давление дренажом до 0 МПа. 3) Установите LOTO-SP-11 и обесточьте затопленную зону.',
      },
    },
  },
  {
    id: 'eq_overhead_crane',
    modelCode: 'MK-50t',
    oked: 'B07',
    name: {
      uz: "Ko'prikli kran (50 t)",
      ru: 'Мостовой кран (50 т)',
    },
    shortDesc: {
      uz: "Og'ir tegirmon uzellari va dvigatellarni ko'tarish-montaj qilish uchun 50 tonnali kran.",
      ru: 'Двухбалочный мостовой кран 50 т для монтажа и ремонта тяжёлых узлов мельниц и приводов.',
    },
    imageUrl: '/src/assets/images/eq_overhead_crane_1796506718023.jpg',
    blueprintType: 'crane',
    aliases: [
      'мостовой кран 50т',
      'мостовой кран',
      'кран-балка',
      'overhead crane',
      "ko'prikli kran",
      'мк-50',
      'crane 50t',
    ],
    processes: [
      { uz: "Yuk ko'tarish va ta'mirlash", ru: 'Грузоподъёмные и ремонтные работы' },
      { uz: 'Birlamchi maydalash', ru: 'Первичное дробление' },
    ],
    maxSeverity: 'critical',
    lotoRequired: true,
    lotoCode: 'LOTO-OC-05',
    permitType: {
      uz: "Og'ir yuk ko'tarish rejasi (PPRk)",
      ru: 'План производства работ кранами (ППРк)',
    },
    ppe: ['helmet', 'harness', 'goggles', 'boots', 'earmuffs'],
    hazards: [
      {
        id: 'hz_oc_1',
        name: { uz: "Osilgan yuk tushib ketishi", ru: 'Падение подвешенного груза' },
        severity: 'critical',
        description: {
          uz: "Strop uzilishi yoki noto'g'ri ilgaklash natijasida 50 tonnagacha yukning qulashi.",
          ru: 'Обрыв строп или расстроповка тяжёлого узла массой до 50 тонн.',
        },
        controlMeasure: {
          uz: "Xavfli zonani to'sish, sertifikatlangan stroplar va yuk ostida yurishni taqiqlash.",
          ru: 'Ограждение опасной зоны, проверка бирок строп, запрет нахождения под грузом.',
        },
      },
      {
        id: 'hz_oc_2',
        name: { uz: 'Trolley liniyasi (380 V) va balandlik', ru: 'Троллейные линии (380 В) и работа на высоте' },
        severity: 'high',
        description: {
          uz: "Kran yo'lagiga chiqishda elektr toki urishi va 14 m balandlikdan yiqilish.",
          ru: 'Риск электротравмы и падения с высоты 14 м при обслуживании подкрановых путей.',
        },
        controlMeasure: {
          uz: 'LOTO-OC-05 trolley rubilnikiga va ikki karabinli ehtiyot kamari.',
          ru: 'Блокировка LOTO-OC-05 на рубильнике троллеев и двухстропная привязь.',
        },
      },
    ],
    standards: ['ISO 4301', 'ISO 12480-1', 'NGMK TB-301'],
    sourceCitation: {
      uz: "NGMK Yuk ko'tarish mexanizmlari TB №301 · Sanoatkontexnazorat qoidalari",
      ru: 'ТБ НГМК №301 (Грузоподъёмные механизмы) · Правила Госкомпромбезопасности',
    },
    powerRating: '50 t · Span 22.5 m',
    emergencyCase: {
      id: 'case_crane_sling',
      title: {
        uz: "Ko'tarish paytida po'lat strop tolasi uzilishi",
        ru: 'Разрыв пряди стального стропа при подъёме',
      },
      scenario: {
        uz: "18 tonnali elektr dvigatelni 1.2 m balandlikka ko'tarishda stropdan qarsillagan ovoz chiqdi va bir nechta sim tolalari uzilgani ko'rindi. Pastda 2 nafar chilangar turibdi. Birinchi harakatingiz?",
        ru: 'При подъёме электродвигателя 18 т на высоту 1.2 м раздался треск, видны оборванные пряди стропа. Внизу рядом стоят 2 слесаря. Ваше первое действие?',
      },
      timeLimitSec: 30,
      hazardCategory: { uz: 'Yuk qulashi · Strop', ru: 'Падение груза · Строповка' },
      referenceStandard: 'ISO 12480-1 · PPRk · NGMK TB-301',
      options: [
        {
          id: 'opt_oc_a',
          text: {
            uz: "Ko'tarishni darhol to'xtatish (STOP signali), xodimlarni xavfli zonadan chiqarish va yukni sekin polga tushirib stropni brakka chiqarish.",
            ru: 'Немедленно подать сигнал STOP, вывести людей из опасной зоны, плавно опустить груз и отбраковать строп.',
          },
          isCorrect: true,
          scoreDelta: 8,
          feedback: {
            uz: "To'g'ri! Shikastlangan strop bilan yukni tashish taqiqlanadi. Avval odamlar xavfsiz joyga olinadi, so'ng yuk silliq tushiriladi.",
            ru: 'Верно! Перемещение груза повреждённым стропом запрещено. Сначала вывод людей, затем плавное опускание.',
          },
        },
        {
          id: 'opt_oc_b',
          text: {
            uz: "Chilangarlarga dvigatelni qo'l bilan ushlab turishni aytib, tezroq joyiga olib borish.",
            ru: 'Попросить слесарей придержать двигатель руками и быстрее довезти до фундамента.',
          },
          isCorrect: false,
          scoreDelta: -14,
          feedback: {
            uz: "O'LIM XAVFI! 18 tonnali yuk uzilsa odamlarni bosib qoladi. Yuk ostida yoki yonida turish qat'iyan taqiqlanadi.",
            ru: 'СМЕРТЕЛЬНАЯ ОПАСНОСТЬ! Обрыв 18-тонного груза смертелен. Нахождение в зоне груза строго запрещено.',
          },
        },
        {
          id: 'opt_oc_c',
          text: {
            uz: "Yukni 1.2 m balandlikda osilgan holda qoldirib, yangi strop olib kelishga ketish.",
            ru: 'Оставить груз висеть на высоте 1.2 м и уйти за новым стропом.',
          },
          isCorrect: false,
          scoreDelta: -9,
          feedback: {
            uz: "Noto'g'ri! Yukni shikastlangan stropda osilgan holda qarovsiz qoldirish mumkin emas.",
            ru: 'Неверно! Нельзя оставлять груз в подвешенном состоянии на повреждённом стропе.',
          },
        },
      ],
      expectedKeywords: ['stop', "to'xtat", 'odam', 'chiqar', 'tushir', 'zona', 'brak', 'останов', 'людей', 'вывести', 'опустить', 'отбраков'],
      modelAnswer: {
        uz: "1) Kran mashinistiga darhol STOP signalini bering. 2) Barcha xodimlarni xavfli zonadan uzoqlashtiring. 3) Yukni sekin va tekis yerga tushiring. 4) Shikastlangan stropni kesib/belgilab foydalanishdan chiqaring.",
        ru: '1) Подайте крановщику сигнал STOP. 2) Выведите всех людей из опасной зоны. 3) Плавно опустите груз на площадку. 4) Изъятый строп промаркируйте как брак.',
      },
    },
  },
];

export interface RawInventoryInput {
  rawName: string;
  workshopHint: string;
  inventoryNo: string;
}

export const NGMK_MESSY_EXCEL_18: RawInventoryInput[] = [
  { rawName: 'щек. дробилка СМД-110', workshopHint: '1-sex (Maydalash)', inventoryNo: 'INV-1001' },
  { rawName: 'jaw crush. #2 (3-sex)', workshopHint: '1-sex (Maydalash)', inventoryNo: 'INV-1002' },
  { rawName: 'drobilka shchekovaya stariy', workshopHint: '1-sex (Maydalash)', inventoryNo: 'INV-1003' },
  { rawName: 'лент. конвейер №4', workshopHint: '1-sex (Maydalash)', inventoryNo: 'INV-1004' },
  { rawName: 'flotomashina FMR', workshopHint: '2-sex (Flotatsiya)', inventoryNo: 'INV-2001' },
  { rawName: "mel'nitsa sharovaya MShR", workshopHint: '2-sex (Flotatsiya)', inventoryNo: 'INV-2002' },
  { rawName: 'neizvestniy agregat X-99', workshopHint: '2-sex (Flotatsiya)', inventoryNo: 'INV-9901' },
  { rawName: 'Щековая дробилка СМД-110А #1', workshopHint: '1-sex (Maydalash)', inventoryNo: 'INV-1005' },
  { rawName: 'tasmali konveyer 1200mm (A-liniya)', workshopHint: '1-sex (Maydalash)', inventoryNo: 'INV-1006' },
  { rawName: 'belt conveyor KL-1200 #7', workshopHint: '1-sex (Maydalash)', inventoryNo: 'INV-1007' },
  { rawName: 'транспортер ленточный №2', workshopHint: '1-sex (Maydalash)', inventoryNo: 'INV-1008' },
  { rawName: 'Флотомашина ФМР-63 блок Б', workshopHint: '2-sex (Flotatsiya)', inventoryNo: 'INV-2003' },
  { rawName: 'flotation cell FMR-63 #4', workshopHint: '2-sex (Flotatsiya)', inventoryNo: 'INV-2004' },
  { rawName: 'шламовый насос ГРАТ-350/40', workshopHint: '3-sex (Nasos st.)', inventoryNo: 'INV-3001' },
  { rawName: 'slurry pump GRAT #3 reserv', workshopHint: '3-sex (Nasos st.)', inventoryNo: 'INV-3002' },
  { rawName: 'nasos shlamoviy staryi #5', workshopHint: '3-sex (Nasos st.)', inventoryNo: 'INV-3003' },
  { rawName: 'Шаровая мельница МШР-3600 №1', workshopHint: '2-sex (Flotatsiya)', inventoryNo: 'INV-2005' },
  { rawName: 'nasos GRAT-350 (osnovnoy)', workshopHint: '3-sex (Nasos st.)', inventoryNo: 'INV-3004' },
];

export const INITIAL_WORKSHOPS: Workshop[] = [
  {
    id: 'ws_1',
    code: '1-sex',
    name: { uz: '1-sex (Maydalash)', ru: 'Цех №1 (Дробление)' },
    declaredProcesses: [
      { uz: 'Birlamchi maydalash', ru: 'Первичное дробление' },
      { uz: 'Ruda tashish', ru: 'Транспортировка руды' },
      { uz: "Yuk ko'tarish va ta'mirlash", ru: 'Грузоподъёмные работы' },
    ],
    workerCount: 48,
  },
  {
    id: 'ws_2',
    code: '2-sex',
    name: { uz: '2-sex (Flotatsiya)', ru: 'Цех №2 (Флотация)' },
    declaredProcesses: [
      { uz: 'Yanchish (Grinding)', ru: 'Измельчение' },
      { uz: 'Flotatsiya', ru: 'Флотация' },
      { uz: 'Reagentlar bilan boyitish', ru: 'Реагентное обогащение' },
    ],
    workerCount: 62,
  },
  {
    id: 'ws_3',
    code: '3-sex',
    name: { uz: '3-sex (Nasos stansiyasi)', ru: 'Цех №3 (Насосная станция)' },
    declaredProcesses: [
      { uz: 'Pulpa haydash', ru: 'Перекачка пульпы' },
      { uz: 'Shlam uzatish', ru: 'Транспортировка шлама' },
    ],
    workerCount: 29,
  },
];

export const INITIAL_WORKSHOP_MATCHES: WorkshopMatch[] = [
  // 1-sex (Maydalash)
  {
    id: 'wm_1_crusher',
    workshopId: 'ws_1',
    equipmentId: 'eq_jaw_crusher',
    processScore: 98,
    industryScore: 96,
    textScore: 95,
    totalScore: 97, // 0.5*98 + 0.3*96 + 0.2*95 = 96.8
    reasoning: {
      uz: "Birlamchi maydalash jarayoni e'lon qilingan; B07 korxonalarining 96% ida mavjud; inventarda 4 ta SMD-110 qatori topildi.",
      ru: 'Заявлен процесс первичного дробления; встречается на 96% предприятий ОКЭД B07; в инвентаре найдено 4 строки СМД-110.',
    },
    decision: 'confirmed',
    reviewedBy: 'B. Xolmatov (TB muhandisi)',
    reviewedAt: '09:15',
  },
  {
    id: 'wm_1_conveyor',
    workshopId: 'ws_1',
    equipmentId: 'eq_belt_conveyor',
    processScore: 94,
    industryScore: 98,
    textScore: 92,
    totalScore: 95,
    reasoning: {
      uz: "Ruda tashish liniyasi bilan to'g'ridan-to'g'ri bog'liq; B07 maydalash sexlarining 98% ida qo'llaniladi.",
      ru: 'Напрямую связан с транспортировкой руды; применяется в 98% дробильных цехов B07.',
    },
    decision: 'confirmed',
    reviewedBy: 'B. Xolmatov (TB muhandisi)',
    reviewedAt: '09:18',
  },
  {
    id: 'wm_1_crane',
    workshopId: 'ws_1',
    equipmentId: 'eq_overhead_crane',
    processScore: 86,
    industryScore: 88,
    textScore: 70,
    totalScore: 83,
    reasoning: {
      uz: "SMD-110 futerovka va dvigatellarini ta'mirlash uchun 50t ko'prikli kran talab etiladi. Mutaxassis tasdig'i kutilmoqda.",
      ru: 'Для ремонта приводов и футеровки СМД-110 требуется мостовой кран 50 т. Ожидается подтверждение эксперта.',
    },
    decision: 'pending',
  },
  // 2-sex (Flotatsiya)
  {
    id: 'wm_2_flotation',
    workshopId: 'ws_2',
    equipmentId: 'eq_flotation_cell',
    processScore: 99,
    industryScore: 94,
    textScore: 96,
    totalScore: 97,
    reasoning: {
      uz: "Flotatsiya jarayoni e'lon qilingan; B07 boyitish korxonalarining 94% ida mavjud; FMR-63 bloki tasdiqlangan.",
      ru: 'Заявлен процесс флотации; используется на 94% обогатительных фабрик B07; найден блок ФМР-63.',
    },
    decision: 'confirmed',
    reviewedBy: 'B. Xolmatov (TB muhandisi)',
    reviewedAt: '09:24',
  },
  {
    id: 'wm_2_mill',
    workshopId: 'ws_2',
    equipmentId: 'eq_ball_mill',
    processScore: 92,
    industryScore: 95,
    textScore: 84,
    totalScore: 91,
    reasoning: {
      uz: "Flotatsiyadan oldingi nozik yanchish (grinding) bosqichi e'lon qilingan; inventarda MShR-3600 mavjud.",
      ru: 'Заявлен этап тонкого измельчения перед флотацией; в инвентаре присутствует МШР-3600.',
    },
    decision: 'confirmed',
    reviewedBy: 'B. Xolmatov (TB muhandisi)',
    reviewedAt: '09:27',
  },
  {
    id: 'wm_2_pump',
    workshopId: 'ws_2',
    equipmentId: 'eq_slurry_pump',
    processScore: 72,
    industryScore: 89,
    textScore: 60,
    totalScore: 75,
    reasoning: {
      uz: "Flotatsiya kameralari o'rtasida pulpa haydash uchun yordamchi shlam nasosi tavsiya etiladi.",
      ru: 'Рекомендуется вспомогательный шламовый насос для перекачки пульпы между камерами.',
    },
    decision: 'pending',
  },
  // 3-sex (Nasos stansiyasi)
  {
    id: 'wm_3_pump',
    workshopId: 'ws_3',
    equipmentId: 'eq_slurry_pump',
    processScore: 98,
    industryScore: 97,
    textScore: 94,
    totalScore: 97,
    reasoning: {
      uz: "Pulpa va shlam haydash asosiy jarayoni; inventarda 4 ta GRAT-350/40 nasosi qayd etilgan.",
      ru: 'Основной процесс перекачки пульпы и шлама; в инвентаре зафиксировано 4 насоса ГРАТ-350/40.',
    },
    decision: 'confirmed',
    reviewedBy: 'B. Xolmatov (TB muhandisi)',
    reviewedAt: '09:32',
  },
  {
    id: 'wm_3_crane',
    workshopId: 'ws_3',
    equipmentId: 'eq_overhead_crane',
    processScore: 68,
    industryScore: 76,
    textScore: 55,
    totalScore: 68,
    reasoning: {
      uz: "Nasos korpuslarini demontaj qilish uchun kran-balka ehtimoli mavjud; 50t ko'prikli kran ortiqcha bo'lishi mumkin.",
      ru: 'Для демонтажа насосов возможна кран-балка; мостовой кран 50 т может быть избыточен.',
    },
    decision: 'pending',
  },
];

export const INITIAL_WORKERS: Worker[] = [
  {
    id: 'w_alisher',
    name: 'Alisher Karimov',
    role: { uz: '1-sex · Maydalash operatori', ru: 'Цех №1 · Оператор дробления' },
    workshopId: 'ws_1',
    employeeCode: 'NGMK-4821',
    experienceYears: 7,
    safetyScore: 84,
    completedCases: 12,
    avatarTheme: {
      bg: '#1E293B',
      helmet: '#F59E0B',
      vest: '#D97706',
      skin: '#E2B49A',
      initials: 'AK',
    },
    knowledgeMap: {
      eq_jaw_crusher: 86,
      eq_belt_conveyor: 82,
      eq_overhead_crane: 74,
      eq_ball_mill: 68,
      eq_flotation_cell: 60,
      eq_slurry_pump: 70,
    },
  },
  {
    id: 'w_dilshod',
    name: 'Dilshod Rahimov',
    role: { uz: '2-sex · Flotatsiya apparatchisi', ru: 'Цех №2 · Аппаратчик флотации' },
    workshopId: 'ws_2',
    employeeCode: 'NGMK-5190',
    experienceYears: 5,
    safetyScore: 78,
    completedCases: 9,
    avatarTheme: {
      bg: '#1E293B',
      helmet: '#FBBF24',
      vest: '#059669',
      skin: '#D6A488',
      initials: 'DR',
    },
    knowledgeMap: {
      eq_flotation_cell: 76,
      eq_ball_mill: 81,
      eq_slurry_pump: 72,
      eq_jaw_crusher: 65,
      eq_belt_conveyor: 70,
      eq_overhead_crane: 62,
    },
  },
  {
    id: 'w_sardor',
    name: 'Sardor Toshev',
    role: { uz: '3-sex · Nasos mashinisti', ru: 'Цех №3 · Машинист насосных установок' },
    workshopId: 'ws_3',
    employeeCode: 'NGMK-3314',
    experienceYears: 11,
    safetyScore: 91,
    completedCases: 18,
    avatarTheme: {
      bg: '#1E293B',
      helmet: '#E2E8F0',
      vest: '#EA580C',
      skin: '#C89476',
      initials: 'ST',
    },
    knowledgeMap: {
      eq_slurry_pump: 92,
      eq_overhead_crane: 84,
      eq_flotation_cell: 79,
      eq_jaw_crusher: 76,
      eq_belt_conveyor: 83,
      eq_ball_mill: 80,
    },
  },
  {
    id: 'w_malika',
    name: 'Malika Rustamova',
    role: { uz: '1-sex · Konveyer nazoratchisi', ru: 'Цех №1 · Контролёр конвейеров' },
    workshopId: 'ws_1',
    employeeCode: 'NGMK-6042',
    experienceYears: 3,
    safetyScore: 73,
    completedCases: 6,
    avatarTheme: {
      bg: '#1E293B',
      helmet: '#F59E0B',
      vest: '#10B981',
      skin: '#E8C0A8',
      initials: 'MR',
    },
    knowledgeMap: {
      eq_belt_conveyor: 78,
      eq_jaw_crusher: 69,
      eq_overhead_crane: 64,
      eq_ball_mill: 60,
      eq_flotation_cell: 58,
      eq_slurry_pump: 66,
    },
  },
];

export const INITIAL_AUDIT_LOGS: AuditLogEntry[] = [
  {
    id: 'log_1',
    timestamp: '09:32',
    module: 'enterprise',
    action: { uz: 'Uskuna tasdiqlandi', ru: 'Оборудование подтверждено' },
    detail: '3-sex → GRAT-350/40 (97%)',
    actor: 'B. Xolmatov',
    tone: 'emerald',
  },
  {
    id: 'log_2',
    timestamp: '09:24',
    module: 'enterprise',
    action: { uz: 'Uskuna tasdiqlandi', ru: 'Оборудование подтверждено' },
    detail: '2-sex → FMR-63 (97%)',
    actor: 'B. Xolmatov',
    tone: 'emerald',
  },
  {
    id: 'log_3',
    timestamp: '09:15',
    module: 'enterprise',
    action: { uz: 'Uskuna tasdiqlandi', ru: 'Оборудование подтверждено' },
    detail: '1-sex → SMD-110 (97%)',
    actor: 'B. Xolmatov',
    tone: 'emerald',
  },
];

export const SAMPLE_MANUAL_TEXTS = {
  hydrocyclone: `TEXNIK PASPORT: Gidrotsiklon GTs-500 (Гидроциклон ГЦ-500)
OKED: B07 — Metall rudalarini klassifikatsiya qilish va quyuqlashtirish.
Quvvat / Sig'im: 45 kW · 180 m³/h · Ishchi bosim 0.35 MPa.
Sinonimlar: gidrotsiklon, гидроциклон гц-500, hydrocyclone, ГЦ-500, klassifikator.
LOTO kodi: LOTO-HC-09 (majburiy, bosimni 0 MPa ga tushirish).
Asosiy xavflar:
- Yuqori bosimli abraziv pulpa sachrashi (Kritik)
- Qum nasadkasi tiqilib qolishi va tebranish (Yuqori)
Majburiy SHHV: Kaska, Himoya ko'zoynagi, Respirator FFP3, Quloqchin, Temir uchli etik.
Standartlar: ISO 12100, GOST 12.2.003, NGMK TB-219.`,
  screen: `ПАСПОРТ ОБОРУДОВАНИЯ: Виброгрохот тяжёлый ГИТ-52 (Vibratsion elak GIT-52)
ОКЭД: B07 — Грохочение и сортировка дроблёной руды.
Мощность: 30 kW · 320 t/h.
Синонимы: виброгрохот, грохот гит-52, vibrating screen, vibratsion elak, git-52.
LOTO: LOTO-VS-14 (обязательная блокировка привода дебалансов).
Опасности:
- Высокая вибрация и шум >96 дБА (Высокий риск)
- Выброс кусков руды и защемление в пружинах (Критический риск)
СИЗ: Каска, Наушники, Респиратор FFP3, Защитные очки, Спецобувь.
Стандарты: ISO 12100, GOST 12.1.012, NGMK TB-125.`,
};
