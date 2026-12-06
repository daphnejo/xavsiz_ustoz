import { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import {
  AlertTriangle,
  BadgeCheck,
  BookOpen,
  Check,
  CheckCheck,
  CheckCircle2,
  ExternalLink,
  Flame,
  HardHat,
  Loader2,
  Mic,
  PhoneCall,
  Play,
  RotateCcw,
  Send,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  X,
  XCircle,
} from 'lucide-react';
import type { Lang } from '../types';
import {
  answerTraineeWithGemini,
  askMasterOnlineWithGemini,
  gradeEmergencyWithGemini,
  structureKnowledgeCardWithGemini,
  type TelegramChatTurn,
  type TelegramEmergencyGrade,
  type TelegramMasterOnlineReply,
  type TelegramStructuredCard,
} from '../utils/geminiClient';
import { BrandLogo } from './BrandLogo';

const TELEGRAM_BOT_URL = 'https://t.me/xavfsiz_ustoz_kraken_bot';
const DRIVE_PREVIEW_URL =
  'https://drive.google.com/file/d/1MUV1pjwGexjXo-eHolBAWAxoWS7Q_0yQ/preview';

type BotMode = 'master' | 'trainee' | 'emergency' | 'escalation';

export interface KnowledgeCard {
  id: string;
  number: number;
  title: string;
  equipment: string;
  lotoCode: string;
  author: string;
  citation: string;
  steps: string[];
  ppe: string[];
  isNew?: boolean;
}

interface TgMessage {
  id: string;
  sender: 'user' | 'bot' | 'master';
  senderLabel?: string;
  timestamp: string;
  isVoice?: boolean;
  voiceDuration?: string;
  text: string;
  tone?: 'normal' | 'alert' | 'warning' | 'master';
  draftCard?: {
    number: number;
    data: TelegramStructuredCard;
    confirmed: boolean;
  };
  traineeSteps?: {
    steps: string[];
    citation: string;
    showVideoBtn?: boolean;
  };
  emergencyGrade?: TelegramEmergencyGrade;
  escalationCard?: {
    waiting: boolean;
    resolved: boolean;
    savedCardNumber?: number;
    dynamicCard?: Pick<TelegramMasterOnlineReply, 'cardTitle' | 'steps' | 'citation'>;
  };
}

interface HeatmapCell {
  key: string;
  labelUz: string;
  labelRu: string;
  score: number;
}

interface TelegramBotModuleProps {
  lang: Lang;
  onCardConfirmed: (cardNumber: number, title: string) => void;
  onEmergencyGraded: (score: number, maxScore: number) => void;
}

function nowTime(): string {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function getInitialCards(lang: Lang): KnowledgeCard[] {
  if (lang === 'ru') {
    return [
      {
        id: 'kc_12',
        number: 12,
        title: 'Стартовый осмотр дробилки СМД-110',
        equipment: 'Щековая дробилка СМД-110',
        lotoCode: 'LOTO-CR-01',
        author: 'Рустам ака (25 лет)',
        citation: 'Инструкция п. 3.1',
        steps: [
          'Проверить целостность защитных кожухов маховика.',
          'Убедиться в отсутствии посторонних предметов в камере.',
          'Подать звуковой сигнал за 15 секунд до пуска.',
        ],
        ppe: ['Каска', 'Очки', 'Наушники'],
      },
      {
        id: 'kc_13',
        number: 13,
        title: 'Аварийная остановка при задымлении ролика',
        equipment: 'Ленточный конвейер №3',
        lotoCode: 'LOTO-CV-03',
        author: 'Рустам ака (25 лет)',
        citation: 'Инструкция п. 7.1',
        steps: [
          'Дёрнуть аварийный трос и отключить главный рубильник.',
          'Вывести ближайших рабочих и сообщить диспетчеру.',
          'Применить порошковый/CO₂ огнетушитель и повесить замок LOTO.',
        ],
        ppe: ['Каска', 'Очки', 'Перчатки'],
      },
      {
        id: 'kc_14',
        number: 14,
        title: 'Подготовка к ремонту ленточного конвейера',
        equipment: 'Ленточный конвейер (1200мм)',
        lotoCode: 'LOTO-CV-03',
        author: 'Рустам ака (25 лет)',
        citation: 'Опыт Рустам ака + Инструкция п. 4.2',
        steps: [
          'Отключить питание на главном щите привода.',
          'Повесить личный замок LOTO и бирку «НЕ ВКЛЮЧАТЬ!».',
          'Проверить нулевую энергию кнопкой «Пуск».',
          'Надеть обязательные СИЗ и оградить зону ремонта.',
        ],
        ppe: ['Каска', 'Очки', 'Диэл. перчатки', 'Спецобувь'],
      },
    ];
  }

  return [
    {
      id: 'kc_12',
      number: 12,
      title: 'SMD-110 maydalagiçni işga tuşirişdan oldingi körik',
      equipment: 'Jağli maydalagiç SMD-110',
      lotoCode: 'LOTO-CR-01',
      author: 'Rustam aka (25 yil)',
      citation: 'Yöriqnoma 3.1-band',
      steps: [
        'Maxovik himoya tösiqlarining butunligini tekşiring.',
        'Kamera içida begona jismlar yöqligiga işonç hosil qiling.',
        'Işga tuşirişdan 15 soniya oldin ovozli signal bering.',
      ],
      ppe: ['Kaska', 'Közoynak', 'Quloqçin'],
    },
    {
      id: 'kc_13',
      number: 13,
      title: 'Rolikdan tutun çiqqanda avariya tartibi',
      equipment: '3-tasmali konveyer',
      lotoCode: 'LOTO-CV-03',
      author: 'Rustam aka (25 yil)',
      citation: 'Yöriqnoma 7.1-band',
      steps: [
        'Avariya trosini torting va asosiy rubilnikni öçiring.',
        'Atrofdagi işçilarni xavfsiz zonaga çiqaring va dispetçerga xabar bering.',
        'Kukunli/CO₂ öt öçirgiçni tayyorlang va LOTO qulfini osing.',
      ],
      ppe: ['Kaska', 'Közoynak', 'Qölqop'],
    },
    {
      id: 'kc_14',
      number: 14,
      title: 'Konveyer ta’miridan oldingi LOTO tayyorgarligi',
      equipment: 'Tasmali konveyer (1200mm)',
      lotoCode: 'LOTO-CV-03',
      author: 'Rustam aka (25 yil)',
      citation: 'Rustam aka tajribasi + Yöriqnoma 4.2-band',
      steps: [
        'Asosiy elektr şitidan konveyer tokini töliq öçiring.',
        'Şaxsiy LOTO qulfi va «YOQILMASIN!» belgisini osing.',
        '«Pusk» tugmasi orqali nol energiyani tekşiring.',
        'Majburiy ŞHV kiyib, ta’mir zonasini belgilang.',
      ],
      ppe: ['Kaska', 'Közoynak', 'Dielektrik qölqop', 'Etik'],
    },
  ];
}

const INITIAL_HEATMAP: HeatmapCell[] = [
  { key: 'loto', labelUz: 'LOTO qulfi', labelRu: 'Замок LOTO', score: 88 },
  { key: 'estop', labelUz: 'Avariya töxtatiş', labelRu: 'Аварийный стоп', score: 74 },
  { key: 'evac', labelUz: 'Evakuatsiya', labelRu: 'Эвакуация', score: 66 },
  { key: 'smoke', labelUz: 'Tutun / Yonğin', labelRu: 'Дым / Пожар', score: 62 },
  { key: 'roller', labelUz: 'Rolik diagnostikasi', labelRu: 'Диагностика ролика', score: 54 },
];

const COPY = {
  uz: {
    kicker: 'TELEGRAM MINI APP · REAL VAQT AI-TRENAJYOR',
    title: 'Telegram Bot — @xavfsiz_ustoz_bot',
    subtitle:
      'Ustaning 25 yillik tajribasini ovozli xabardan kartoçkaga aylantiring, stajyorga aniq manba bilan javob bering va gallyutsinatsiyasiz avariya treningini ötkazing.',
    botStatus: 'AI-trenajyor • onlayn',
    openTelegram: 'Telegramda Oçiş (Mini App)',
    scanHint: 'Telefoningiz kamerasi bilan skanerlang yoki tugmani bosing',
    resetChat: 'Qayta boşlaş',
    kbTitle: 'Jonli Bilimlar Bazasi',
    kbCardsLabel: 'kartoçka',
    heatmapTitle: 'Bilim Xaritasi (Sardor · 1-sex)',
    heatmapSub: '3-rejim va tasdiqlangan kartoçkalar bilan jonli yangilanadi',
    confirmCard: 'Bazaga Saqlaş (Tasdiqlaş)',
    confirmedCard: 'Bazaga saqlandi ✓',
    watchVideo: 'Ustaning videosini köriş',
    videoModalTitle: 'Rustam aka · 3-konveyer LOTO video-yöriqnomasi',
    videoModalClose: 'Yopiş',
    masterJoined: 'Rustam aka (Navbatçi usta · 1-sex)',
    addEdgeCard: 'Bazaga Saqlaş (Yangi kartoçka)',
    edgeCardSaved: 'Bazaga saqlandi',
    typing: 'AI-trenajyor yozmoqda...',
    inputPlaceholder: 'Savolingizni yoki tajribangizni yozing...',
    sendAria: 'Xabar yuboriş',
    voiceAria: 'Ovozli şablonni yuboriş',
    verdictCorrect: 'Töğri',
    verdictPartial: 'Qisman töğri',
    verdictWrong: 'Xato',
    quickChips: [
      {
        label: 'Konveyer ta’mirini nimadan boşlay?',
        targetMode: 'trainee' as BotMode,
        text: 'Konveyer ta’mirini nimadan boşlay?',
        isVoice: false,
      },
      {
        label: 'Rolik ostidan tutun çiqyapti',
        targetMode: 'emergency' as BotMode,
        text: 'Avariya trosini tortib konveyerni töxtataman, 2 işçini xavfsiz joyga çiqarib dispetçerga xabar beraman.',
        isVoice: false,
      },
      {
        label: 'Yangi tajriba qöşiş',
        targetMode: 'master' as BotMode,
        text: '3-konveyer ta’miridan oldin avval tokni öçiraman, şaxsiy qulf va «Yoqilmasin» belgisini osaman, keyin pusk tugmasini bosib nol energiyani tekşiraman.',
        isVoice: true,
        duration: '0:24',
      },
    ],
    modes: [
      {
        id: 'master' as BotMode,
        short: '1. Usta',
        roleTitle: 'Rustam aka — 25 yil tajriba',
        placeholder: 'Ovozli xabar matnini yozing yoki pastdagi şablonni bosing...',
        welcome:
          'Assalomu alaykum, Rustam aka! 🎤 Ovozli xabar yoki matn yuboring — men uni avtomatik ravishda rasmiy xavfsizlik kartoçkasiga aylantiraman.',
        presets: [
          {
            isVoice: true,
            duration: '0:24',
            text: '3-konveyer ta’miridan oldin avval tokni öçiraman, şaxsiy qulf va «Yoqilmasin» belgisini osaman, keyin pusk tugmasini bosib nol energiyani tekşiraman.',
          },
          {
            isVoice: true,
            duration: '0:19',
            text: 'SMD-110 jağli maydalagiçda ruda tiqilib qolsa, rubilnikni öçirib maxovik töliq töxtaşini kutaman, LOTO qulfini osib faqat uzun lom bilan tozalayman.',
          },
        ],
      },
      {
        id: 'trainee' as BotMode,
        short: '2. Stajyor',
        roleTitle: 'Sardor — 2-hafta stajyor',
        placeholder: 'Stanok oldidagi savolingizni yozing...',
        welcome:
          'Salom, Sardor! Stanok oldida qanday yordam kerak? Faqat tasdiqlangan kartoçkalar va ustalar tajribasi asosida javob beraman.',
        presets: [
          {
            isVoice: false,
            text: 'Konveyer ta’mirini boşlayman. Nimadan boşlay?',
          },
          {
            isVoice: false,
            text: 'SMD-110 maydalagiçni işga tuşirişdan oldin nimalarni tekşiray?',
          },
        ],
      },
      {
        id: 'emergency' as BotMode,
        short: '3. Avariya',
        roleTitle: 'Avariya Simulyatsiyasi',
        placeholder: 'Harakatlaringizni ketma-ket yozing...',
        scenario: 'Simulyatsiya: rolik ostidan tutun çiqyapti, atrofda 2 işçi. Nima qilasiz?',
        welcome:
          '🚨 Simulyatsiya: rolik ostidan tutun çiqyapti, atrofda 2 işçi. Nima qilasiz?',
        presets: [
          {
            isVoice: false,
            text: 'Avariya trosini tortib konveyerni töxtataman, 2 işçini xavfsiz joyga çiqarib dispetçerga xabar beraman.',
          },
          {
            isVoice: false,
            text: 'Avariya trosi bilan töxtatib rubilnikni öçiraman, LOTO qulfini osaman, 2 işçini evakuatsiya qilib dispetçerga xabar beraman va kukunli öt öçirgiçni tayyorlayman.',
          },
        ],
      },
      {
        id: 'escalation' as BotMode,
        short: '4. Usta Onlayn',
        roleTitle: 'Zero Hallucination · Jonli Usta',
        placeholder: 'Bazada yöq nostandart savol yozing...',
        welcome:
          'Zero Hallucination rejimi faol: agar savol tasdiqlangan bazada bölmasa, bot özidan töqimaydi va darhol navbatçi ustani ulaydi.',
        presets: [
          {
            isVoice: false,
            text: 'Rolik ğiçirlayapti, nima qilay?',
          },
        ],
      },
    ],
    zeroHallucinationReply:
      'Bazada topilmadi — özimdan töqimayman. Navbatçi usta Rustam akani çaqiryapman!',
    escalationConnecting: 'Navbatçi usta Rustam aka (1-sex) ulanmoqda...',
    escalationMasterReply:
      'Salom Sardor! Rolik ğiçirlaşi podşipnik qizişi yoki quruq işqalaniş belgisi. Yöriqnomaga köra: 1) Konveyerga qöl tekkizmang va masofadan harorat/tutunni kuzating; 2) Smena ustasiga xabar bering; 3) Rejali töxtatişda LOTO osib podşipnikni moylaş yoki rolikni almaştiriş kerak.',
    escalationNewCard: {
      title: 'Ğiçirlayotgan rolik diagnostikasi va xavfsiz töxtatiş',
      equipment: 'Tasmali konveyer rolik tayançi',
      lotoCode: 'LOTO-CV-03',
      citation: 'Rustam aka jonli tasdiği · Yöriqnoma 5.6-band',
      steps: [
        'Işlayotgan rolikka qöl yoki asbob tekkizmang — masofadan qiziş/tutunni kuzating.',
        'Smena ustasi va dispetçerga rolik raqamini darhol xabar qiling.',
        'Töxtatiş va LOTO qulfi osilgandan söng podşipnikni tekşiring yoki almaştiring.',
      ],
      ppe: ['Kaska', 'Himoya közoynagi', 'Quloqçin', 'Qölqop'],
    },
    gradeCorrectLabel: 'töğri',
    passedLabel: 'Bajarildi',
    missedLabel: 'Qolib ketdi',
  },
  ru: {
    kicker: 'TELEGRAM MINI APP · AI-ТРЕНАЖЁР В РЕАЛЬНОМ ВРЕМЕНИ',
    title: 'Telegram Bot — @xavfsiz_ustoz_bot',
    subtitle:
      'Превращайте 25-летний опыт мастера из голосового сообщения в карточку ТБ, отвечайте стажёру со ссылками на нормы и проводите аварийные тренировки без галлюцинаций.',
    botStatus: 'AI-тренажёр • онлайн',
    openTelegram: 'Открыть в Telegram (Mini App)',
    scanHint: 'Отсканируйте камерой телефона или нажмите кнопку',
    resetChat: 'Сбросить',
    kbTitle: 'Живая база знаний',
    kbCardsLabel: 'карточек',
    heatmapTitle: 'Карта знаний (Сардор · Цех №1)',
    heatmapSub: 'Обновляется в реальном времени после режима №3 и новых карточек',
    confirmCard: 'Сохранить в базу (Подтвердить)',
    confirmedCard: 'Сохранено в базу ✓',
    watchVideo: 'Смотреть видео мастера',
    videoModalTitle: 'Рустам ака · Видеоинструкция LOTO для конвейера №3',
    videoModalClose: 'Закрыть',
    masterJoined: 'Рустам ака (Дежурный мастер · Цех №1)',
    addEdgeCard: 'Сохранить в базу (Новая карточка)',
    edgeCardSaved: 'Сохранено в базу',
    typing: 'AI-тренажёр печатает...',
    inputPlaceholder: 'Напишите ваш вопрос или опыт...',
    sendAria: 'Отправить сообщение',
    voiceAria: 'Отправить голосовой шаблон',
    verdictCorrect: 'Верно',
    verdictPartial: 'Частично верно',
    verdictWrong: 'Ошибка',
    quickChips: [
      {
        label: 'С чего начать ремонт конвейера?',
        targetMode: 'trainee' as BotMode,
        text: 'Начинаю ремонт конвейера. С чего начать?',
        isVoice: false,
      },
      {
        label: 'Из-под ролика идёт дым',
        targetMode: 'emergency' as BotMode,
        text: 'Дёрну аварийный трос, остановлю конвейер, выведу 2 рабочих в безопасную зону и сообщу диспетчеру.',
        isVoice: false,
      },
      {
        label: 'Добавить новый опыт',
        targetMode: 'master' as BotMode,
        text: 'Перед ремонтом 3-го конвейера сначала отключаю питание, вешаю личный замок и бирку «Не включать», затем кнопкой пуск проверяю нулевую энергию.',
        isVoice: true,
        duration: '0:24',
      },
    ],
    modes: [
      {
        id: 'master' as BotMode,
        short: '1. Мастер',
        roleTitle: 'Рустам ака — 25 лет опыта',
        placeholder: 'Введите текст голосового или нажмите шаблон ниже...',
        welcome:
          'Здравствуйте, Рустам ака! 🎤 Отправьте голосовое или текстовое сообщение — я автоматически оформлю его в официальную карточку безопасности.',
        presets: [
          {
            isVoice: true,
            duration: '0:24',
            text: 'Перед ремонтом 3-го конвейера сначала отключаю питание, вешаю личный замок и бирку «Не включать», затем кнопкой пуск проверяю нулевую энергию.',
          },
          {
            isVoice: true,
            duration: '0:19',
            text: 'Если в щековой дробилке СМД-110 застряла руда, отключаю рубильник, жду полной остановки маховика, вешаю замок LOTO и расклиниваю только длинным ломом.',
          },
        ],
      },
      {
        id: 'trainee' as BotMode,
        short: '2. Стажёр',
        roleTitle: 'Сардор — 2-я неделя',
        placeholder: 'Задайте вопрос прямо у станка...',
        welcome:
          'Привет, Сардор! Чем помочь у станка? Отвечаю строго по утверждённым карточкам и опыту мастеров.',
        presets: [
          {
            isVoice: false,
            text: 'Начинаю ремонт конвейера. С чего начать?',
          },
          {
            isVoice: false,
            text: 'Что проверить перед запуском дробилки СМД-110?',
          },
        ],
      },
      {
        id: 'emergency' as BotMode,
        short: '3. Авария',
        roleTitle: 'Аварийная симуляция',
        placeholder: 'Опишите ваши действия по шагам...',
        scenario: 'Симуляция: из-под ролика идёт дым, рядом 2 рабочих. Ваши действия?',
        welcome:
          '🚨 Симуляция: из-под ролика идёт дым, рядом 2 рабочих. Ваши действия?',
        presets: [
          {
            isVoice: false,
            text: 'Дёрну аварийный трос, остановлю конвейер, выведу 2 рабочих в безопасную зону и сообщу диспетчеру.',
          },
          {
            isVoice: false,
            text: 'Остановлю аварийным тросом и отключу рубильник, повешу замок LOTO, эвакуирую 2 рабочих, доложу диспетчеру и подготовлю порошковый огнетушитель.',
          },
        ],
      },
      {
        id: 'escalation' as BotMode,
        short: '4. Мастер Онлайн',
        roleTitle: 'Zero Hallucination · Живой мастер',
        placeholder: 'Задайте нестандартный вопрос...',
        welcome:
          'Режим Zero Hallucination активен: если ответа нет в базе, бот не выдумывает и мгновенно вызывает дежурного мастера.',
        presets: [
          {
            isVoice: false,
            text: 'Скрипит ролик, что делать?',
          },
        ],
      },
    ],
    zeroHallucinationReply:
      'В базе не найдено — от себя не придумываю. Вызываю дежурного мастера Рустам ака!',
    escalationConnecting: 'Подключаем дежурного мастера Рустам ака (Цех №1)...',
    escalationMasterReply:
      'Привет, Сардор! Скрип ролика — признак перегрева подшипника или сухого трения. 1) Не прикасайся к работающему ролику, контролируй нагрев/дым на расстоянии; 2) Сообщи мастеру смены номер ролика; 3) На плановой остановке с замком LOTO осмотри или замени ролик.',
    escalationNewCard: {
      title: 'Диагностика скрипящего ролика и безопасная остановка',
      equipment: 'Роликоопора ленточного конвейера',
      lotoCode: 'LOTO-CV-03',
      citation: 'Живой ответ Рустам ака · Инструкция п. 5.6',
      steps: [
        'Не касаться работающего ролика — наблюдать за нагревом и дымом с безопасной дистанции.',
        'Немедленно сообщить мастеру смены и диспетчеру номер узла.',
        'После остановки и установки замка LOTO проверить подшипник или заменить ролик.',
      ],
      ppe: ['Каска', 'Защитные очки', 'Наушники', 'Перчатки'],
    },
    gradeCorrectLabel: 'верно',
    passedLabel: 'Выполнено',
    missedLabel: 'Пропущено',
  },
} as const;

export function TelegramBotModule({
  lang,
  onCardConfirmed,
  onEmergencyGraded,
}: TelegramBotModuleProps) {
  const c = COPY[lang];
  const [mode, setMode] = useState<BotMode>('trainee');
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [cards, setCards] = useState<KnowledgeCard[]>(() => getInitialCards(lang));
  const [nextCardNum, setNextCardNum] = useState<number>(15);
  const [heatmap, setHeatmap] = useState<HeatmapCell[]>(INITIAL_HEATMAP);
  const [input, setInput] = useState('');
  const [typingByMode, setTypingByMode] = useState<Record<BotMode, boolean>>({
    master: false,
    trainee: false,
    emergency: false,
    escalation: false,
  });
  const [videoModalOpen, setVideoModalOpen] = useState(false);
  const [videoUseDrive, setVideoUseDrive] = useState(false);
  const isTyping = typingByMode[mode];

  const [chats, setChats] = useState<Record<BotMode, TgMessage[]>>(() => ({
    master: [
      {
        id: 'init_master',
        sender: 'bot',
        timestamp: nowTime(),
        text: COPY[lang].modes[0].welcome,
      },
    ],
    trainee: [
      {
        id: 'init_trainee',
        sender: 'bot',
        timestamp: nowTime(),
        text: COPY[lang].modes[1].welcome,
      },
    ],
    emergency: [
      {
        id: 'init_emergency',
        sender: 'bot',
        timestamp: nowTime(),
        text: COPY[lang].modes[2].welcome,
        tone: 'alert',
      },
    ],
    escalation: [
      {
        id: 'init_escalation',
        sender: 'bot',
        timestamp: nowTime(),
        text: COPY[lang].modes[3].welcome,
      },
    ],
  }));

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const timersRef = useRef<number[]>([]);

  // Generate real scannable QR code pointing to https://t.me/xavfsiz_ustoz_kraken_bot
  useEffect(() => {
    let active = true;
    QRCode.toDataURL(TELEGRAM_BOT_URL, {
      width: 220,
      margin: 1,
      color: { dark: '#0B1120', light: '#FFFFFF' },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  // Cleanup any simulated master-escalation timers
  useEffect(() => {
    return () => {
      timersRef.current.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  // Auto-scroll chat to bottom
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [chats, mode, isTyping]);

  // Keep initial welcome bubbles localized when switching language (without wiping user messages)
  useEffect(() => {
    setChats((prev) => ({
      master: prev.master.map((m) =>
        m.id === 'init_master' ? { ...m, text: COPY[lang].modes[0].welcome } : m
      ),
      trainee: prev.trainee.map((m) =>
        m.id === 'init_trainee' ? { ...m, text: COPY[lang].modes[1].welcome } : m
      ),
      emergency: prev.emergency.map((m) =>
        m.id === 'init_emergency' ? { ...m, text: COPY[lang].modes[2].welcome } : m
      ),
      escalation: prev.escalation.map((m) =>
        m.id === 'init_escalation' ? { ...m, text: COPY[lang].modes[3].welcome } : m
      ),
    }));
  }, [lang]);

  const activeModeMeta = c.modes.find((m) => m.id === mode) || c.modes[0];
  const currentMessages = chats[mode];

  const appendMessage = (targetMode: BotMode, msg: TgMessage) => {
    setChats((prev) => ({
      ...prev,
      [targetMode]: [...prev[targetMode], msg],
    }));
  };

  const buildHistory = (targetMode: BotMode): TelegramChatTurn[] =>
    chats[targetMode]
      .filter((m) => !m.id.startsWith('init_'))
      .slice(-10)
      .map((m) => ({
        role: m.sender === 'user' ? 'user' : 'assistant',
        text: m.text,
      }));

  const handleResetCurrentMode = () => {
    const meta = c.modes.find((m) => m.id === mode) || c.modes[0];
    setTypingByMode((prev) => ({ ...prev, [mode]: false }));
    setChats((prev) => ({
      ...prev,
      [mode]: [
        {
          id: `init_${mode}`,
          sender: 'bot',
          timestamp: nowTime(),
          text: meta.welcome,
          tone: mode === 'emergency' ? 'alert' : 'normal',
        },
      ],
    }));
    setInput('');
    inputRef.current?.focus();
  };

  const handleSend = async (
    overrideText?: string,
    opts?: { isVoice?: boolean; duration?: string; forceMode?: BotMode }
  ) => {
    const targetMode = opts?.forceMode ?? mode;
    if (opts?.forceMode && opts.forceMode !== mode) {
      setMode(opts.forceMode);
    }

    const text = (overrideText ?? input).trim();
    if (!text || typingByMode[targetMode]) return;

    const history = buildHistory(targetMode);
    const hasEscalatedBefore = chats.escalation.some((m) => m.sender === 'master');

    const userMsg: TgMessage = {
      id: `u_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      sender: 'user',
      timestamp: nowTime(),
      text,
      isVoice: opts?.isVoice,
      voiceDuration: opts?.duration,
    };

    appendMessage(targetMode, userMsg);
    if (overrideText === undefined) {
      setInput('');
    }
    setTypingByMode((prev) => ({ ...prev, [targetMode]: true }));

    try {
      if (targetMode === 'master') {
        const structured = await structureKnowledgeCardWithGemini(text, lang, history);
        const cardNum = nextCardNum;
        setNextCardNum((n) => n + 1);
        appendMessage('master', {
          id: `b_${Date.now()}`,
          sender: 'bot',
          timestamp: nowTime(),
          text:
            lang === 'uz'
              ? 'Tajribangiz rasmiy xavfsizlik kartoçkasiga aylantirildi. Tekşirib bazaga saqlang:'
              : 'Ваш опыт оформлен в официальную карточку ТБ. Проверьте и сохраните в базу:',
          draftCard: {
            number: cardNum,
            data: structured,
            confirmed: false,
          },
        });
      } else if (targetMode === 'trainee') {
        const reply = await answerTraineeWithGemini(
          text,
          lang,
          cards.map((k) => ({
            number: k.number,
            title: k.title,
            author: k.author,
            citation: k.citation,
            steps: k.steps,
          })),
          history
        );
        appendMessage('trainee', {
          id: `b_${Date.now()}`,
          sender: 'bot',
          timestamp: nowTime(),
          text: reply.intro,
          traineeSteps: {
            steps: reply.steps,
            citation: reply.citation,
            showVideoBtn: true,
          },
        });
      } else if (targetMode === 'emergency') {
        const scenario = COPY[lang].modes[2].scenario;
        const grade = await gradeEmergencyWithGemini(text, lang, scenario, history);
        appendMessage('emergency', {
          id: `b_${Date.now()}`,
          sender: 'bot',
          timestamp: nowTime(),
          text: grade.summary,
          emergencyGrade: grade,
        });

        setHeatmap((prev) =>
          prev.map((cell) => {
            if (cell.key === 'estop') {
              const delta = grade.score >= 1 ? 10 : -8;
              return { ...cell, score: Math.max(20, Math.min(100, cell.score + delta)) };
            }
            if (cell.key === 'evac') {
              const delta = grade.score >= 2 ? 12 : -6;
              return { ...cell, score: Math.max(20, Math.min(100, cell.score + delta)) };
            }
            if (cell.key === 'smoke') {
              const delta = grade.score === 3 ? 16 : grade.score === 2 ? 6 : -10;
              return { ...cell, score: Math.max(20, Math.min(100, cell.score + delta)) };
            }
            if (cell.key === 'loto' && grade.score === 3) {
              return { ...cell, score: Math.min(100, cell.score + 5) };
            }
            return cell;
          })
        );
        onEmergencyGraded(grade.score, grade.maxScore);
      } else if (targetMode === 'escalation') {
        const escMsgId = `esc_${Date.now()}`;
        if (!hasEscalatedBefore) {
          appendMessage('escalation', {
            id: escMsgId,
            sender: 'bot',
            timestamp: nowTime(),
            tone: 'warning',
            text: c.zeroHallucinationReply,
            escalationCard: {
              waiting: true,
              resolved: false,
            },
          });
        }

        const masterReply = await askMasterOnlineWithGemini(text, lang, history);

        const commitMasterReply = () => {
          setChats((prev) => ({
            ...prev,
            escalation: [
              ...prev.escalation.map((m) =>
                m.id === escMsgId && m.escalationCard
                  ? {
                      ...m,
                      escalationCard: { ...m.escalationCard, waiting: false, resolved: true },
                    }
                  : m
              ),
              {
                id: `m_${Date.now()}`,
                sender: 'master',
                senderLabel: COPY[lang].masterJoined,
                timestamp: nowTime(),
                tone: 'master',
                text: masterReply.reply,
                escalationCard: {
                  waiting: false,
                  resolved: true,
                  dynamicCard: {
                    cardTitle: masterReply.cardTitle,
                    steps: masterReply.steps,
                    citation: masterReply.citation,
                  },
                },
              },
            ],
          }));
        };

        if (!hasEscalatedBefore) {
          await new Promise<void>((resolve) => {
            const id = window.setTimeout(() => {
              commitMasterReply();
              resolve();
            }, 650);
            timersRef.current.push(id);
          });
        } else {
          commitMasterReply();
        }
      }
    } catch {
      appendMessage(targetMode, {
        id: `b_err_${Date.now()}`,
        sender: 'bot',
        timestamp: nowTime(),
        text:
          lang === 'uz'
            ? 'Xavfsizlik qoidasi: har qanday ta’mirlaşdan oldin elektr tokini öçiring, LOTO qulfini osing va nol energiyani tekşiring (Yöriqnoma 4.2-band).'
            : 'Правило ТБ: перед любыми работами отключите питание, установите замок LOTO и проверьте нулевую энергию (Инструкция п. 4.2).',
      });
    } finally {
      setTypingByMode((prev) => ({ ...prev, [targetMode]: false }));
      window.requestAnimationFrame(() => inputRef.current?.focus());
    }
  };

  const handleConfirmDraftCard = (msgId: string) => {
    const targetMsg = chats.master.find((m) => m.id === msgId);
    if (!targetMsg?.draftCard || targetMsg.draftCard.confirmed) return;

    const { number, data } = targetMsg.draftCard;
    const newCard: KnowledgeCard = {
      id: `kc_${number}_${Date.now()}`,
      number,
      title: data.title,
      equipment: data.equipment,
      lotoCode: data.lotoCode,
      author: lang === 'uz' ? 'Rustam aka (25 yil)' : 'Рустам ака (25 лет)',
      citation: data.citation,
      steps: data.steps,
      ppe: data.ppe,
      isNew: true,
    };

    setCards((prev) => [newCard, ...prev]);
    setChats((prev) => ({
      ...prev,
      master: prev.master.map((m) =>
        m.id === msgId && m.draftCard
          ? { ...m, draftCard: { ...m.draftCard, confirmed: true } }
          : m
      ),
    }));
    setHeatmap((prev) =>
      prev.map((cell) =>
        cell.key === 'loto' ? { ...cell, score: Math.min(100, cell.score + 4) } : cell
      )
    );
    onCardConfirmed(number, data.title);
  };

  const handleSaveEscalationCard = (msgId: string) => {
    const targetMsg = chats.escalation.find((m) => m.id === msgId);
    if (targetMsg?.escalationCard?.savedCardNumber) return;

    const cardNum = nextCardNum;
    setNextCardNum((n) => n + 1);
    const dyn = targetMsg?.escalationCard?.dynamicCard;
    const tpl = c.escalationNewCard;

    const newCard: KnowledgeCard = {
      id: `kc_esc_${cardNum}_${Date.now()}`,
      number: cardNum,
      title: dyn?.cardTitle || tpl.title,
      equipment: tpl.equipment,
      lotoCode: tpl.lotoCode,
      author: lang === 'uz' ? 'Rustam aka (Jonli javob)' : 'Рустам ака (Живой ответ)',
      citation: dyn?.citation || tpl.citation,
      steps: dyn?.steps && dyn.steps.length > 0 ? dyn.steps : [...tpl.steps],
      ppe: [...tpl.ppe],
      isNew: true,
    };

    setCards((prev) => [newCard, ...prev]);
    setChats((prev) => ({
      ...prev,
      escalation: prev.escalation.map((m) =>
        m.id === msgId && m.escalationCard
          ? { ...m, escalationCard: { ...m.escalationCard, savedCardNumber: cardNum } }
          : m
      ),
    }));
    setHeatmap((prev) =>
      prev.map((cell) =>
        cell.key === 'roller' ? { ...cell, score: Math.min(100, cell.score + 24) } : cell
      )
    );
    onCardConfirmed(cardNum, tpl.title);
  };

  const modeIcons: Record<BotMode, typeof HardHat> = {
    master: HardHat,
    trainee: UserCheck,
    emergency: Flame,
    escalation: PhoneCall,
  };

  return (
    <section aria-labelledby="telegram-module-heading" className="space-y-7">
      {/* Page Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 border-b border-slate-200 dark:border-slate-800 pb-6">
        <div className="space-y-1.5">
          <p className="text-xs font-mono text-[#2AABEE] tracking-wide font-semibold">
            {c.kicker}
          </p>
          <h1
            id="telegram-module-heading"
            className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-50"
          >
            {c.title}
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-2xl">
            {c.subtitle}
          </p>
        </div>

        <a
          href={TELEGRAM_BOT_URL}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={c.openTelegram}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#2AABEE] hover:bg-[#229ED9] text-white text-sm font-semibold transition-colors whitespace-nowrap shrink-0 shadow-sm"
        >
          <Send className="w-4 h-4" />
          <span>{c.openTelegram}</span>
          <ExternalLink className="w-3.5 h-3.5 opacity-90" />
        </a>
      </div>

      {/* Main 2-Column Interactive Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(360px,460px)_1fr] gap-6 items-start">
        {/* LEFT COLUMN: AUTHENTIC TELEGRAM MOBILE UI FRAME */}
        <div className="rounded-[28px] p-2 bg-slate-200/90 dark:bg-slate-800/90 border border-slate-300 dark:border-slate-700 shadow-xl dark:shadow-[0_24px_60px_-20px_rgba(0,0,0,0.85)]">
          <div className="rounded-[22px] overflow-hidden bg-[#E7EBF0] dark:bg-[#0E1621] flex flex-col h-[690px] sm:h-[720px] border border-slate-300/60 dark:border-slate-900">
            {/* Role Switcher Bar at top of Telegram phone screen */}
            <div
              role="tablist"
              aria-label="Telegram Bot workflows"
              className="grid grid-cols-4 gap-1 p-1.5 bg-slate-100 dark:bg-[#17212B] border-b border-slate-200 dark:border-slate-800"
            >
              {c.modes.map((m) => {
                const Icon = modeIcons[m.id];
                const active = mode === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setMode(m.id)}
                    className={`flex flex-col items-center justify-center gap-0.5 py-1.5 px-1 rounded-lg text-[10px] font-semibold leading-tight transition-colors cursor-pointer ${
                      active
                        ? m.id === 'emergency'
                          ? 'bg-rose-500 text-white'
                          : m.id === 'escalation'
                          ? 'bg-amber-500 text-slate-950'
                          : 'bg-[#2AABEE] text-white'
                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200/70 dark:hover:bg-slate-800'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate max-w-full">{m.short}</span>
                  </button>
                );
              })}
            </div>

            {/* Authentic Telegram Chat Header */}
            <div className="px-3.5 py-2.5 bg-white dark:bg-[#17212B] border-b border-slate-200 dark:border-slate-800/90 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="h-9 w-9 rounded-full bg-[#0B1120] ring-2 ring-[#2AABEE]/40 flex items-center justify-center shrink-0">
                  <BrandLogo size={24} />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1">
                    <span className="text-xs sm:text-[13px] font-bold text-slate-900 dark:text-slate-50 truncate">
                      @xavfsiz_ustoz_bot
                    </span>
                    <BadgeCheck className="w-3.5 h-3.5 text-[#2AABEE] shrink-0" />
                  </div>
                  <p className="text-[11px] text-[#2AABEE] dark:text-[#64B5F6] truncate">
                    {isTyping ? c.typing : c.botStatus}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleResetCurrentMode}
                title={c.resetChat}
                aria-label={c.resetChat}
                className="p-1.5 rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-800 dark:hover:text-slate-100 transition-colors cursor-pointer shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Active Role Context Pill */}
            <div className="px-3 py-1.5 bg-slate-200/70 dark:bg-[#0B121B]/80 border-b border-slate-300/60 dark:border-slate-800/60 text-center">
              <span className="text-[10px] font-mono font-semibold text-slate-700 dark:text-slate-300">
                {activeModeMeta.roleTitle}
              </span>
            </div>

            {/* Scrollable Telegram Message Stream */}
            <div
              ref={scrollRef}
              className="flex-1 overflow-y-auto px-3 py-3.5 space-y-2.5"
            >
              {currentMessages.map((msg) => {
                const isUser = msg.sender === 'user';
                const isMaster = msg.sender === 'master';

                return (
                  <div
                    key={msg.id}
                    className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
                  >
                    <div
                      className={`max-w-[90%] rounded-2xl px-3.5 py-2.5 text-xs leading-relaxed shadow-xs ${
                        isUser
                          ? 'bg-[#EEFFDE] dark:bg-[#2B5278] text-slate-900 dark:text-slate-50 rounded-br-sm'
                          : isMaster
                          ? 'bg-emerald-50 dark:bg-[#142922] border border-emerald-300 dark:border-emerald-600/50 text-slate-900 dark:text-slate-100 rounded-bl-sm'
                          : msg.tone === 'alert'
                          ? 'bg-rose-50 dark:bg-[#2D151B] border border-rose-300 dark:border-rose-500/50 text-rose-950 dark:text-rose-100 rounded-bl-sm'
                          : msg.tone === 'warning'
                          ? 'bg-amber-50 dark:bg-[#2A2112] border border-amber-300 dark:border-amber-500/50 text-amber-950 dark:text-amber-100 rounded-bl-sm'
                          : 'bg-white dark:bg-[#182533] text-slate-900 dark:text-slate-100 rounded-bl-sm'
                      }`}
                    >
                      {msg.senderLabel && (
                        <p className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400 mb-1 flex items-center gap-1">
                          <HardHat className="w-3 h-3" />
                          <span>{msg.senderLabel}</span>
                        </p>
                      )}

                      {/* Authentic Telegram Voice-Note Waveform Visual */}
                      {msg.isVoice && (
                        <div className="flex items-center gap-2 mb-1.5 pb-1.5 border-b border-slate-900/10 dark:border-white/10">
                          <span className="h-6 w-6 rounded-full bg-[#2AABEE] text-white flex items-center justify-center shrink-0">
                            <Mic className="w-3 h-3" />
                          </span>
                          <div className="flex items-center gap-0.5 h-4 flex-1" aria-hidden="true">
                            {[40, 75, 55, 95, 65, 85, 45, 90, 60, 100, 70, 50, 80, 40, 65, 35].map(
                              (h, i) => (
                                <span
                                  key={i}
                                  className="w-1 rounded-full bg-[#2AABEE]/80 dark:bg-sky-300/80"
                                  style={{ height: `${h}%` }}
                                />
                              )
                            )}
                          </div>
                          <span className="text-[10px] font-mono tabular-nums opacity-75">
                            {msg.voiceDuration || '0:20'}
                          </span>
                        </div>
                      )}

                      <p className="whitespace-pre-wrap">{msg.text}</p>

                      {/* Mode 1: Structured Safety Knowledge Card Draft */}
                      {msg.draftCard && (
                        <div className="mt-2.5 rounded-xl bg-slate-50 dark:bg-[#0E1621] border border-amber-500/40 p-3 space-y-2 text-[11px]">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-mono font-bold text-amber-700 dark:text-amber-400">
                              Kartoçka #{msg.draftCard.number}
                            </span>
                            <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-700 dark:text-amber-300">
                              {msg.draftCard.data.lotoCode}
                            </span>
                          </div>
                          <p className="font-bold text-slate-900 dark:text-slate-50">
                            {msg.draftCard.data.title}
                          </p>
                          <p className="text-[10px] text-slate-500 dark:text-slate-400">
                            {msg.draftCard.data.equipment}
                          </p>
                          <ol className="list-decimal pl-4 space-y-1 text-slate-700 dark:text-slate-200">
                            {msg.draftCard.data.steps.map((st, idx) => (
                              <li key={idx}>{st}</li>
                            ))}
                          </ol>
                          {msg.draftCard.data.ppe.length > 0 && (
                            <div className="flex flex-wrap gap-1 pt-1">
                              {msg.draftCard.data.ppe.map((p) => (
                                <span
                                  key={p}
                                  className="px-1.5 py-0.5 rounded text-[10px] bg-white dark:bg-[#17212B] border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300"
                                >
                                  {p}
                                </span>
                              ))}
                            </div>
                          )}
                          <p className="font-mono text-[10px] text-[#2AABEE]">
                            {msg.draftCard.data.citation}
                          </p>
                          <button
                            type="button"
                            disabled={msg.draftCard.confirmed}
                            onClick={() => handleConfirmDraftCard(msg.id)}
                            className={`w-full mt-1 py-2 px-3 rounded-lg text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                              msg.draftCard.confirmed
                                ? 'bg-emerald-600/20 text-emerald-700 dark:text-emerald-300 border border-emerald-500/40 cursor-default'
                                : 'bg-emerald-600 hover:bg-emerald-500 text-white'
                            }`}
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>
                              {msg.draftCard.confirmed ? c.confirmedCard : c.confirmCard}
                            </span>
                          </button>
                        </div>
                      )}

                      {/* Mode 2: Trainee Grounded Steps + Master Video Button */}
                      {msg.traineeSteps && (
                        <div className="mt-2 space-y-2 text-[11px]">
                          <ol className="list-decimal pl-4 space-y-1 text-slate-800 dark:text-slate-100">
                            {msg.traineeSteps.steps.map((st, idx) => (
                              <li key={idx}>{st}</li>
                            ))}
                          </ol>
                          <p className="pt-1 border-t border-slate-200 dark:border-slate-700/70 font-mono text-[10px] text-amber-700 dark:text-amber-400">
                            📌 {msg.traineeSteps.citation}
                          </p>
                          {msg.traineeSteps.showVideoBtn && (
                            <button
                              type="button"
                              onClick={() => {
                                setVideoUseDrive(false);
                                setVideoModalOpen(true);
                              }}
                              className="w-full py-2 px-3 rounded-lg bg-[#2AABEE]/15 hover:bg-[#2AABEE] text-[#177EB4] dark:text-sky-300 hover:text-white border border-[#2AABEE]/35 text-[11px] font-semibold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                            >
                              <Play className="w-3.5 h-3.5 fill-current" />
                              <span>{c.watchVideo}</span>
                            </button>
                          )}
                        </div>
                      )}

                      {/* Mode 3: Emergency Drill Gemini Grade (Töğri / Xato + X/3) */}
                      {msg.emergencyGrade && (
                        <div className="mt-2.5 rounded-xl bg-slate-50 dark:bg-[#0E1621] border border-slate-200 dark:border-slate-700 p-2.5 space-y-2 text-[11px]">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-1.5">
                              <span
                                className={`font-mono font-extrabold text-[11px] px-2 py-0.5 rounded-md ${
                                  msg.emergencyGrade.score === 3
                                    ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                                    : msg.emergencyGrade.score === 2
                                    ? 'bg-amber-500/15 text-amber-700 dark:text-amber-300'
                                    : 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                                }`}
                              >
                                {msg.emergencyGrade.score === 3
                                  ? c.verdictCorrect
                                  : msg.emergencyGrade.score === 2
                                  ? c.verdictPartial
                                  : c.verdictWrong}{' '}
                                · {msg.emergencyGrade.score}/{msg.emergencyGrade.maxScore}
                              </span>
                            </div>
                            <span className="font-mono text-[10px] text-[#2AABEE]">
                              {msg.emergencyGrade.citation}
                            </span>
                          </div>

                          {msg.emergencyGrade.passedSteps.length > 0 && (
                            <div className="space-y-0.5">
                              {msg.emergencyGrade.passedSteps.map((s, i) => (
                                <p
                                  key={i}
                                  className="flex items-start gap-1.5 text-emerald-700 dark:text-emerald-300"
                                >
                                  <Check className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                                  <span>{s}</span>
                                </p>
                              ))}
                            </div>
                          )}

                          {msg.emergencyGrade.missedSteps.length > 0 && (
                            <div className="space-y-0.5">
                              {msg.emergencyGrade.missedSteps.map((s, i) => (
                                <p
                                  key={i}
                                  className="flex items-start gap-1.5 text-rose-700 dark:text-rose-300"
                                >
                                  <XCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                                  <span>{s}</span>
                                </p>
                              ))}
                            </div>
                          )}
                        </div>
                      )}

                      {/* Mode 4: Zero Hallucination Escalation Status / Add Card */}
                      {msg.escalationCard && msg.sender === 'bot' && (
                        <div className="mt-2 pt-2 border-t border-amber-500/30 flex items-center gap-1.5 text-[10px] font-mono text-amber-800 dark:text-amber-300">
                          {msg.escalationCard.waiting ? (
                            <>
                              <Loader2 className="w-3 h-3 animate-spin shrink-0" />
                              <span>{c.escalationConnecting}</span>
                            </>
                          ) : (
                            <>
                              <ShieldCheck className="w-3 h-3 text-emerald-600 dark:text-emerald-400 shrink-0" />
                              <span>
                                {lang === 'uz'
                                  ? 'Rustam aka çatga qöşildi ✓'
                                  : 'Рустам ака подключился ✓'}
                              </span>
                            </>
                          )}
                        </div>
                      )}

                      {msg.escalationCard && msg.sender === 'master' && (
                        <button
                          type="button"
                          disabled={Boolean(msg.escalationCard.savedCardNumber)}
                          onClick={() => handleSaveEscalationCard(msg.id)}
                          className={`w-full mt-2.5 py-2 px-3 rounded-lg text-[11px] font-bold inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer ${
                            msg.escalationCard.savedCardNumber
                              ? 'bg-emerald-600/20 text-emerald-800 dark:text-emerald-300 border border-emerald-500/40 cursor-default'
                              : 'bg-emerald-600 hover:bg-emerald-500 text-white'
                          }`}
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>
                            {msg.escalationCard.savedCardNumber
                              ? `${c.edgeCardSaved} (#${msg.escalationCard.savedCardNumber}) ✓`
                              : c.addEdgeCard}
                          </span>
                        </button>
                      )}

                      {/* Timestamp + Read Ticks */}
                      <div className="mt-1 flex items-center justify-end gap-1 text-[9.5px] font-mono opacity-60 tabular-nums">
                        <span>{msg.timestamp}</span>
                        {isUser && <CheckCheck className="w-3 h-3 text-[#2AABEE] dark:text-sky-300" />}
                      </div>
                    </div>
                  </div>
                );
              })}

              {isTyping && (
                <div className="flex items-start" role="status" aria-live="polite">
                  <div className="rounded-2xl rounded-bl-sm px-3.5 py-2.5 bg-white dark:bg-[#182533] text-slate-600 dark:text-slate-300 text-xs inline-flex items-center gap-2 shadow-xs">
                    <span className="inline-flex items-center gap-1" aria-hidden="true">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#2AABEE] animate-bounce [animation-delay:0ms]" />
                      <span className="h-1.5 w-1.5 rounded-full bg-[#2AABEE] animate-bounce [animation-delay:150ms]" />
                      <span className="h-1.5 w-1.5 rounded-full bg-[#2AABEE] animate-bounce [animation-delay:300ms]" />
                    </span>
                    <span className="text-[11px] font-medium">{c.typing}</span>
                  </div>
                </div>
              )}
            </div>

            {/* Quick Clickable Prompt Chips Right Above Input */}
            <div className="px-2.5 py-2 bg-white/90 dark:bg-[#131C26] border-t border-slate-200 dark:border-slate-800/80 flex items-center gap-1.5 overflow-x-auto">
              {c.quickChips.map((chip) => (
                <button
                  key={chip.label}
                  type="button"
                  onClick={() =>
                    handleSend(chip.text, {
                      isVoice: chip.isVoice,
                      duration: 'duration' in chip ? chip.duration : undefined,
                      forceMode: chip.targetMode,
                    })
                  }
                  className="px-2.5 py-1.5 rounded-full bg-slate-100 dark:bg-[#1B2735] hover:bg-[#2AABEE] border border-slate-200 dark:border-slate-700/80 hover:border-[#2AABEE] text-[11px] font-medium text-slate-700 dark:text-slate-200 hover:text-white whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                >
                  {chip.label}
                </button>
              ))}
              {mode === 'escalation' && (
                <button
                  type="button"
                  onClick={() => handleSend(activeModeMeta.presets[0].text)}
                  className="px-2.5 py-1.5 rounded-full bg-amber-500/15 hover:bg-amber-500 border border-amber-500/40 text-[11px] font-medium text-amber-800 dark:text-amber-300 hover:text-slate-950 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
                >
                  {activeModeMeta.presets[0].text}
                </button>
              )}
            </div>

            {/* Authentic Telegram Composer Bar (Never Freezes, Enter + Button Send) */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleSend();
              }}
              className="px-2.5 py-2 bg-white dark:bg-[#17212B] border-t border-slate-200 dark:border-slate-800 flex items-center gap-2"
            >
              <button
                type="button"
                onClick={() => {
                  const firstPreset = activeModeMeta.presets[0];
                  if (firstPreset) {
                    void handleSend(firstPreset.text, {
                      isVoice: firstPreset.isVoice,
                      duration: 'duration' in firstPreset ? firstPreset.duration : undefined,
                    });
                  }
                }}
                aria-label={c.voiceAria}
                title={c.voiceAria}
                className="p-2 rounded-full text-slate-500 dark:text-slate-400 hover:text-[#2AABEE] hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer shrink-0"
              >
                <Mic className="w-4 h-4" />
              </button>
              <input
                ref={inputRef}
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    void handleSend();
                  }
                }}
                placeholder={c.inputPlaceholder}
                aria-label={c.inputPlaceholder}
                autoComplete="off"
                className="flex-1 min-w-0 bg-slate-100/80 dark:bg-[#0E1621] rounded-full px-3.5 py-2 text-xs text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 border border-slate-200 dark:border-slate-800 focus:outline-none focus:border-[#2AABEE]"
              />
              <button
                type="submit"
                disabled={!input.trim() || isTyping}
                aria-label={c.sendAria}
                className="h-9 w-9 rounded-full bg-[#2AABEE] hover:bg-[#229ED9] disabled:opacity-40 text-white flex items-center justify-center transition-colors cursor-pointer shrink-0 shadow-xs"
              >
                {isTyping ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
              </button>
            </form>
          </div>
        </div>

        {/* RIGHT COLUMN: MINI APP QR + LIVE KNOWLEDGE BASE + BILIM XARITASI */}
        <div className="space-y-5">
          {/* 1. Telegram Mini App & Real Scannable QR Card */}
          <div className="rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-5 sm:p-6 flex flex-col sm:flex-row items-center gap-5">
            <div className="p-2.5 rounded-xl bg-white border border-slate-200 shrink-0 shadow-xs">
              {qrDataUrl ? (
                <img
                  src={qrDataUrl}
                  alt="QR code for https://t.me/xavfsiz_ustoz_kraken_bot"
                  width={120}
                  height={120}
                  className="h-[120px] w-[120px] block"
                />
              ) : (
                <div className="h-[120px] w-[120px] bg-slate-100 rounded flex items-center justify-center text-[10px] text-slate-400 font-mono">
                  QR
                </div>
              )}
            </div>

            <div className="space-y-3 text-center sm:text-left flex-1 min-w-0">
              <div className="space-y-1">
                <p className="text-[11px] font-mono font-semibold text-[#2AABEE]">
                  @xavfsiz_ustoz_kraken_bot
                </p>
                <h2 className="font-display text-lg font-bold text-slate-900 dark:text-slate-50">
                  {c.openTelegram}
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  {c.scanHint}
                </p>
              </div>
              <a
                href={TELEGRAM_BOT_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg bg-[#2AABEE] hover:bg-[#229ED9] text-white text-xs font-semibold transition-colors"
              >
                <Send className="w-3.5 h-3.5" />
                <span>t.me/xavfsiz_ustoz_kraken_bot</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>

          {/* 2. Live Bilim Xaritasi (Knowledge Heatmap) */}
          <div className="rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="space-y-0.5">
                <h2 className="text-sm font-bold text-slate-900 dark:text-slate-50 inline-flex items-center gap-2">
                  <ShieldAlert className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  <span>{c.heatmapTitle}</span>
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">{c.heatmapSub}</p>
              </div>
              <span className="font-mono text-xs font-bold tabular-nums text-amber-600 dark:text-amber-400">
                {Math.round(heatmap.reduce((a, b) => a + b.score, 0) / heatmap.length)}%
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-5 gap-2.5">
              {heatmap.map((cell) => {
                const tone =
                  cell.score >= 80
                    ? 'bg-emerald-50 dark:bg-emerald-500/15 border-emerald-300 dark:border-emerald-500/40 text-emerald-800 dark:text-emerald-300'
                    : cell.score >= 65
                    ? 'bg-amber-50 dark:bg-amber-500/15 border-amber-300 dark:border-amber-500/40 text-amber-800 dark:text-amber-300'
                    : 'bg-rose-50 dark:bg-rose-500/15 border-rose-300 dark:border-rose-500/40 text-rose-800 dark:text-rose-300';
                return (
                  <div
                    key={cell.key}
                    className={`rounded-xl border p-3 flex flex-col justify-between gap-1.5 transition-colors ${tone}`}
                  >
                    <span className="font-mono text-lg font-extrabold tabular-nums">
                      {cell.score}%
                    </span>
                    <span className="text-[11px] font-medium leading-tight">
                      {lang === 'uz' ? cell.labelUz : cell.labelRu}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 3. Live Knowledge Base (Approved Safety Cards) */}
          <div className="rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-slate-900 dark:text-slate-50 inline-flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                <span>{c.kbTitle}</span>
              </h2>
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-mono font-semibold tabular-nums bg-emerald-50 dark:bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-500/35">
                {cards.length} {c.kbCardsLabel}
              </span>
            </div>

            <div className="space-y-2.5 max-h-[300px] overflow-y-auto pr-1">
              {cards.map((card) => (
                <article
                  key={card.id}
                  className={`rounded-xl p-3.5 border text-xs space-y-1.5 transition-colors ${
                    card.isNew
                      ? 'bg-emerald-50/70 dark:bg-emerald-500/[0.08] border-emerald-400 dark:border-emerald-500/50'
                      : 'bg-slate-50 dark:bg-[#0B1120] border-slate-200 dark:border-slate-800'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono font-bold text-amber-700 dark:text-amber-400">
                      #{card.number} · {card.lotoCode}
                    </span>
                    <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
                      {card.author}
                    </span>
                  </div>
                  <h3 className="font-semibold text-slate-900 dark:text-slate-100">
                    {card.title}
                  </h3>
                  <p className="text-[11px] font-mono text-[#2AABEE]">{card.citation}</p>
                </article>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Inline Video Preview Modal ("Ustaning videosini köriş") */}
      {videoModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={c.videoModalTitle}
          className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setVideoModalOpen(false)}
        >
          <div
            className="w-full max-w-2xl rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-700 overflow-hidden shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 min-w-0">
                <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />
                <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                  {c.videoModalTitle}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setVideoModalOpen(false)}
                aria-label={c.videoModalClose}
                className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="aspect-video w-full bg-slate-950">
              {videoUseDrive ? (
                <iframe
                  src={DRIVE_PREVIEW_URL}
                  title={c.videoModalTitle}
                  allow="autoplay; fullscreen"
                  allowFullScreen
                  className="w-full h-full border-0"
                />
              ) : (
                <video
                  src="/demo.mp4"
                  autoPlay
                  controls
                  playsInline
                  onError={() => setVideoUseDrive(true)}
                  className="w-full h-full object-contain bg-black"
                />
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
