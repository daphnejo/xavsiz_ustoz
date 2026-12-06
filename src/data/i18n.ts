import type { Lang, PpeType, Severity } from '../types';

export const PPE_LABELS: Record<PpeType, { uz: string; ru: string }> = {
  helmet: { uz: 'Kaska', ru: 'Каска' },
  respirator: { uz: 'Respirator FFP3', ru: 'Респиратор FFP3' },
  earmuffs: { uz: 'Quloqçin', ru: 'Наушники' },
  dielectric_gloves: { uz: 'Dielektrik qölqop', ru: 'Диэл. перчатки' },
  goggles: { uz: 'Himoya közoynagi', ru: 'Защитные очки' },
  harness: { uz: 'Ehtiyot kamari', ru: 'Страховочный пояс' },
  chemical_suit: { uz: 'Kimyoviy kostyum', ru: 'Химзащитный костюм' },
  boots: { uz: 'Temir uçli etik', ru: 'Спецобувь с подноском' },
};

export const SEVERITY_LABELS: Record<Severity, { uz: string; ru: string }> = {
  critical: { uz: 'Kritik xavf', ru: 'Критический риск' },
  high: { uz: 'Yuqori xavf', ru: 'Высокий риск' },
  medium: { uz: 'Örta xavf', ru: 'Средний риск' },
};

