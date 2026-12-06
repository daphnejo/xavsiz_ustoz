import type { BilingualText } from '../types';

export type HotspotId = 'power' | 'loto' | 'hazard';
export type CameraPresetId = 'overview' | 'hazard' | 'loto';

export interface Vec3Tuple {
  x: number;
  y: number;
  z: number;
}

export interface CameraPresetConfig {
  position: Vec3Tuple;
  target: Vec3Tuple;
}

export interface HotspotConfig {
  id: HotspotId;
  stepNumber: 1 | 2 | 3;
  position: Vec3Tuple;
  radius: number;
  label: BilingualText;
  shortStep: BilingualText;
  doneLabel: BilingualText;
  successNote: BilingualText;
}

export interface MachineMission3D {
  equipmentId: string;
  title: BilingualText;
  objective: BilingualText;
  referenceStandard: string;
  timeLimitSec: number;
  cameraPresets: Record<CameraPresetId, CameraPresetConfig>;
  hotspots: Record<HotspotId, HotspotConfig>;
  errors: {
    hazardWhilePowered: BilingualText;
    hazardWithoutLoto: BilingualText;
    lotoWhilePowered: BilingualText;
  };
  completionTitle: BilingualText;
  completionMessage: BilingualText;
}

export const SIM_3D_UI = {
  uz: {
    presetOverview: 'Umumiy köriniş',
    presetHazard: 'Xavfli zona',
    presetLoto: 'Elektr şit / LOTO',
    hideDock: 'Panelni yaşiriş',
    showDock: 'Boşqaruvni oçiş',
    dragHint: '360° aylantiriş uçun suring · Yaqinlaştiriş uçun aylantiring',
    soundOn: 'Ovoz yoniq',
    soundOff: 'Ovoz öçiq',
    resetBtn: 'Qayta boşlaş',
    missionBadge: '3D LOTO MISSIYA',
    statusRunning: 'USKUNA IŞLAMOQDA (XAVFLI)',
    statusStopped: 'QUVVAT ÖÇIRILGAN',
    statusLocked: 'LOTO QULFLANGAN',
    statusSafe: 'XAVF BARTARAF ETILDI',
    stepPrefix: 'Qadam',
    clickToInspect: 'Kamerani yönaltiriş',
    mistakesLabel: 'Xatolar',
    dangerAlertTitle: 'KRITIK XAVF! QOIDA BUZILDI',
    warningAlertTitle: 'DIQQAT! KETMA-KETLIK XATOSI',
    stepSuccessTitle: 'QADAM BAJARILDI',
    missionCompleteBadge: 'MISSIYA MUVAFFAQIYATLI (+25 BALL)',
    replayMission: 'Qaytadan maşq qiliş',
    webglFallbackTitle: '3D köriniş yuklanmadi',
    webglFallbackDesc: 'Brauzerda WebGL qöllab-quvvatlanmayapti. Sahifani yangilang yoki uskuna ma’lumotlarini tekşiring.',
    scorePenalty: '-20 ball',
    scoreWarning: '-10 ball',
    scoreBonus: '+25 ball',
    activeTarget: 'Keyingi nuqta',
    completedStep: 'Bajarildi',
    lockedStep: 'Kutilmoqda',
    lotoTagText: 'XAVFLI · YOQILMASIN',
  },
  ru: {
    presetOverview: 'Общий вид',
    presetHazard: 'Опасная зона',
    presetLoto: 'Электрощит / LOTO',
    hideDock: 'Скрыть панель',
    showDock: 'Показать панель',
    dragHint: 'Перетащите для вращения 360° · Колёсико для масштаба',
    soundOn: 'Звук вкл.',
    soundOff: 'Звук выкл.',
    resetBtn: 'Сброс',
    missionBadge: '3D LOTO МИССИЯ',
    statusRunning: 'МАШИНА РАБОТАЕТ (ОПАСНО)',
    statusStopped: 'ПИТАНИЕ ОТКЛЮЧЕНО',
    statusLocked: 'ЗАБЛОКИРОВАНО LOTO',
    statusSafe: 'ОПАСНОСТЬ УСТРАНЕНА',
    stepPrefix: 'Шаг',
    clickToInspect: 'Навести камеру',
    mistakesLabel: 'Ошибки',
    dangerAlertTitle: 'КРИТИЧЕСКАЯ ОПАСНОСТЬ! НАРУШЕНИЕ',
    warningAlertTitle: 'ВНИМАНИЕ! НАРУШЕН ПОРЯДОК',
    stepSuccessTitle: 'ШАГ ВЫПОЛНЕН',
    missionCompleteBadge: 'МИССИЯ ВЫПОЛНЕНА (+25 БАЛЛОВ)',
    replayMission: 'Пройти заново',
    webglFallbackTitle: '3D-сцена недоступна',
    webglFallbackDesc: 'Браузер не поддерживает WebGL. Обновите страницу или проверьте настройки графики.',
    scorePenalty: '-20 баллов',
    scoreWarning: '-10 баллов',
    scoreBonus: '+25 баллов',
    activeTarget: 'Следующая точка',
    completedStep: 'Выполнено',
    lockedStep: 'Ожидание',
    lotoTagText: 'ОПАСНО · НЕ ВКЛЮЧАТЬ',
  },
} as const;