export const UI_TEXT: Record<Lang, {
  brand: string;
  cadLabel: string;
  nav: {
    home: string;
    catalog: string;
    normalization: string;
    enterprise: string;
    simulator: string;
    panel: string;
  };
  catalog: {
    title: string;
    subtitle: string;
    okedLabel: string;
    extractBtn: string;
    searchPlaceholder: string;
    filterAll: string;
    filterCritical: string;
    filterHigh: string;
    filterLoto: string;
    lotoRequired: string;
    hazardsCount: string;
    aliasesCount: string;
    openCard: string;
    confirmedInWorkshops: string;
    emptyTitle: string;
    emptyReset: string;
    detail: {
      canonicalId: string;
      powerRating: string;
      permit: string;
      aliases: string;
      processes: string;
      hazards: string;
      controlMeasure: string;
      requiredPpe: string;
      standards: string;
      sourceCitation: string;
      close: string;
      assignedWorkshops: string;
      notAssigned: string;
    };
    extractor: {
      title: string;
      subtitle: string;
      pasteLabel: string;
      placeholder: string;
      loadSample1: string;
      loadSample2: string;
      runBtn: string;
      running: string;
      previewTitle: string;
      addToCatalog: string;
      cancel: string;
      pipelineHint: string;
    };
  };
  normalization: {
    kicker: string;
    title: string;
    subtitle: string;
    loadDemoBtn: string;
    uploadCsvBtn: string;
    exportCsvBtn: string;
    clearBtn: string;
    metrics: {
      rawRows: string;
      canonicalTypes: string;
      duplicatesEliminated: string;
      pendingReview: string;
    };
    filters: {
      all: string;
      auto_linked: string;
      needs_review: string;
      approved: string;
      new_candidate: string;
      rejected: string;
    };
    searchPlaceholder: string;
    table: {
      row: string;
      rawName: string;
      workshop: string;
      canonicalMatch: string;
      confidence: string;
      status: string;
      actions: string;
    };
    methods: {
      alias: string;
      embedding: string;
      fuzzy: string;
      candidate: string;
    };
    statuses: {
      auto_linked: string;
      needs_review: string;
      approved: string;
      rejected: string;
      new_candidate: string;
    };
    approve: string;
    reject: string;
    promote: string;
    undo: string;
    emptyTitle: string;
    emptyDesc: string;
    csvHint: string;
  };
  enterprise: {
    title: string;
    subtitle: string;
    enterpriseName: string;
    okedBadge: string;
    safetyBannerTitle: string;
    safetyBannerText: string;
    formulaLabel: string;
    confirmedCount: string;
    pendingCount: string;
    rejectedCount: string;
    workersUnit: string;
    declaredProcesses: string;
    processWeight: string;
    industryWeight: string;
    textWeight: string;
    totalMatch: string;
    reasoningLabel: string;
    confirmBtn: string;
    rejectBtn: string;
    confirmedLabel: string;
    rejectedLabel: string;
    pendingLabel: string;
    reviewedBy: string;
    auditTitle: string;
    auditEmpty: string;
    goToSimulator: string;
  };
  simulator: {
    kicker: string;
    title: string;
    subtitle: string;
    selectWorker: string;
    experienceUnit: string;
    eqUnit: string;
    safetyRating: string;
    casesCompleted: string;
    assignedTitle: string;
    assignedHint: string;
    noConfirmedTitle: string;
    noConfirmedDesc: string;
    goToEnterprise: string;
    scenarioTitle: string;
    timerLabel: string;
    timeUp: string;
    restartCase: string;
    chooseAction: string;
    askInstructorTitle: string;
    instructorName: string;
    chatPlaceholder: string;
    sendAnswer: string;
    quickQuestion1: string;
    quickQuestion2: string;
    verdictSafe: string;
    verdictPartial: string;
    verdictUnsafe: string;
    scoreChange: string;
    chartTitle: string;
    chartSubtitle: string;
    chartModeWorkshop: string;
    chartModeWorker: string;
    chartLegendReadiness: string;
    chartLegendTarget: string;
  };
  footer: {
    team: string;
    enterprise: string;
    standards: string;
  };
  toasts: {
    equipmentAdded: string;
    demoLoaded: string;
    csvLoaded: string;
    rowApproved: string;
    rowRejected: string;
    candidatePromoted: string;
    matchConfirmed: string;
    matchRejected: string;
    caseEvaluatedSafe: string;
    caseEvaluatedUnsafe: string;
  };
}> = {
  uz: {
    brand: 'Xavfsiz Ustoz',
    cadLabel: 'TEXNIK ÇIZMA',
    nav: {
      home: 'Boş Sahifa',
      catalog: 'Uskuna Atlasi',
      normalization: 'Inventar Normalizatsiya',
      enterprise: 'Korxona Moslaş',
      simulator: '3D Xavfsiz Ustoz',
      panel: 'Master & İşçi Paneli',
    },
    catalog: {
      title: 'Uskuna Atlasi',
      subtitle: 'NGMK GMZ-2 metall rudalarini qazib oliş va boyitiş uskunalari kanonik katalogi',
      okedLabel: 'OKED B07 · Metall rudalarini qazib oliş',
      extractBtn: 'Qöllanmadan AI ajratiş',
      searchPlaceholder: 'Uskuna nomi, ID, sinonim yoki standart böyiça qidiriş...',
      filterAll: 'Barçasi',
      filterCritical: 'Kritik',
      filterHigh: 'Yuqori',
      filterLoto: 'LOTO talab',
      lotoRequired: 'LOTO majburiy',
      hazardsCount: 'xavf omili',
      aliasesCount: 'sinonim',
      openCard: 'Pasportni oçiş',
      confirmedInWorkshops: 'sexda tasdiqlangan',
      emptyTitle: 'Qidiruv böyiça uskuna topilmadi',
      emptyReset: 'Filtrni tozalaş',
      detail: {
        canonicalId: 'Kanonik ID',
        powerRating: 'Quvvat / Siğim',
        permit: 'Ruxsatnoma (Naryad)',
        aliases: 'Sinonimlar va qisqartmalar',
        processes: 'Texnologik jarayonlar',
        hazards: 'Xavf omillari va nazorat çoralari',
        controlMeasure: 'Nazorat çorasi',
        requiredPpe: 'Majburiy ŞHV (himoya vositalari)',
        standards: 'Me’yoriy standartlar',
        sourceCitation: 'Manba havolasi',
        close: 'Yopiş',
        assignedWorkshops: 'Tasdiqlangan sexlar (GMZ-2)',
        notAssigned: 'Hali birorta sexga tasdiqlanmagan',
      },
      extractor: {
        title: 'AI pasport va qöllanma ajratuvçisi',
        subtitle: 'Xom texnik matndan (pasport, TB yöriqnomasi) tuzilgan JSON uskuna kartasini ajratib oling',
        pasteLabel: 'Texnik hujjat matnini joylaştiring',
        placeholder: 'Masalan: Gidrotsiklon GTs-500, quvvati 45 kVt, bosim 0.35 MPa, LOTO-HC-09 majburiy, xavflar: yuqori bosimli pulpa saçraşi, şovqin 92 dBA...',
        loadSample1: 'Namuna: Gidrotsiklon GTs-500',
        loadSample2: 'Namuna: Vibratsion elak GIT-52',
        runBtn: 'AI JSON ajratiş',
        running: 'Tahlil qilinmoqda...',
        previewTitle: 'Ajratilgan kanonik JSON natijasi',
        addToCatalog: 'Katalogga qöşiş',
        cancel: 'Bekor qiliş',
        pipelineHint: 'Matndan ajratiş zanjiri · Deterministik tahlil va sxema tekşiruvi',
      },
    },
    normalization: {
      kicker: 'Noaniq, sinonim va söz öxşaşligi asosidagi AI dvigatel',
      title: 'Inventar normalizatsiya',
      subtitle: 'Çalkaş köp tilli Excel/CSV röyxatlarini kanonik özbekça uskuna turlariga avtomatik boğlaş',
      loadDemoBtn: 'Yuklaş: NGMK çalkaş Excel (18 qator)',
      uploadCsvBtn: 'CSV fayl yuklaş',
      exportCsvBtn: 'Tozalangan CSV yuklab oliş',
      clearBtn: 'Tozalaş',
      metrics: {
        rawRows: 'Xom qatorlar',
        canonicalTypes: 'Kanonik turlar',
        duplicatesEliminated: 'Dublikatlar öçirildi',
        pendingReview: 'Inson tekşiruvida',
      },
      filters: {
        all: 'Barçasi',
        auto_linked: 'Avto-boğlangan',
        needs_review: 'Tekşiruv kerak',
        approved: 'Tasdiqlangan',
        new_candidate: 'Yangi nomzod',
        rejected: 'Rad etilgan',
      },
      searchPlaceholder: 'Xom nom, inventar raqami yoki sex...',
      table: {
        row: '#',
        rawName: 'Xom inventar nomi',
        workshop: 'Sex / Uçastka',
        canonicalMatch: 'Kanonik moslik',
        confidence: 'İşonç',
        status: 'Holat',
        actions: 'Amal',
      },
      methods: {
        alias: 'Sinonim mosligi',
        embedding: 'Ma’noviy moslik',
        fuzzy: 'Noaniq öxşaşlik',
        candidate: 'Yangi tur nomzodi',
      },
      statuses: {
        auto_linked: 'Avto-boğlandi',
        needs_review: 'Tekşiruv kerak',
        approved: 'Tasdiqlandi',
        rejected: 'Rad etildi',
        new_candidate: 'Yangi nomzod',
      },
      approve: 'Tasdiqlaş',
      reject: 'Rad etiş',
      promote: 'Katalogga',
      undo: 'Qaytariş',
      emptyTitle: 'Inventar röyxati böş',
      emptyDesc: '18 qatorli NGMK namuna faylini yuklang yoki özingizning .csv faylingizni tanlang.',
      csvHint: 'CSV ustunlari: nomi, sex, inv_raqam (yoki birinçi ustunda uskuna nomi)',
    },
    enterprise: {
      title: 'Korxona moslaş va mutaxassis nazorati',
      subtitle: 'AI taklif qilgan uskunalarni sexlar böyiça mas’ul mutaxassis tasdiğidan ötkaziş',
      enterpriseName: 'NGMK — 2-Gidrometallurgiya zavodi (GMZ-2)',
      okedBadge: 'OKED B07 · Navoiy viloyati, Zarafşon',
      safetyBannerTitle: 'Xavfsizlik qoidasi (Inson nazorati bosqiçi)',
      safetyBannerText: 'Faqat mas’ul mutaxassis tasdiqlagan uskunalar Xavfsiz Ustoz simulyatoriga uzatiladi. Rad etilgan uskunalar xodim profilidan darhol olib taşlanadi.',
      formulaLabel: 'ball = 0.5 × jarayon + 0.3 × tarmoq + 0.2 × matn',
      confirmedCount: 'Tasdiqlangan',
      pendingCount: 'Kutilmoqda',
      rejectedCount: 'Rad etilgan',
      workersUnit: 'xodim',
      declaredProcesses: 'E’lon qilingan jarayonlar',
      processWeight: 'Jarayon (50%)',
      industryWeight: 'Tarmoq B07 (30%)',
      textWeight: 'Matn / Inventar (20%)',
      totalMatch: 'Umumiy ball',
      reasoningLabel: 'AI asosnomasi',
      confirmBtn: 'Tasdiqlaş',
      rejectBtn: 'Rad etiş',
      confirmedLabel: 'Tasdiqlangan',
      rejectedLabel: 'Rad etilgan',
      pendingLabel: 'Tekşiruv kutilmoqda',
      reviewedBy: 'Tasdiqlagan',
      auditTitle: 'Jonli audit jurnali',
      auditEmpty: 'Hali harakatlar qayd etilmagan.',
      goToSimulator: 'Simulyatorda köriş',
    },
    simulator: {
      kicker: 'GMZ-2 · Tasdiqlangan uskunalar bilan jonli boğlangan öqitiş tizimi',
      title: 'Xavfsiz Ustoz — AI öqitiş simulyatori',
      subtitle: 'Xodimning sexida tasdiqlangan uskunalar asosida şaxsiylaştirilgan favqulodda vaziyat maşğuloti',
      selectWorker: 'Xodimni tanlang',
      experienceUnit: 'yil tajriba',
      eqUnit: 'uskuna',
      safetyRating: 'Xavfsizlik reytingi',
      casesCompleted: 'Bajarilgan keyslar',
      assignedTitle: 'Tasdiqlangan uskunalar',
      assignedHint: '3-moduldan jonli ma’lumot',
      noConfirmedTitle: 'Uşbu sexda tasdiqlangan uskuna yöq',
      noConfirmedDesc: 'Xavfsizlik qoidasiga köra, öqitişni boşlaş uçun Korxona Moslaş bölimida kamida bitta uskunani tasdiqlang.',
      goToEnterprise: 'Korxona Moslaşga ötiş',
      scenarioTitle: 'Favqulodda vaziyat keysi',
      timerLabel: 'Qolgan vaqt',
      timeUp: 'Vaqt tugadi — xavfsiz töxtatiş keçikdi',
      restartCase: 'Qayta boşlaş',
      chooseAction: 'Birinçi harakatingizni tanlang',
      askInstructorTitle: 'AI yöriqçiga savol beriş / Erkin javob yoziş',
      instructorName: 'AI Ustoz',
      chatPlaceholder: 'Masalan: Dvigatelni avariyaviy töxtatib, LOTO qulfini osaman va ustaga xabar beraman...',
      sendAnswer: 'Baholaş',
      quickQuestion1: 'LOTO tartibi qanday?',
      quickQuestion2: 'Qaysi ŞHV kerak?',
      verdictSafe: 'Töğri va xavfsiz harakat',
      verdictPartial: 'Qisman töğri — muhim qadam yetişmayapti',
      verdictUnsafe: 'Xavfli harakat — TB qoidasi buzildi',
      scoreChange: 'Reyting özgarişi',
      chartTitle: 'Sex × Uskuna × Xavf — Bilim xaritasi',
      chartSubtitle: 'Har bir baholangan javob grafik va xodim reytingini real vaqtda yangilaydi',
      chartModeWorkshop: 'Sexlar böyiça',
      chartModeWorker: 'Tanlangan xodim',
      chartLegendReadiness: 'Tayyorgarlik darajasi (%)',
      chartLegendTarget: 'NGMK minimal me’yori (80%)',
    },
    footer: {
      team: 'Jamoa: 404 Sleep Not Found / Kraken',
      enterprise: 'NGMK · 2-Gidrometallurgiya zavodi (GMZ-2)',
      standards: 'ISO 12100 · ISO 45001 · LOTO OSHA 1910.147',
    },
    toasts: {
      equipmentAdded: 'Yangi uskuna katalogga qöşildi va normalizatsiya dvigateliga ulandi',
      demoLoaded: '18 qatorli NGMK çalkaş inventar fayli tahlil qilindi',
      csvLoaded: 'CSV fayl muvaffaqiyatli tahlil qilindi',
      rowApproved: 'Moslik mas’ul mutaxassis tomonidan tasdiqlandi',
      rowRejected: 'Qator mosligi rad etildi',
      candidatePromoted: 'Yangi tur nomzodi kanonik katalogga qöşildi',
      matchConfirmed: 'Uskuna tasdiqlandi va simulyatorga uzatildi',
      matchRejected: 'Uskuna rad etildi va simulyatordan olib taşlandi',
      caseEvaluatedSafe: 'Ajoyib! Xodim xavfsizlik reytingi oşirildi',
      caseEvaluatedUnsafe: 'Diqqat! Xavfli qaror qayd etildi, reyting pasaytirildi',
    },
  },
  ru: {
    brand: 'Xavfsiz Ustoz',
    cadLabel: 'CAD ЧЕРТЁЖ',
    nav: {
      home: 'Главная',
      catalog: 'Атлас оборудования',
      normalization: 'Нормализация',
      enterprise: 'Подбор для цехов',
      simulator: '3D Наставник ТБ',
      panel: 'Панель Мастер & Рабочий',
    },
    catalog: {
      title: 'Атлас оборудования',
      subtitle: 'Канонический каталог оборудования добычи и обогащения руд НГМК ГМЗ-2',
      okedLabel: 'ОКЭД B07 · Добыча металлических руд',
      extractBtn: 'AI-извлечение из паспорта',
      searchPlaceholder: 'Поиск по названию, ID, синониму или стандарту...',
      filterAll: 'Все',
      filterCritical: 'Критические',
      filterHigh: 'Высокий риск',
      filterLoto: 'Требуется LOTO',
      lotoRequired: 'LOTO обязателен',
      hazardsCount: 'опасностей',
      aliasesCount: 'синонимов',
      openCard: 'Открыть паспорт',
      confirmedInWorkshops: 'цех. подтверждено',
      emptyTitle: 'По вашему запросу оборудование не найдено',
      emptyReset: 'Сбросить фильтры',
      detail: {
        canonicalId: 'Канонический ID',
        powerRating: 'Мощность / Ёмкость',
        permit: 'Наряд-допуск',
        aliases: 'Синонимы и сокращения (Aliases)',
        processes: 'Технологические процессы',
        hazards: 'Опасные факторы и меры контроля',
        controlMeasure: 'Мера контроля',
        requiredPpe: 'Обязательные СИЗ (PPE)',
        standards: 'Нормативные стандарты',
        sourceCitation: 'Источник',
        close: 'Закрыть',
        assignedWorkshops: 'Подтверждённые цеха (ГМЗ-2)',
        notAssigned: 'Пока не подтверждено ни в одном цехе',
      },
      extractor: {
        title: 'AI-экстрактор паспортов и инструкций',
        subtitle: 'Извлеките структурированную JSON-карточку оборудования из сырого технического текста',
        pasteLabel: 'Вставьте текст технического документа',
        placeholder: 'Например: Гидроциклон ГЦ-500, мощность 45 кВт, давление 0.35 МПа, LOTO-HC-09 обязателен, опасности: выброс пульпы под давлением, шум 92 дБА...',
        loadSample1: 'Пример: Гидроциклон ГЦ-500',
        loadSample2: 'Пример: Виброгрохот ГИТ-52',
        runBtn: 'Извлечь JSON',
        running: 'Анализ текста...',
        previewTitle: 'Извлечённый канонический JSON',
        addToCatalog: 'Добавить в каталог',
        cancel: 'Отмена',
        pipelineHint: 'Конвейер извлечения · Детерминированный NLP и проверка схемы',
      },
    },
    normalization: {
      kicker: 'Движок нечёткого, синонимического и токен-сходства',
      title: 'Нормализация инвентаря',
      subtitle: 'Автоматическая привязка «грязных» многоязычных Excel/CSV-строк к каноническим типам',
      loadDemoBtn: 'Загрузить: Excel НГМК (18 строк)',
      uploadCsvBtn: 'Загрузить CSV',
      exportCsvBtn: 'Скачать очищенный CSV',
      clearBtn: 'Очистить',
      metrics: {
        rawRows: 'Исходных строк',
        canonicalTypes: 'Канонических типов',
        duplicatesEliminated: 'Дублей устранено',
        pendingReview: 'На проверке',
      },
      filters: {
        all: 'Все',
        auto_linked: 'Авто-связь',
        needs_review: 'На проверку',
        approved: 'Подтверждено',
        new_candidate: 'Новый кандидат',
        rejected: 'Отклонено',
      },
      searchPlaceholder: 'Исходное название, инв. номер или цех...',
      table: {
        row: '#',
        rawName: 'Исходное название',
        workshop: 'Цех / Участок',
        canonicalMatch: 'Канонический тип',
        confidence: 'Точность',
        status: 'Статус',
        actions: 'Действие',
      },
      methods: {
        alias: 'Совпадение синонима',
        embedding: 'Семантическое сходство',
        fuzzy: 'Нечёткий поиск',
        candidate: 'Кандидат нового типа',
      },
      statuses: {
        auto_linked: 'Авто-связано',
        needs_review: 'Нужна проверка',
        approved: 'Подтверждено',
        rejected: 'Отклонено',
        new_candidate: 'Новый кандидат',
      },
      approve: 'Подтвердить',
      reject: 'Отклонить',
      promote: 'В каталог',
      undo: 'Отменить',
      emptyTitle: 'Очередь нормализации пуста',
      emptyDesc: 'Загрузите демонстрационный файл НГМК (18 строк) или выберите собственный .csv файл.',
      csvHint: 'Колонки CSV: name, workshop, inv_no (или название в первой колонке)',
    },
    enterprise: {
      title: 'Профиль завода и контроль эксперта',
      subtitle: 'Экспертное подтверждение рекомендованного AI оборудования по цехам предприятия',
      enterpriseName: 'НГМК — Гидрометаллургический завод №2 (ГМЗ-2)',
      okedBadge: 'ОКЭД B07 · Навоийская область, Зарафшан',
      safetyBannerTitle: 'Правило безопасности (Human-in-the-Loop)',
      safetyBannerText: 'Только подтверждённое специалистом (Confirmed) оборудование передаётся в симулятор Xavfsiz Ustoz. Отклонённые позиции немедленно исчезают из профиля работника.',
      formulaLabel: 'балл = 0.5 × процесс + 0.3 × отрасль + 0.2 × текст',
      confirmedCount: 'Подтверждено',
      pendingCount: 'Ожидает',
      rejectedCount: 'Отклонено',
      workersUnit: 'сотр.',
      declaredProcesses: 'Заявленные процессы',
      processWeight: 'Процесс (50%)',
      industryWeight: 'Отрасль B07 (30%)',
      textWeight: 'Текст / Инвентарь (20%)',
      totalMatch: 'Итоговый балл',
      reasoningLabel: 'Обоснование AI',
      confirmBtn: 'Подтвердить',
      rejectBtn: 'Отклонить',
      confirmedLabel: 'Подтверждено',
      rejectedLabel: 'Отклонено',
      pendingLabel: 'Ожидает проверки',
      reviewedBy: 'Проверил',
      auditTitle: 'Журнал аудита',
      auditEmpty: 'Действия пока не зафиксированы.',
      goToSimulator: 'Открыть в симуляторе',
    },
    simulator: {
      kicker: 'ГМЗ-2 · Синхронизированный тренажёр по подтверждённому оборудованию',
      title: 'Xavfsiz Ustoz — AI-Симулятор',
      subtitle: 'Персонализированный тренажёр аварийных ситуаций по подтверждённому оборудованию цеха',
      selectWorker: 'Выберите работника',
      experienceUnit: 'лет стажа',
      eqUnit: 'ед.',
      safetyRating: 'Рейтинг безопасности',
      casesCompleted: 'Пройдено кейсов',
      assignedTitle: 'Подтверждённое оборудование',
      assignedHint: 'Живая синхронизация с модулем 3',
      noConfirmedTitle: 'В этом цехе нет подтверждённого оборудования',
      noConfirmedDesc: 'По правилу безопасности подтвердите хотя бы одну единицу оборудования в разделе «Профиль завода».',
      goToEnterprise: 'Перейти в профиль завода',
      scenarioTitle: 'Аварийный кейс',
      timerLabel: 'Осталось времени',
      timeUp: 'Время истекло — безопасная остановка задержана',
      restartCase: 'Перезапустить',
      chooseAction: 'Выберите первое действие',
      askInstructorTitle: 'Вопрос AI-инструктору / Свободный ответ',
      instructorName: 'AI-Инструктор',
      chatPlaceholder: 'Например: Нажму аварийный стоп, установлю замок LOTO и сообщу мастеру смены...',
      sendAnswer: 'Оценить',
      quickQuestion1: 'Каков порядок LOTO?',
      quickQuestion2: 'Какие СИЗ обязательны?',
      verdictSafe: 'Верное и безопасное действие',
      verdictPartial: 'Частично верно — упущен важный шаг',
      verdictUnsafe: 'Опасное действие — нарушение ТБ',
      scoreChange: 'Изменение рейтинга',
      chartTitle: 'Карта знаний «Цех × Оборудование × Риск»',
      chartSubtitle: 'Каждый оценённый ответ обновляет график и рейтинг работника в реальном времени',
      chartModeWorkshop: 'По цехам',
      chartModeWorker: 'Выбранный работник',
      chartLegendReadiness: 'Уровень готовности (%)',
      chartLegendTarget: 'Минимальный норматив НГМК (80%)',
    },
    footer: {
      team: 'Команда: 404 Sleep Not Found / Kraken',
      enterprise: 'НГМК · Гидрометаллургический завод №2 (ГМЗ-2)',
      standards: 'ISO 12100 · ISO 45001 · LOTO OSHA 1910.147',
    },
    toasts: {
      equipmentAdded: 'Новое оборудование добавлено в каталог и подключено к нормализатору',
      demoLoaded: 'Проанализировано 18 «грязных» строк инвентаря НГМК',
      csvLoaded: 'CSV-файл успешно обработан',
      rowApproved: 'Сопоставление подтверждено экспертом',
      rowRejected: 'Сопоставление строки отклонено',
      candidatePromoted: 'Кандидат нового типа добавлен в канонический каталог',
      matchConfirmed: 'Оборудование подтверждено и передано в симулятор',
      matchRejected: 'Оборудование отклонено и удалено из симулятора',
      caseEvaluatedSafe: 'Отлично! Рейтинг безопасности работника повышен',
      caseEvaluatedUnsafe: 'Внимание! Зафиксировано опасное решение, рейтинг снижен',
    },
  },
};