export const MISSIONS_3D: Record<string, MachineMission3D> = {
  eq_jaw_crusher: {
    equipmentId: 'eq_jaw_crusher',
    title: {
      uz: 'Jağli maydalagiç — Tiqilgan rudani xavfsiz tozalaş',
      ru: 'Щековая дробилка — Безопасная расклинка застрявшей руды',
    },
    objective: {
      uz: 'Vazifa: Jağli maydalagiç kamerasida ruda tiqilib qoldi. Uni tozalaş uçun 3D modelda xavfsizlik qoidalariga muvofiq 3 ta nuqtani töğri ketma-ketlikda bosing!',
      ru: 'Задача: В камере щековой дробилки застрял крупный кусок руды. Для безопасной очистки нажмите 3 точки на 3D-модели в правильной последовательности LOTO!',
    },
    referenceStandard: 'OSHA 1910.147 · NGMK-TB-104 (LOTO)',
    timeLimitSec: 90,
    cameraPresets: {
      overview: { position: { x: 5.8, y: 4.1, z: 6.2 }, target: { x: 0, y: 1.5, z: 0 } },
      hazard: { position: { x: 1.6, y: 4.5, z: 2.8 }, target: { x: 0, y: 2.6, z: 0 } },
      loto: { position: { x: 4.2, y: 2.1, z: 2.4 }, target: { x: 1.85, y: 1.45, z: 0.25 } },
    },
    hotspots: {
      power: {
        id: 'power',
        stepNumber: 1,
        position: { x: 2.12, y: 1.68, z: 0.35 },
        radius: 0.24,
        label: {
          uz: '1. Elektr şit — Asosiy rubilnikni öçiriş',
          ru: '1. Электрощит — Отключить главный рубильник',
        },
        shortStep: { uz: 'Elektr rubilnikni öçiring', ru: 'Отключите питание' },
        doneLabel: { uz: 'Quvvat öçirildi, maxovik töxtadi', ru: 'Питание отключено, маховик остановлен' },
        successNote: {
          uz: 'Töğri! Asosiy dvigatel uzildi va maxovik inersiya bilan töliq töxtadi. Endi şaxsiy qizil LOTO qulfini osing.',
          ru: 'Верно! Двигатель обесточен, маховик полностью остановился. Теперь установите красный замок LOTO.',
        },
      },
      loto: {
        id: 'loto',
        stepNumber: 2,
        position: { x: 2.12, y: 1.15, z: 0.35 },
        radius: 0.22,
        label: {
          uz: '2. LOTO qulflaş nuqtasi — Qizil qulf osiş',
          ru: '2. Точка блокировки — Установить замок LOTO',
        },
        shortStep: { uz: 'Qizil LOTO qulfini osing', ru: 'Повесьте замок LOTO' },
        doneLabel: { uz: 'Qizil LOTO qulfi mahkamlandi', ru: 'Красный замок LOTO установлен' },
        successNote: {
          uz: 'Ajoyib! Şaxsiy LOTO qulfi va ogohlantiriş birkasi örnatildi. Endi maydalaş kamerasidagi rudani xavfsiz tozalang.',
          ru: 'Отлично! Персональный замок LOTO и бирка установлены. Теперь безопасно удалите застрявшую руду.',
        },
      },
      hazard: {
        id: 'hazard',
        stepNumber: 3,
        position: { x: 0, y: 2.95, z: 0 },
        radius: 0.32,
        label: {
          uz: '3. Maydalaş kamerasi — Tiqilgan rudani olib taşlaş',
          ru: '3. Камера дробления — Извлечь застрявшую руду',
        },
        shortStep: { uz: 'Tiqilgan rudani tozalang', ru: 'Очистите застрявшую руду' },
        doneLabel: { uz: 'Kamera xavfsiz tozalandi', ru: 'Камера безопасно очищена' },
        successNote: {
          uz: 'Kamera töliq tozalandi! Barça LOTO talablari xatosiz bajarildi.',
          ru: 'Камера полностью очищена! Все требования LOTO выполнены без нарушений.',
        },
      },
    },
    errors: {
      hazardWhilePowered: {
        uz: 'XATO! Dvigatel öçirilmagan va LOTO qulfi osilmagan holda kameraga qöl uzatiş ölim xavfini tuğdiradi!',
        ru: 'ОШИБКА! Лезть в камеру при включённом двигателе и без замка LOTO смертельно опасно!',
      },
      hazardWithoutLoto: {
        uz: 'XATO! Quvvat öçirilgan bölsa-da, LOTO qulfi osilmagan. Boşqa xodim uskunani tasodifan yoqib yuborişi mumkin!',
        ru: 'ОШИБКА! Питание выключено, но замок LOTO не установлен. Другой работник может случайно запустить дробилку!',
      },
      lotoWhilePowered: {
        uz: 'DIQQAT! Avval asosiy elektr rubilnikni öçiring, söngra LOTO qulfini mahkamlang.',
        ru: 'ВНИМАНИЕ! Сначала переведите главный рубильник в положение ВЫКЛ, затем вешайте замок LOTO.',
      },
    },
    completionTitle: {
      uz: 'Xavfsiz tozalaş yakunlandi!',
      ru: 'Безопасная очистка завершена!',
    },
    completionMessage: {
      uz: 'Siz SMD-110 jağli maydalagiçda quvvatni uzdingiz, LOTO qulfini örnatdingiz va tiqilgan rudani xavfsiz oldingiz. Reytingingizga +25 ball qöşildi!',
      ru: 'Вы обесточили дробилку СМД-110, установили замок LOTO и безопасно удалили руду. К рейтингу начислено +25 баллов!',
    },
  },

  eq_belt_conveyor: {
    equipmentId: 'eq_belt_conveyor',
    title: {
      uz: 'Tasmali konveyer — Rolik ostidagi toşni çiqariş',
      ru: 'Ленточный конвейер — Удаление камня у приводного ролика',
    },
    objective: {
      uz: 'Vazifa: 1200 mm konveyer tasmasi ostida ruda bölaklari tiqilib qoldi. Törtib ketiş xavfisiz tozalaş uçun 3 ta nuqtani töğri tartibda bosing!',
      ru: 'Задача: Под лентой конвейера 1200 мм застряла порода. Нажмите 3 точки на 3D-модели в правильном порядке LOTO, чтобы исключить захват!',
    },
    referenceStandard: 'ISO 5048 · NGMK-TB-208 (LOTO)',
    timeLimitSec: 90,
    cameraPresets: {
      overview: { position: { x: 6.2, y: 3.9, z: 6.4 }, target: { x: 0, y: 1.2, z: 0 } },
      hazard: { position: { x: 1.2, y: 2.8, z: 3.1 }, target: { x: -0.9, y: 1.55, z: 0 } },
      loto: { position: { x: 4.6, y: 2.2, z: 3.2 }, target: { x: 2.35, y: 1.25, z: 0.95 } },
    },
    hotspots: {
      power: {
        id: 'power',
        stepNumber: 1,
        position: { x: 2.35, y: 1.52, z: 1.18 },
        radius: 0.24,
        label: {
          uz: '1. Favqulodda tros / Privod rubilnigini öçiriş',
          ru: '1. Аварийный трос / Отключить приводной рубильник',
        },
        shortStep: { uz: 'Konveyer privodini öçiring', ru: 'Остановите привод ленты' },
        doneLabel: { uz: 'Tasma va roliklar töxtadi', ru: 'Лента и ролики остановлены' },
        successNote: {
          uz: 'Töğri! Favqulodda töxtatiş va privod şiti uzildi. Tasma harakati töliq töxtadi. Endi LOTO qulfini osing.',
          ru: 'Верно! Привод отключён, лента и ролики полностью остановлены. Теперь установите замок LOTO.',
        },
      },
      loto: {
        id: 'loto',
        stepNumber: 2,
        position: { x: 2.35, y: 1.0, z: 1.18 },
        radius: 0.22,
        label: {
          uz: '2. LOTO qulflaş nuqtasi — Qizil qulf osiş',
          ru: '2. Точка блокировки — Повесить замок LOTO',
        },
        shortStep: { uz: 'Qizil LOTO qulfini osing', ru: 'Установите замок LOTO' },
        doneLabel: { uz: 'Privod LOTO bilan qulflandi', ru: 'Привод заблокирован LOTO' },
        successNote: {
          uz: 'Privod masofadan yoqilişidan himoyalandi. Endi tasma ustidagi tiqilgan toşni xavfsiz oling.',
          ru: 'Привод защищён от дистанционного пуска. Теперь безопасно уберите застрявший камень.',
        },
      },
      hazard: {
        id: 'hazard',
        stepNumber: 3,
        position: { x: -0.9, y: 1.85, z: 0 },
        radius: 0.3,
        label: {
          uz: '3. Xavfli tortiş zonasi — Tiqilgan toşni olib taşlaş',
          ru: '3. Опасная зона захвата — Удалить застрявший камень',
        },
        shortStep: { uz: 'Tiqilgan toşni oling', ru: 'Удалите застрявший камень' },
        doneLabel: { uz: 'Tasma tozalandi', ru: 'Лента очищена' },
        successNote: {
          uz: 'Konveyer tasmasi xavfsiz tozalandi!',
          ru: 'Конвейерная лента безопасно очищена!',
        },
      },
    },
    errors: {
      hazardWhilePowered: {
        uz: 'XATO! Harakatlanayotgan konveyer tasmasi va roliklarga qöl uzatiş qöl-oyoqni tortib ketiş (ölimga olib keliş) xavfini tuğdiradi!',
        ru: 'ОШИБКА! Прикосновение к движущейся ленте и роликам ведёт к смертельному затягиванию в барабан!',
      },
      hazardWithoutLoto: {
        uz: 'XATO! Tasma töxtagan bölsa-da, operator pultdan uni qayta yoqişi mumkin. Avval LOTO qulfini osing!',
        ru: 'ОШИБКА! Без замка LOTO диспетчер может дистанционно запустить конвейер. Сначала повесьте замок!',
      },
      lotoWhilePowered: {
        uz: 'DIQQAT! Avval konveyer elektr privodini öçiring, keyin LOTO qulfini örnating.',
        ru: 'ВНИМАНИЕ! Сначала отключите привод конвейера, затем устанавливайте замок LOTO.',
      },
    },
    completionTitle: {
      uz: 'Konveyer xavfsiz tozalandi!',
      ru: 'Конвейер безопасно очищен!',
    },
    completionMessage: {
      uz: 'Siz privodni uzdingiz, LOTO qulfini osdingiz va tortib ketiş zonasidagi toşni xavfsiz çiqardingiz. +25 ball!',
      ru: 'Вы отключили привод, повесили замок LOTO и безопасно убрали завал в зоне роликов. +25 баллов!',
    },
  },

  eq_ball_mill: {
    equipmentId: 'eq_ball_mill',
    title: {
      uz: 'Şarli tegirmon — Ta’mir lyukini xavfsiz oçiş',
      ru: 'Шаровая мельница — Безопасное вскрытие ремонтного люка',
    },
    objective: {
      uz: 'Vazifa: MShR şarli tegirmon futerovkasini tekşiriş kerak. Baraban aylanib ketmasligi uçun 3 ta nuqtani töğri ketma-ketlikda bosing!',
      ru: 'Задача: Требуется осмотр футеровки мельницы МШР. Нажмите 3 точки на 3D-модели в правильной последовательности, чтобы исключить поворот барабана!',
    },
    referenceStandard: 'GOST R 55050 · NGMK-TB-312 (LOTO)',
    timeLimitSec: 90,
    cameraPresets: {
      overview: { position: { x: 6.4, y: 4.0, z: 6.2 }, target: { x: 0, y: 1.7, z: 0 } },
      hazard: { position: { x: 0.4, y: 4.6, z: 3.3 }, target: { x: 0, y: 2.95, z: 0.2 } },
      loto: { position: { x: 5.0, y: 2.3, z: 3.2 }, target: { x: 2.75, y: 1.4, z: 1.1 } },
    },
    hotspots: {
      power: {
        id: 'power',
        stepNumber: 1,
        position: { x: 2.95, y: 1.62, z: 1.25 },
        radius: 0.24,
        label: {
          uz: '1. Asosiy privod şiti — Baraban motorini öçiriş',
          ru: '1. Щит главного привода — Отключить двигатель',
        },
        shortStep: { uz: 'Tegirmon motorini öçiring', ru: 'Отключите двигатель' },
        doneLabel: { uz: 'Baraban va tişli çambar töxtadi', ru: 'Барабан и венец остановлены' },
        successNote: {
          uz: 'Töğri! Yuqori voltli privod öçirildi, baraban töliq töxtadi. Endi LOTO qulfini osing.',
          ru: 'Верно! Высоковольтный привод обесточен, барабан остановлен. Теперь установите замок LOTO.',
        },
      },
      loto: {
        id: 'loto',
        stepNumber: 2,
        position: { x: 2.95, y: 1.08, z: 1.25 },
        radius: 0.22,
        label: {
          uz: '2. LOTO qulflaş nuqtasi — Qizil qulf osiş',
          ru: '2. Точка блокировки — Установить замок LOTO',
        },
        shortStep: { uz: 'Qizil LOTO qulfini osing', ru: 'Повесьте замок LOTO' },
        doneLabel: { uz: 'Baraban privodi qulflandi', ru: 'Привод барабана заблокирован' },
        successNote: {
          uz: 'LOTO blokirovkasi örnatildi. Endi yuqori ta’mir lyukini xavfsiz oçişingiz mumkin.',
          ru: 'Блокировка LOTO установлена. Теперь можно безопасно открыть верхний ремонтный люк.',
        },
      },
      hazard: {
        id: 'hazard',
        stepNumber: 3,
        position: { x: 0, y: 3.15, z: 0.25 },
        radius: 0.3,
        label: {
          uz: '3. Ta’mir lyuki — Futerovka tekşiruvi uçun oçiş',
          ru: '3. Ремонтный люк — Открыть для осмотра футеровки',
        },
        shortStep: { uz: 'Ta’mir lyukini oçing', ru: 'Откройте ремонтный люк' },
        doneLabel: { uz: 'Lyuk xavfsiz oçildi', ru: 'Люк безопасно открыт' },
        successNote: {
          uz: 'Ta’mir lyuki xavfsiz oçildi va içki zona tekşiruvga tayyor!',
          ru: 'Ремонтный люк безопасно открыт, внутренняя зона готова к осмотру!',
        },
      },
    },
    errors: {
      hazardWhilePowered: {
        uz: 'XATO! Aylanayotgan şarli tegirmon lyukiga yaqinlaşiş ölim va oğir mayiblik xavfini tuğdiradi!',
        ru: 'ОШИБКА! Приближение к люку вращающейся шаровой мельницы смертельно опасно!',
      },
      hazardWithoutLoto: {
        uz: 'XATO! LOTO qulfi osilmagan holda lyukni oçiş taqiqlanadi — tasodifiy işga tuşiş halokatli!',
        ru: 'ОШИБКА! Запрещено вскрывать люк без замка LOTO — случайный пуск приведёт к трагедии!',
      },
      lotoWhilePowered: {
        uz: 'DIQQAT! Avval asosiy baraban dvigatelini öçiring, keyin LOTO qulfini osing.',
        ru: 'ВНИМАНИЕ! Сначала отключите двигатель барабана, затем вешайте замок LOTO.',
      },
    },
    completionTitle: {
      uz: 'Tegirmon lyuki xavfsiz oçildi!',
      ru: 'Люк мельницы безопасно открыт!',
    },
    completionMessage: {
      uz: 'MShR tegirmonida quvvat uzildi, LOTO qulfi mahkamlandi va ta’mir lyuki xavfsiz oçildi. +25 ball!',
      ru: 'Мельница МШР обесточена, заблокирована замком LOTO, ремонтный люк безопасно открыт. +25 баллов!',
    },
  },

  eq_flotation_cell: {
    equipmentId: 'eq_flotation_cell',
    title: {
      uz: 'Flotatsiya maşinasi — Impeller va köpik datçigini tozalaş',
      ru: 'Флотомашина — Очистка датчика пены и импеллера',
    },
    objective: {
      uz: 'Vazifa: FMR-63 flotatsiya kamerasida reagent köpigi toşib ketmoqda. Datçikni xavfsiz tozalaş uçun 3 ta nuqtani töğri tartibda bosing!',
      ru: 'Задача: В камере флотомашины ФМР-63 перелив реагентной пены. Нажмите 3 точки в правильной последовательности LOTO для безопасного обслуживания!',
    },
    referenceStandard: 'SanPiN 0324 · NGMK-TB-405 (LOTO)',
    timeLimitSec: 90,
    cameraPresets: {
      overview: { position: { x: 5.8, y: 4.3, z: 6.0 }, target: { x: 0, y: 1.6, z: 0 } },
      hazard: { position: { x: 1.1, y: 4.1, z: 2.9 }, target: { x: -0.6, y: 2.25, z: 0 } },
      loto: { position: { x: 4.7, y: 2.2, z: 2.8 }, target: { x: 2.2, y: 1.4, z: 0.6 } },
    },
    hotspots: {
      power: {
        id: 'power',
        stepNumber: 1,
        position: { x: 2.45, y: 1.65, z: 0.7 },
        radius: 0.24,
        label: {
          uz: '1. Aralaştirgiç şiti va reagent klapanini öçiriş',
          ru: '1. Щит агитатора — Отключить и перекрыть реагент',
        },
        shortStep: { uz: 'Aralaştirgiç va reagentni öçiring', ru: 'Отключите агитатор' },
        doneLabel: { uz: 'Impeller va reagent uzildi', ru: 'Импеллер остановлен' },
        successNote: {
          uz: 'Töğri! Impeller vali töxtadi va reagent beriş yopildi. Endi LOTO qulfini örnating.',
          ru: 'Верно! Вал импеллера остановлен, подача реагента перекрыта. Установите замок LOTO.',
        },
      },
      loto: {
        id: 'loto',
        stepNumber: 2,
        position: { x: 2.45, y: 1.12, z: 0.7 },
        radius: 0.22,
        label: {
          uz: '2. LOTO qulflaş nuqtasi — Qizil qulf osiş',
          ru: '2. Точка блокировки — Повесить замок LOTO',
        },
        shortStep: { uz: 'Qizil LOTO qulfini osing', ru: 'Повесьте замок LOTO' },
        doneLabel: { uz: 'Şit LOTO bilan qulflandi', ru: 'Щит заблокирован LOTO' },
        successNote: {
          uz: 'LOTO qulfi mahkamlandi. Endi reagent kamerasidagi tiqilgan datçikni xavfsiz tozalang.',
          ru: 'Замок LOTO установлен. Теперь безопасно очистите датчик в пенной зоне.',
        },
      },
      hazard: {
        id: 'hazard',
        stepNumber: 3,
        position: { x: -0.65, y: 2.38, z: 0.15 },
        radius: 0.3,
        label: {
          uz: '3. Köpik zonasi — Reagent datçigini tozalaş',
          ru: '3. Пенная зона — Очистить датчик перелива',
        },
        shortStep: { uz: 'Datçik va köpikni tozalang', ru: 'Очистите датчик пены' },
        doneLabel: { uz: 'Köpik darajasi barqaror', ru: 'Уровень пены в норме' },
        successNote: {
          uz: 'Flotatsiya kamerasi xavfsiz tozalandi!',
          ru: 'Камера флотомашины безопасно обслужена!',
        },
      },
    },
    errors: {
      hazardWhilePowered: {
        uz: 'XATO! Impeller aylanib, kimyoviy reagent saçrab turganda kameraga egiliş kimyoviy kuyiş va zaharlanişga olib keladi!',
        ru: 'ОШИБКА! Работа над камерой при вращающемся импеллере грозит химическим ожогом и отравлением!',
      },
      hazardWithoutLoto: {
        uz: 'XATO! Şitda LOTO qulfi yöq — aralaştirgiç kutilmaganda yoqilib, reagent saçraşi mumkin!',
        ru: 'ОШИБКА! Нет замка LOTO — агитатор может включиться внезапно и разбрызгать реагент!',
      },
      lotoWhilePowered: {
        uz: 'DIQQAT! Avval aralaştirgiç motorini öçiring, keyin LOTO qulfini osing.',
        ru: 'ВНИМАНИЕ! Сначала отключите привод агитатора, затем вешайте замок LOTO.',
      },
    },
    completionTitle: {
      uz: 'Flotatsiya kamerasi xavfsiz tozalandi!',
      ru: 'Флотомашина безопасно обслужена!',
    },
    completionMessage: {
      uz: 'Siz FMR-63 privodini uzdingiz, LOTO qulfini osdingiz va kimyoviy xavfni bartaraf etdingiz. +25 ball!',
      ru: 'Вы отключили привод ФМР-63, установили замок LOTO и безопасно устранили перелив. +25 баллов!',
    },
  },

  eq_slurry_pump: {
    equipmentId: 'eq_slurry_pump',
    title: {
      uz: 'Şlam nasosi — Yuqori bosimli flanets sizişini bartaraf etiş',
      ru: 'Шламовый насос — Устранение утечки на напорном фланце',
    },
    objective: {
      uz: 'Vazifa: GRAT şlam nasosi flanetsidan bosim ostida abraziv pulpa sizmoqda. Ta’mirlaş uçun 3 ta nuqtani töğri ketma-ketlikda bosing!',
      ru: 'Задача: На фланце шламового насоса ГРАТ течь абразивной пульпы под давлением. Нажмите 3 точки в правильной последовательности LOTO!',
    },
    referenceStandard: 'ASME B73.1 · NGMK-TB-510 (LOTO)',
    timeLimitSec: 90,
    cameraPresets: {
      overview: { position: { x: 5.5, y: 3.6, z: 5.6 }, target: { x: 0, y: 1.3, z: 0 } },
      hazard: { position: { x: -1.8, y: 3.1, z: 2.9 }, target: { x: -0.9, y: 2.15, z: 0 } },
      loto: { position: { x: 4.3, y: 2.0, z: 2.7 }, target: { x: 2.15, y: 1.3, z: 0.65 } },
    },
    hotspots: {
      power: {
        id: 'power',
        stepNumber: 1,
        position: { x: 2.35, y: 1.55, z: 0.85 },
        radius: 0.24,
        label: {
          uz: '1. Nasos şiti — Motor va bosimni öçiriş',
          ru: '1. Щит насоса — Отключить двигатель и сбросить давление',
        },
        shortStep: { uz: 'Nasosni öçirib bosimni tuşiring', ru: 'Отключите насос' },
        doneLabel: { uz: 'Val töxtadi, bosim 0 bar', ru: 'Вал остановлен, давление 0 бар' },
        successNote: {
          uz: 'Töğri! Nasos dvigateli töxtadi va liniyadagi bosim tuşirildi. Endi LOTO qulfini osing.',
          ru: 'Верно! Двигатель остановлен, давление в линии сброшено. Установите замок LOTO.',
        },
      },
      loto: {
        id: 'loto',
        stepNumber: 2,
        position: { x: 2.35, y: 1.02, z: 0.85 },
        radius: 0.22,
        label: {
          uz: '2. LOTO qulflaş nuqtasi — Qizil qulf osiş',
          ru: '2. Точка блокировки — Установить замок LOTO',
        },
        shortStep: { uz: 'Qizil LOTO qulfini osing', ru: 'Повесьте замок LOTO' },
        doneLabel: { uz: 'Nasos şiti qulflandi', ru: 'Щит насоса заблокирован' },
        successNote: {
          uz: 'LOTO qulfi mahkamlandi. Endi quvur flanetsini xavfsiz qotirişingiz mumkin.',
          ru: 'Замок LOTO установлен. Теперь можно безопасно подтянуть фланец.',
        },
      },
      hazard: {
        id: 'hazard',
        stepNumber: 3,
        position: { x: -0.95, y: 2.28, z: 0.1 },
        radius: 0.28,
        label: {
          uz: '3. Bosimli flanets — Sizişni germetiklaş',
          ru: '3. Напорный фланец — Устранить утечку',
        },
        shortStep: { uz: 'Flanets sizişini yoping', ru: 'Устраните течь фланца' },
        doneLabel: { uz: 'Flanets germetiklandi', ru: 'Фланец герметизирован' },
        successNote: {
          uz: 'Şlam nasosi flanetsi xavfsiz germetiklandi!',
          ru: 'Фланец шламового насоса безопасно герметизирован!',
        },
      },
    },
    errors: {
      hazardWhilePowered: {
        uz: 'XATO! Bosim ostidagi abraziv şlam oqimi köz va terini oğir jarohatlaydi. Avval nasosni öçiring!',
        ru: 'ОШИБКА! Струя абразивного шлама под давлением смертельно опасна! Сначала отключите насос!',
      },
      hazardWithoutLoto: {
        uz: 'XATO! LOTO qulfisiz flanets boltlarini qotiriş taqiqlanadi — nasos avtomatik yoqilib ketişi mumkin!',
        ru: 'ОШИБКА! Запрещено тянуть фланец без замка LOTO — возможен автопуск насоса!',
      },
      lotoWhilePowered: {
        uz: 'DIQQAT! Avval şlam nasosi dvigatelini öçiring, keyin LOTO qulfini örnating.',
        ru: 'ВНИМАНИЕ! Сначала отключите двигатель насоса, затем устанавливайте замок LOTO.',
      },
    },
    completionTitle: {
      uz: 'Siziş xavfsiz bartaraf etildi!',
      ru: 'Утечка безопасно устранена!',
    },
    completionMessage: {
      uz: 'GRAT nasosi töxtatildi, LOTO qulfi osildi va flanets xavfsiz ta’mirlandi. +25 ball!',
      ru: 'Насос ГРАТ остановлен, заблокирован LOTO, утечка на фланце безопасно устранена. +25 баллов!',
    },
  },

  eq_overhead_crane: {
    equipmentId: 'eq_overhead_crane',
    title: {
      uz: 'Köprikli kran 50t — Osilgan yuk va lebyodkani xavfsiz bloklaş',
      ru: 'Мостовой кран 50т — Безопасная блокировка лебёдки и груза',
    },
    objective: {
      uz: 'Vazifa: 50 tonnalik kran aravaçasining stropi siljib qoldi. Yuk ostiga kirmasdan xavfsiz ta’mirlaş uçun 3 ta nuqtani töğri bosing!',
      ru: 'Задача: Сместилась строповка на 50-тонном кране. Нажмите 3 точки в правильной последовательности LOTO для безопасного обслуживания!',
    },
    referenceStandard: 'ISO 4301 · NGMK-TB-602 (LOTO)',
    timeLimitSec: 90,
    cameraPresets: {
      overview: { position: { x: 6.8, y: 4.5, z: 6.8 }, target: { x: 0, y: 2.1, z: 0 } },
      hazard: { position: { x: 2.0, y: 2.4, z: 3.4 }, target: { x: 0, y: 1.5, z: 0 } },
      loto: { position: { x: 5.0, y: 2.2, z: 2.8 }, target: { x: 2.65, y: 1.4, z: 0.9 } },
    },
    hotspots: {
      power: {
        id: 'power',
        stepNumber: 1,
        position: { x: 2.85, y: 1.68, z: 1.05 },
        radius: 0.24,
        label: {
          uz: '1. Kran rubilnigi — Asosiy trolli quvvatini öçiriş',
          ru: '1. Главный рубильник крана — Обесточить троллеи',
        },
        shortStep: { uz: 'Kran quvvatini öçiring', ru: 'Обесточьте кран' },
        doneLabel: { uz: 'Yuk tuşirildi, privod öçiq', ru: 'Груз опущен, питание снято' },
        successNote: {
          uz: 'Töğri! Kran aravaçasi töxtadi va trolleylar uzildi. Endi LOTO qulfini örnating.',
          ru: 'Верно! Тележка остановлена, троллеи обесточены. Теперь установите замок LOTO.',
        },
      },
      loto: {
        id: 'loto',
        stepNumber: 2,
        position: { x: 2.85, y: 1.15, z: 1.05 },
        radius: 0.22,
        label: {
          uz: '2. LOTO qulflaş nuqtasi — Qizil qulf osiş',
          ru: '2. Точка блокировки — Повесить замок LOTO',
        },
        shortStep: { uz: 'Qizil LOTO qulfini osing', ru: 'Повесьте замок LOTO' },
        doneLabel: { uz: 'Kran şiti LOTO qulflandi', ru: 'Щит крана заблокирован' },
        successNote: {
          uz: 'Kran tasodifiy harakatdan himoyalandi. Endi yuk stropini xavfsiz mahkamlang.',
          ru: 'Кран защищён от случайного пуска. Теперь безопасно поправьте строповку груза.',
        },
      },
      hazard: {
        id: 'hazard',
        stepNumber: 3,
        position: { x: 0, y: 1.55, z: 0.35 },
        radius: 0.32,
        label: {
          uz: '3. Yuk ilmagi — Stropni xavfsiz mahkamlaş',
          ru: '3. Крюковая подвеска — Закрепить стропу',
        },
        shortStep: { uz: 'Yuk stropini töğrilang', ru: 'Закрепите стропу груза' },
        doneLabel: { uz: 'Yuk xavfsiz barqarorlandi', ru: 'Груз безопасно закреплён' },
        successNote: {
          uz: 'Yuk stropi xavfsiz mahkamlandi!',
          ru: 'Строповка груза безопасно восстановлена!',
        },
      },
    },
    errors: {
      hazardWhilePowered: {
        uz: 'XATO! Quvvat ulangan va tebranayotgan 50t yuk ostiga kiriş ölim xavfini tuğdiradi!',
        ru: 'ОШИБКА! Нахождение под подвешенным 50-тонным грузом под питанием смертельно опасно!',
      },
      hazardWithoutLoto: {
        uz: 'XATO! Rubilnikka LOTO qulfi osilmagan — krançi aravaçani tasodifan jildirişi mumkin!',
        ru: 'ОШИБКА! На рубильнике нет замка LOTO — крановщик может случайно переместить груз!',
      },
      lotoWhilePowered: {
        uz: 'DIQQAT! Avval asosiy kran rubilnigini öçiring, keyin LOTO qulfini osing.',
        ru: 'ВНИМАНИЕ! Сначала отключите главный рубильник крана, затем вешайте замок LOTO.',
      },
    },
    completionTitle: {
      uz: 'Kran yuk xavfsizligi ta’minlandi!',
      ru: 'Безопасность крана обеспечена!',
    },
    completionMessage: {
      uz: 'Siz kran quvvatini uzdingiz, LOTO qulfini osdingiz va stropni xavfsiz mahkamladingiz. +25 ball!',
      ru: 'Вы обесточили кран, установили замок LOTO и безопасно закрепили груз. +25 баллов!',
    },
  },
};

export function getMissionForEquipment(equipmentId: string, eqNameUz?: string, eqNameRu?: string): MachineMission3D {
  if (MISSIONS_3D[equipmentId]) {
    return MISSIONS_3D[equipmentId];
  }
  const base = MISSIONS_3D.eq_jaw_crusher;
  return {
    ...base,
    equipmentId,
    title: {
      uz: `${eqNameUz || 'Sanoat uskunasi'} — 3D LOTO xavfsizlik missiyasi`,
      ru: `${eqNameRu || 'Промышленный агрегат'} — 3D LOTO миссия безопасности`,
    },
    objective: {
      uz: `Vazifa: ${eqNameUz || 'Uskuna'} işçi zonasida nosozlik aniqlandi. Xizmat körsatişdan oldin 3D modelda 3 ta nuqtani töğri ketma-ketlikda bosing!`,
      ru: `Задача: В рабочей зоне «${eqNameRu || 'Агрегат'}» обнаружена неисправность. Нажмите 3 точки LOTO в правильном порядке!`,
    },
  };
}
