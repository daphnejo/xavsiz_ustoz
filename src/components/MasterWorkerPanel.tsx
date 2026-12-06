import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Award,
  Bell,
  BookOpen,
  Bot,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  HardHat,
  MessageSquare,
  ShieldCheck,
  Sparkles,
  Square,
  Users,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { Lang } from '../types';
import {
  askPeerMasterWithGemini,
  askWorkerTutorWithGemini,
  structureKnowledgeCardWithGemini,
  type TelegramChatTurn,
  type TelegramStructuredCard,
  type WorkerTutorQuiz,
} from '../utils/geminiClient';
import {
  estimateVoiceDuration,
  speakAiText,
  stopAiSpeech,
} from '../utils/voiceEngine';
import { AudioWaveform, VoiceChatInput } from './VoiceChatInput';

type ActiveRole = 'master' | 'worker';
type MasterChatTab = 'team' | 'council';

interface SafetyKnowledgeCard {
  id: string;
  number: number;
  title: string;
  equipment: string;
  lotoCode: string;
  steps: string[];
  ppe: string[];
  citation: string;
  author: string;
  createdAt: string;
  isNew?: boolean;
}

interface CrewWorker {
  id: string;
  name: string;
  roleUz: string;
  roleRu: string;
  score: number;
  skills: {
    loto: number;
    estop: number;
    smoke: number;
    ppe: number;
  };
  trainingSent?: boolean;
  lastSentAt?: string;
}

interface MasterAiMsg {
  id: string;
  sender: 'master' | 'ai';
  text: string;
  isVoice?: boolean;
  duration?: string;
  timestamp: string;
  spokenText?: string;
  draftCard?: {
    number: number;
    data: TelegramStructuredCard;
    saved: boolean;
  };
}

interface WorkerTutorMsg {
  id: string;
  sender: 'worker' | 'ai';
  text: string;
  isVoice?: boolean;
  duration?: string;
  timestamp: string;
  spokenText?: string;
  steps?: string[];
  citation?: string;
  quiz?: WorkerTutorQuiz & {
    selectedIndex: number | null;
    scoreDelta?: number;
  };
}

interface GroupChatMsg {
  id: string;
  senderRole: 'master' | 'sardor' | 'peer_worker' | 'peer_master';
  senderName: string;
  badge?: string;
  text: string;
  isVoice?: boolean;
  duration?: string;
  isAlert?: boolean;
  timestamp: string;
}

interface MasterWorkerPanelProps {
  lang: Lang;
  onCardAdded: (cardNumber: number, title: string) => void;
  onWorkerScoreChanged: (scoreDelta: number, isCorrect: boolean, detail: string) => void;
  onTrainingAssigned: (workerName: string) => void;
  onOpenSimulator: (equipmentId: string) => void;
}

function nowTime(): string {
  const d = new Date();
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

function createInitialCards(lang: Lang): SafetyKnowledgeCard[] {
  if (lang === 'ru') {
    return [
      {
        id: 'card_14',
        number: 14,
        title: 'Безопасная остановка и ремонт конвейера №3',
        equipment: 'Ленточный конвейер №3 (1200мм)',
        lotoCode: 'LOTO-CV-03',
        steps: [
          'Отключить питание на главном рубильнике привода №3.',
          'Установить личный замок LOTO и бирку «НЕ ВКЛЮЧАТЬ — РАБОТАЮТ ЛЮДИ!».',
          'Проверить нулевую энергию пробным нажатием «Пуск».',
          'Надеть каску, очки, диэл. перчатки и оградить зону.',
        ],
        ppe: ['Каска', 'Очки', 'Диэл. перчатки', 'Спецобувь'],
        citation: 'Рустам ака · Инструкция п. 4.2',
        author: 'Рустам ака',
        createdAt: '08:15',
      },
      {
        id: 'card_13',
        number: 13,
        title: 'Задымление ролика под нагрузкой',
        equipment: 'Ленточный конвейер №3 (1200мм)',
        lotoCode: 'LOTO-CV-03',
        steps: [
          'Немедленно потянуть аварийный трос вдоль ленты.',
          'Вывести рабочих из зоны задымления и доложить диспетчеру.',
          'Отключить питание; тушить только порошковым/CO₂ огнетушителем (не водой!).',
        ],
        ppe: ['Каска', 'Респиратор FFP3', 'Очки'],
        citation: 'Рустам ака · Инструкция п. 7.1',
        author: 'Рустам ака',
        createdAt: 'Вчера',
      },
      {
        id: 'card_12',
        number: 12,
        title: 'Осмотр футеровки дробилки СМД-110',
        equipment: 'Щековая дробилка СМД-110',
        lotoCode: 'LOTO-CR-01',
        steps: [
          'Остановить подачу руды и дождаться полной остановки маховика.',
          'Установить замок LOTO на щите и механический клин.',
          'Проверить отсутствие зависших кусков породы перед входом.',
        ],
        ppe: ['Каска', 'Наушники', 'Очки', 'Спецобувь'],
        citation: 'Рустам ака · ISO 12100',
        author: 'Рустам ака',
        createdAt: '2 дня назад',
      },
    ];
  }

  return [
    {
      id: 'card_14',
      number: 14,
      title: '3-konveyerni xavfsiz töxtatiş va ta’mirlaş',
      equipment: '3-tasmali konveyer (1200mm)',
      lotoCode: 'LOTO-CV-03',
      steps: [
        '3-privod asosiy rubilnigidan elektr tokini töliq öçiring.',
        'Şaxsiy LOTO qulfini va «YOQILMASIN — ODAMLAR IŞLAYAPTI!» belgisini osing.',
        'Sinov «Pusk» tugmasi orqali nol energiyani tekşiring.',
        'Kaska, közoynak, dielektrik qölqop kiyib zonani törang.',
      ],
      ppe: ['Kaska', 'Közoynak', 'Dielektrik qölqop', 'Temir uçli etik'],
      citation: 'Rustam aka · Yöriqnoma 4.2-band',
      author: 'Rustam aka',
      createdAt: '08:15',
    },
    {
      id: 'card_13',
      number: 13,
      title: 'Yuklama ostida rolikdan tutun çiqişi',
      equipment: '3-tasmali konveyer (1200mm)',
      lotoCode: 'LOTO-CV-03',
      steps: [
        'Darhol lenta böylab tortilgan avariya trosini torting.',
        'İşçilarni tutun zonasidan çiqaring va dispetçerga xabar bering.',
        'Tokni öçiring; faqat kukunli/CO₂ öt öçirgiç işlating (suv sepmang!).',
      ],
      ppe: ['Kaska', 'Respirator FFP3', 'Közoynak'],
      citation: 'Rustam aka · Yöriqnoma 7.1-band',
      author: 'Rustam aka',
      createdAt: 'Keça',
    },
    {
      id: 'card_12',
      number: 12,
      title: 'SMD-110 maydalagiç futerovkasini körikdan ötkaziş',
      equipment: 'Jağli maydalagiç SMD-110',
      lotoCode: 'LOTO-CR-01',
      steps: [
        'Ruda berişni töxtating va maxovik töliq töxtaşini kuting.',
        'Şitga LOTO qulfini va mexanik klinni örnating.',
        'Kirişdan oldin osilib qolgan toş yöqligini tekşiring.',
      ],
      ppe: ['Kaska', 'Quloqçin', 'Közoynak', 'Temir uçli etik'],
      citation: 'Rustam aka · ISO 12100',
      author: 'Rustam aka',
      createdAt: '2 kun oldin',
    },
  ];
}

const INITIAL_CREW: CrewWorker[] = [
  {
    id: 'w_sardor',
    name: 'Sardor Alimov',
    roleUz: 'Stajyor · 2-hafta',
    roleRu: 'Стажёр · 2-я неделя',
    score: 68,
    skills: { loto: 74, estop: 66, smoke: 54, ppe: 78 },
  },
  {
    id: 'w_jamshid',
    name: 'Jamşid Karimov',
    roleUz: 'Operator · 6 yil',
    roleRu: 'Оператор · 6 лет',
    score: 94,
    skills: { loto: 96, estop: 92, smoke: 90, ppe: 98 },
  },
  {
    id: 'w_bobur',
    name: 'Bobur Tursunov',
    roleUz: 'Operator · 3 oy',
    roleRu: 'Оператор · 3 мес.',
    score: 52,
    skills: { loto: 50, estop: 58, smoke: 42, ppe: 58 },
  },
];

function createInitialTeamChat(lang: Lang): GroupChatMsg[] {
  if (lang === 'ru') {
    return [
      {
        id: 'tc_1',
        senderRole: 'master',
        senderName: 'Рустам ака',
        badge: 'Мастер',
        text: 'Доброе утро, 3-й цех! Перед смазкой роликов на конвейере №3 обязательно отключайте рубильник и вешайте личный замок LOTO.',
        isVoice: true,
        duration: '0:07',
        timestamp: '08:05',
      },
      {
        id: 'tc_2',
        senderRole: 'peer_worker',
        senderName: 'Джамшид Каримов',
        badge: '94%',
        text: 'Принято, Рустам ака! Замок LOTO-CV-03 проверил, зона ограждена.',
        timestamp: '08:07',
      },
    ];
  }

  return [
    {
      id: 'tc_1',
      senderRole: 'master',
      senderName: 'Rustam aka',
      badge: 'Master',
      text: 'Xayrli tong, 3-sex! 3-konveyer roliklarini moylaşdan oldin albatta rubilnikni öçirib, şaxsiy LOTO qulfingizni osing.',
      isVoice: true,
      duration: '0:07',
      timestamp: '08:05',
    },
    {
      id: 'tc_2',
      senderRole: 'peer_worker',
      senderName: 'Jamşid Karimov',
      badge: '94%',
      text: 'Tuşunarli, Rustam aka! LOTO-CV-03 qulfini tekşirdim, zona belgilandi.',
      timestamp: '08:07',
    },
  ];
}

function createInitialCouncilChat(lang: Lang): GroupChatMsg[] {
  if (lang === 'ru') {
    return [
      {
        id: 'mc_1',
        senderRole: 'peer_master',
        senderName: 'Алишер уста',
        badge: '1-й цех',
        text: 'Коллеги, на дробилке СМД-110 утром зафиксировали повышенную вибрацию щеки — остановили по LOTO, подтянули крепление. Проверьте свои узлы на смене.',
        timestamp: '07:50',
      },
      {
        id: 'mc_2',
        senderRole: 'peer_master',
        senderName: 'Дилшод уста',
        badge: '2-й цех',
        text: 'Спасибо, Алишер ака! У нас на мельнице МШР всё штатно, но обновили карточку по СИЗ для новых стажёров.',
        isVoice: true,
        duration: '0:06',
        timestamp: '07:58',
      },
    ];
  }

  return [
    {
      id: 'mc_1',
      senderRole: 'peer_master',
      senderName: 'Alişer usta',
      badge: '1-sex',
      text: 'Hamkasblar, SMD-110 maydalagiçda ertalab ortiqça tebraniş kuzatildi — LOTO bilan töxtatib mahkamlagiçlarni tortdik. Smenada öz uzellaringizni tekşiring.',
      timestamp: '07:50',
    },
    {
      id: 'mc_2',
      senderRole: 'peer_master',
      senderName: 'Dilşod usta',
      badge: '2-sex',
      text: 'Rahmat, Alişer aka! Bizda MŞR tegirmoni me’yorda, yangi stajyorlar uçun ŞHV kartoçkasini yangiladik.',
      isVoice: true,
      duration: '0:06',
      timestamp: '07:58',
    },
  ];
}

function getRiskMeta(score: number, lang: Lang) {
  if (score >= 85) {
    return {
      label: lang === 'uz' ? 'Xavfsiz' : 'Безопасно',
      badgeClass:
        'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border-emerald-500/30',
      barClass: 'bg-emerald-500',
      textClass: 'text-emerald-600 dark:text-emerald-400',
    };
  }
  if (score >= 60) {
    return {
      label: lang === 'uz' ? 'Örta xavf' : 'Средний риск',
      badgeClass: 'bg-amber-500/12 text-amber-700 dark:text-amber-300 border-amber-500/30',
      barClass: 'bg-amber-500',
      textClass: 'text-amber-600 dark:text-amber-400',
    };
  }
  return {
    label: lang === 'uz' ? 'Qayta trening kerak' : 'Нужен тренинг',
    badgeClass: 'bg-rose-500/12 text-rose-700 dark:text-rose-300 border-rose-500/30',
    barClass: 'bg-rose-500',
    textClass: 'text-rose-600 dark:text-rose-400',
  };
}

export function MasterWorkerPanel({
  lang,
  onCardAdded,
  onWorkerScoreChanged,
  onTrainingAssigned,
  onOpenSimulator,
}: MasterWorkerPanelProps) {
  const [role, setRole] = useState<ActiveRole>('master');
  const [masterChatTab, setMasterChatTab] = useState<MasterChatTab>('team');
  const [autoVoiceReply, setAutoVoiceReply] = useState(true);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const stopSpeechRef = useRef<(() => void) | null>(null);

  // Shared Live State across Master & Worker Panels
  const [cards, setCards] = useState<SafetyKnowledgeCard[]>(() => createInitialCards(lang));
  const [nextCardNum, setNextCardNum] = useState(15);
  const [crew, setCrew] = useState<CrewWorker[]>(INITIAL_CREW);
  const [expandedCardId, setExpandedCardId] = useState<string | null>('card_14');
  const [pendingWorkerUpdates, setPendingWorkerUpdates] = useState(0);
  const [completedQuizzes, setCompletedQuizzes] = useState(3);

  // Chats
  const [masterAiMsgs, setMasterAiMsgs] = useState<MasterAiMsg[]>(() => [
    {
      id: 'mai_welcome',
      sender: 'ai',
      timestamp: '08:10',
      text:
        lang === 'uz'
          ? 'Salom, Rustam aka! Dala tajribangizni ovoz bilan ayting yoki yozing — men uni rasmiy xavfsizlik kartoçkasiga (#15) aylantirib, işçilar paneliga darhol joylayman.'
          : 'Здравствуйте, Рустам ака! Продиктуйте или напишите опыт с участка — я оформлю официальную карточку ТБ (#15) и сразу добавлю её рабочим.',
    },
  ]);
  const [masterAiBusy, setMasterAiBusy] = useState(false);

  const [workerTutorMsgs, setWorkerTutorMsgs] = useState<WorkerTutorMsg[]>(() => [
    {
      id: 'wt_welcome',
      sender: 'ai',
      timestamp: '08:20',
      text:
        lang === 'uz'
          ? 'Salom, Sardor! Stanok oldida savolingiz bölsa, 🎤 Ovoz bilan sörang yoki yozing. Rustam aka kartoçkalari asosida qadam-baqadam tuşuntiraman va mini-test orqali reytingingizni oşiramiz.'
          : 'Привет, Сардор! Задайте вопрос у станка голосом 🎤 или текстом. Объясню по шагам из карточек Рустам ака и проведу мини-тест для роста рейтинга.',
    },
  ]);
  const [workerTutorBusy, setWorkerTutorBusy] = useState(false);

  const [teamMsgs, setTeamMsgs] = useState<GroupChatMsg[]>(() => createInitialTeamChat(lang));
  const [councilMsgs, setCouncilMsgs] = useState<GroupChatMsg[]>(() =>
    createInitialCouncilChat(lang)
  );
  const [councilBusy, setCouncilBusy] = useState(false);

  // Scroll refs
  const masterAiEndRef = useRef<HTMLDivElement | null>(null);
  const workerTutorEndRef = useRef<HTMLDivElement | null>(null);
  const teamEndRef = useRef<HTMLDivElement | null>(null);
  const councilEndRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    return () => {
      stopSpeechRef.current?.();
      stopAiSpeech();
    };
  }, []);

  useEffect(() => {
    masterAiEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [masterAiMsgs, masterAiBusy]);

  useEffect(() => {
    workerTutorEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [workerTutorMsgs, workerTutorBusy]);

  useEffect(() => {
    teamEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [teamMsgs, role, masterChatTab]);

  useEffect(() => {
    councilEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, [councilMsgs, councilBusy, masterChatTab]);

  const triggerSpeak = useCallback(
    (id: string, text: string, force = false) => {
      if (!force && !autoVoiceReply) return;
      if (speakingId === id) {
        stopSpeechRef.current?.();
        setSpeakingId(null);
        return;
      }
      stopSpeechRef.current?.();
      stopSpeechRef.current = speakAiText(text, lang, {
        onStart: () => setSpeakingId(id),
        onEnd: () => setSpeakingId((cur) => (cur === id ? null : cur)),
      });
    },
    [autoVoiceReply, lang, speakingId]
  );

  const handleToggleAutoVoice = () => {
    setAutoVoiceReply((prev) => {
      const next = !prev;
      if (!next) {
        stopSpeechRef.current?.();
        setSpeakingId(null);
      }
      return next;
    });
  };

  const handleSwitchRole = (next: ActiveRole) => {
    setRole(next);
    if (next === 'worker') {
      setPendingWorkerUpdates(0);
    }
  };

  // Master Action 1: Assign training to a worker
  const handleSendTraining = (worker: CrewWorker) => {
    const ts = nowTime();
    setCrew((prev) =>
      prev.map((w) =>
        w.id === worker.id ? { ...w, trainingSent: true, lastSentAt: ts } : w
      )
    );
    const alertText =
      lang === 'uz'
        ? `📢 Trening topşiriği (${worker.name}): LOTO va tutun avariyasi böyiça 3D simulyator maşqini va #${cards[0]?.number ?? 14}-kartoçkani qayta topşiring.`
        : `📢 Назначен тренинг (${worker.name}): пройдите повторно 3D-симулятор LOTO/задымление и карточку #${cards[0]?.number ?? 14}.`;

    setTeamMsgs((prev) => [
      ...prev,
      {
        id: `tc_alert_${Date.now()}`,
        senderRole: 'master',
        senderName: lang === 'uz' ? 'Rustam aka' : 'Рустам ака',
        badge: 'LOTO',
        text: alertText,
        isAlert: true,
        timestamp: ts,
      },
    ]);
    if (worker.id === 'w_sardor') {
      setPendingWorkerUpdates((n) => n + 1);
    }
    onTrainingAssigned(worker.name);
  };

  // Master Action 2: Voice/Text AI Card Creator
  const handleMasterAiSend = async (text: string, isVoice: boolean) => {
    const ts = nowTime();
    const userMsg: MasterAiMsg = {
      id: `mai_u_${Date.now()}`,
      sender: 'master',
      text,
      isVoice,
      duration: isVoice ? estimateVoiceDuration(text) : undefined,
      timestamp: ts,
    };
    const history: TelegramChatTurn[] = masterAiMsgs.slice(-8).map((m) => ({
      role: m.sender === 'master' ? 'user' : 'assistant',
      text: m.text,
    }));

    setMasterAiMsgs((prev) => [...prev, userMsg]);
    setMasterAiBusy(true);

    try {
      const structured = await structureKnowledgeCardWithGemini(text, lang, history);
      const cardNum = nextCardNum;
      setNextCardNum((n) => n + 1);

      const newCard: SafetyKnowledgeCard = {
        id: `card_${cardNum}_${Date.now()}`,
        number: cardNum,
        title: structured.title,
        equipment: structured.equipment,
        lotoCode: structured.lotoCode,
        steps: structured.steps,
        ppe: structured.ppe,
        citation: structured.citation,
        author: lang === 'uz' ? 'Rustam aka' : 'Рустам ака',
        createdAt: nowTime(),
        isNew: true,
      };

      // Add directly to shared Knowledge Base so Sardor immediately sees it!
      setCards((prev) => [newCard, ...prev]);
      setExpandedCardId(newCard.id);
      setPendingWorkerUpdates((n) => n + 1);
      onCardAdded(cardNum, structured.title);

      const replyId = `mai_a_${Date.now()}`;
      const spoken =
        lang === 'uz'
          ? `Tasdiqlandi, Rustam aka! Kartoçka raqami ${cardNum}, "${structured.title}" muvaffaqiyatli yaratildi va Sardor hamda 3-sex bazasiga qöşildi.`
          : `Готово, Рустам ака! Карточка номер ${cardNum}, «${structured.title}», успешно создана и добавлена в базу 3-го цеха для Сардора.`;

      setMasterAiMsgs((prev) => [
        ...prev,
        {
          id: replyId,
          sender: 'ai',
          timestamp: nowTime(),
          text:
            lang === 'uz'
              ? `Kartoçka #${cardNum} tuzildi va umumiy bilimlar bazasiga darhol qöşildi (İşçi Panelida faol):`
              : `Карточка #${cardNum} оформлена и сразу добавлена в общую базу знаний (доступна рабочим):`,
          spokenText: spoken,
          draftCard: {
            number: cardNum,
            data: structured,
            saved: true,
          },
        },
      ]);

      triggerSpeak(replyId, spoken);
    } finally {
      setMasterAiBusy(false);
    }
  };

  // Master Action 3a / Worker Action 3: Synced 3-Sex Team Group Chat
  const handleTeamSend = (text: string, isVoice: boolean, asRole: ActiveRole) => {
    const ts = nowTime();
    const isMaster = asRole === 'master';
    const msg: GroupChatMsg = {
      id: `tc_${Date.now()}`,
      senderRole: isMaster ? 'master' : 'sardor',
      senderName: isMaster
        ? lang === 'uz'
          ? 'Rustam aka'
          : 'Рустам ака'
        : lang === 'uz'
        ? 'Sardor Alimov'
        : 'Сардор Алимов',
      badge: isMaster ? (lang === 'uz' ? 'Master' : 'Мастер') : `${sardor.score}%`,
      text,
      isVoice,
      duration: isVoice ? estimateVoiceDuration(text) : undefined,
      timestamp: ts,
    };
    setTeamMsgs((prev) => [...prev, msg]);

    if (isMaster) {
      setPendingWorkerUpdates((n) => n + 1);
      // Optional realistic quick ack from Jamşid when Master sends an alert/instruction
      window.setTimeout(() => {
        setTeamMsgs((prev) => [
          ...prev,
          {
            id: `tc_ack_${Date.now()}`,
            senderRole: 'peer_worker',
            senderName: lang === 'uz' ? 'Jamşid Karimov' : 'Джамшид Каримов',
            badge: '94%',
            text:
              lang === 'uz'
                ? 'Qabul qilindi, Rustam aka! 3-konveyer böyiça barçasini nazoratga oldim.'
                : 'Принято, Рустам ака! По конвейеру №3 всё взял на контроль.',
            timestamp: nowTime(),
          },
        ]);
      }, 1100);
    }
  };

  // Master Action 3b: Masters Council Peer Chat (powered by Gemini 2.5 Flash)
  const handleCouncilSend = async (text: string, isVoice: boolean) => {
    const ts = nowTime();
    const history: TelegramChatTurn[] = councilMsgs.slice(-8).map((m) => ({
      role: m.senderRole === 'master' ? 'user' : 'assistant',
      text: `${m.senderName}: ${m.text}`,
    }));

    setCouncilMsgs((prev) => [
      ...prev,
      {
        id: `mc_u_${Date.now()}`,
        senderRole: 'master',
        senderName: lang === 'uz' ? 'Rustam aka' : 'Рустам ака',
        badge: lang === 'uz' ? '3-sex' : '3-й цех',
        text,
        isVoice,
        duration: isVoice ? estimateVoiceDuration(text) : undefined,
        timestamp: ts,
      },
    ]);
    setCouncilBusy(true);

    try {
      const peer = await askPeerMasterWithGemini(text, lang, history);
      const replyId = `mc_p_${Date.now()}`;
      setCouncilMsgs((prev) => [
        ...prev,
        {
          id: replyId,
          senderRole: 'peer_master',
          senderName: peer.senderName,
          badge: peer.workshopLabel,
          text: peer.reply,
          timestamp: nowTime(),
        },
      ]);
      triggerSpeak(replyId, `${peer.senderName}: ${peer.reply}`);
    } finally {
      setCouncilBusy(false);
    }
  };

  // Worker Action 2: Voice/Text AI Ustoz Tutor + Inline Quiz
  const handleWorkerTutorSend = async (text: string, isVoice: boolean) => {
    const ts = nowTime();
    const history: TelegramChatTurn[] = workerTutorMsgs.slice(-8).map((m) => ({
      role: m.sender === 'worker' ? 'user' : 'assistant',
      text: m.text,
    }));

    setWorkerTutorMsgs((prev) => [
      ...prev,
      {
        id: `wt_u_${Date.now()}`,
        sender: 'worker',
        text,
        isVoice,
        duration: isVoice ? estimateVoiceDuration(text) : undefined,
        timestamp: ts,
      },
    ]);
    setWorkerTutorBusy(true);

    try {
      const reply = await askWorkerTutorWithGemini(
        text,
        lang,
        cards.map((c) => ({
          number: c.number,
          title: c.title,
          lotoCode: c.lotoCode,
          citation: c.citation,
          steps: c.steps,
        })),
        history
      );
      const replyId = `wt_a_${Date.now()}`;
      const spoken = reply.spokenSummary || `${reply.intro} ${reply.steps.slice(0, 2).join(' ')}`;

      setWorkerTutorMsgs((prev) => [
        ...prev,
        {
          id: replyId,
          sender: 'ai',
          timestamp: nowTime(),
          text: reply.intro,
          spokenText: spoken,
          steps: reply.steps,
          citation: reply.citation,
          quiz: reply.quiz ? { ...reply.quiz, selectedIndex: null } : undefined,
        },
      ]);

      triggerSpeak(replyId, spoken);
    } finally {
      setWorkerTutorBusy(false);
    }
  };

  // Worker Action: Answer inline AI Ustoz mini-quiz -> boosts live Sardor score in BOTH views!
  const handleAnswerQuiz = (msgId: string, optionIdx: number) => {
    const target = workerTutorMsgs.find((m) => m.id === msgId);
    if (!target?.quiz || target.quiz.selectedIndex !== null) return;

    const isCorrect = optionIdx === target.quiz.correctIndex;
    const delta = isCorrect ? 6 : -3;

    setWorkerTutorMsgs((prev) =>
      prev.map((m) =>
        m.id === msgId && m.quiz
          ? {
              ...m,
              quiz: { ...m.quiz, selectedIndex: optionIdx, scoreDelta: delta },
            }
          : m
      )
    );

    setCrew((prev) =>
      prev.map((w) => {
        if (w.id !== 'w_sardor') return w;
        const nextScore = Math.max(0, Math.min(100, w.score + delta));
        return {
          ...w,
          score: nextScore,
          skills: {
            loto: Math.max(20, Math.min(100, w.skills.loto + (isCorrect ? 7 : -2))),
            estop: Math.max(20, Math.min(100, w.skills.estop + (isCorrect ? 5 : -2))),
            smoke: Math.max(20, Math.min(100, w.skills.smoke + (isCorrect ? 8 : -4))),
            ppe: Math.max(20, Math.min(100, w.skills.ppe + (isCorrect ? 4 : 0))),
          },
        };
      })
    );
    setCompletedQuizzes((n) => n + 1);
    onWorkerScoreChanged(
      delta,
      isCorrect,
      `Sardor AI Ustoz mini-test: ${isCorrect ? '+6%' : '-3%'}`
    );

    const feedbackSpeech = isCorrect
      ? lang === 'uz'
        ? `Barakalla, Sardor! Töğri javob. Xavfsizlik reytingingiz 6 ballga oşdi.`
        : `Отлично, Сардор! Верный ответ. Ваш рейтинг безопасности вырос на 6 баллов.`
      : lang === 'uz'
      ? `Diqqat! Bu xavfli xato. ${target.quiz.explanation}`
      : `Внимание! Опасная ошибка. ${target.quiz.explanation}`;
    triggerSpeak(`${msgId}_quiz`, feedbackSpeech);
  };

  const sardor = crew.find((w) => w.id === 'w_sardor') || crew[0];
  const sardorRisk = getRiskMeta(sardor.score, lang);
  const newCardsCount = cards.filter((c) => c.isNew).length;

  // SVG ring math for Sardor personal rating
  const ringRadius = 40;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - sardor.score / 100);

  return (
    <div className="space-y-6">
      {/* Top Ecosystem Header + Role Switcher + Global AI Voice Toggle */}
      <section className="rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-4 sm:p-6 shadow-xs dark:shadow-none">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 text-[11px] font-mono font-semibold uppercase tracking-wider text-amber-600 dark:text-amber-400">
              <Sparkles className="w-3.5 h-3.5" />
              <span>
                {lang === 'uz'
                  ? 'VOICE-FIRST AI EKOTIZIM · 3-SEX · NGMK GMZ-2'
                  : 'VOICE-FIRST AI-ЭКОСИСТЕМА · 3-Й ЦЕХ · НГМК ГМЗ-2'}
              </span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-slate-50">
              {lang === 'uz' ? 'Master & İşçi Paneli' : 'Панель Мастер & Рабочий'}
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
              {lang === 'uz'
                ? 'Ovozli tajriba yiğiş, jonli jamoa çati va AI ustoz orqali real vaqtda xavfsizlik reytingini oşiriş.'
                : 'Голосовой сбор опыта, живой чат бригады и AI-наставник для роста рейтинга безопасности.'}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5 shrink-0">
            {/* Prominent Role Switcher */}
            <div
              role="tablist"
              aria-label={lang === 'uz' ? 'Rolni tanlaş' : 'Выбор роли'}
              className="grid grid-cols-2 p-1 rounded-xl bg-slate-100 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800 gap-1"
            >
              <button
                type="button"
                role="tab"
                aria-selected={role === 'master'}
                onClick={() => handleSwitchRole('master')}
                className={`inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                  role === 'master'
                    ? 'bg-amber-500 text-slate-950 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                <span aria-hidden="true">👷‍♂️</span>
                <span>
                  {lang === 'uz'
                    ? 'Master Paneli (Rustam aka)'
                    : 'Панель Мастера (Рустам ака)'}
                </span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={role === 'worker'}
                onClick={() => handleSwitchRole('worker')}
                className={`relative inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-lg text-xs font-bold transition-all cursor-pointer whitespace-nowrap ${
                  role === 'worker'
                    ? 'bg-emerald-500 text-slate-950 shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                <span aria-hidden="true">🦺</span>
                <span>
                  {lang === 'uz'
                    ? 'İşçi Paneli (Sardor)'
                    : 'Панель Рабочего (Сардор)'}
                </span>
                {role === 'master' && pendingWorkerUpdates > 0 && (
                  <span className="ml-0.5 inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-rose-500 text-white text-[10px] font-mono font-bold">
                    {pendingWorkerUpdates}
                  </span>
                )}
              </button>
            </div>

            {/* Global AI Voice Reply Toggle */}
            <button
              type="button"
              onClick={handleToggleAutoVoice}
              aria-pressed={autoVoiceReply}
              className={`inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                autoVoiceReply
                  ? 'bg-amber-500/12 border-amber-500/40 text-amber-800 dark:text-amber-300'
                  : 'bg-slate-100 dark:bg-[#0B1120] border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400'
              }`}
            >
              {autoVoiceReply ? (
                <Volume2 className="w-4 h-4 shrink-0" />
              ) : (
                <VolumeX className="w-4 h-4 shrink-0" />
              )}
              <span>
                {lang === 'uz' ? 'AI Ovozli Javob' : 'Голосовой ответ AI'}
              </span>
              {speakingId && <AudioWaveform active tone="amber" barCount={5} />}
            </button>
          </div>
        </div>
      </section>

      {/* ===================================================================== */}
      {/* VIEW A: MASTER PANELI (Rustam aka — Katta Usta)                       */}
      {/* ===================================================================== */}
      {role === 'master' && (
        <div className="space-y-6">
          {/* 1. İşçilar Reytingi & Bilim Xaritasi */}
          <section className="rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-5 sm:p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-500/30 flex items-center justify-center text-amber-600 dark:text-amber-400 shrink-0">
                  <Award className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-display text-base sm:text-lg font-bold text-slate-900 dark:text-slate-50">
                    {lang === 'uz'
                      ? 'İşçilar Reytingi & Bilim Xaritasi'
                      : 'Рейтинг рабочих и карта знаний'}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {lang === 'uz'
                      ? '3-sexga biriktirilgan operatorlar · Sardor testi natijasi jonli yangilanadi'
                      : 'Операторы 3-го цеха · результаты тестов Сардора обновляются в реальном времени'}
                  </p>
                </div>
              </div>
              <div className="inline-flex items-center gap-2 text-xs font-mono text-slate-500 dark:text-slate-400">
                <span className="px-2.5 py-1 rounded-md bg-slate-100 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
                  {cards.length}{' '}
                  {lang === 'uz' ? 'ta faol kartoçka' : 'активных карточек'}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              {crew.map((w) => {
                const risk = getRiskMeta(w.score, lang);
                const isSardor = w.id === 'w_sardor';
                return (
                  <article
                    key={w.id}
                    className={`rounded-xl border p-4 flex flex-col justify-between gap-4 transition-colors ${
                      isSardor
                        ? 'bg-amber-500/[0.04] dark:bg-amber-500/[0.05] border-amber-500/35'
                        : 'bg-slate-50/70 dark:bg-[#0B1120]/70 border-slate-200 dark:border-slate-800'
                    }`}
                  >
                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <h3 className="font-display text-sm font-bold text-slate-900 dark:text-slate-50 truncate">
                              {w.name}
                            </h3>
                            {isSardor && (
                              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 font-semibold">
                                LIVE
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            {lang === 'uz' ? w.roleUz : w.roleRu}
                          </p>
                        </div>
                        <span
                          className={`font-display font-mono tabular-nums text-xl font-extrabold ${risk.textClass}`}
                        >
                          {w.score}%
                        </span>
                      </div>

                      {/* Progress Bar */}
                      <div className="space-y-1.5">
                        <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-500 ${risk.barClass}`}
                            style={{ width: `${w.score}%` }}
                          />
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[10px] font-semibold ${risk.badgeClass}`}
                          >
                            {risk.label}
                          </span>
                          {w.trainingSent && (
                            <span className="text-[10px] font-mono text-emerald-600 dark:text-emerald-400">
                              ✓ {w.lastSentAt}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Compact 4-Cell Knowledge Map */}
                      <div className="grid grid-cols-4 gap-1.5 pt-1">
                        {(
                          [
                            ['LOTO', w.skills.loto],
                            ['E-Stop', w.skills.estop],
                            [lang === 'uz' ? 'Tutun' : 'Дым', w.skills.smoke],
                            [lang === 'uz' ? 'ŞHV' : 'СИЗ', w.skills.ppe],
                          ] as const
                        ).map(([lbl, val]) => (
                          <div
                            key={lbl}
                            className="rounded-lg bg-white dark:bg-[#111827] border border-slate-200/80 dark:border-slate-800 px-1.5 py-1.5 text-center"
                          >
                            <p className="text-[9px] font-mono uppercase text-slate-500 dark:text-slate-400 truncate">
                              {lbl}
                            </p>
                            <p
                              className={`text-[11px] font-mono font-bold tabular-nums ${
                                val >= 80
                                  ? 'text-emerald-600 dark:text-emerald-400'
                                  : val >= 60
                                  ? 'text-amber-600 dark:text-amber-400'
                                  : 'text-rose-600 dark:text-rose-400'
                              }`}
                            >
                              {val}%
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => handleSendTraining(w)}
                      className={`w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-bold border transition-colors cursor-pointer ${
                        w.trainingSent
                          ? 'bg-emerald-500/12 border-emerald-500/35 text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/20'
                          : 'bg-amber-500/12 border-amber-500/35 text-amber-800 dark:text-amber-300 hover:bg-amber-500 hover:text-slate-950'
                      }`}
                    >
                      {w.trainingSent ? (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>
                            {lang === 'uz' ? 'Trening Yuborildi' : 'Тренинг отправлен'}
                          </span>
                        </>
                      ) : (
                        <>
                          <Bell className="w-3.5 h-3.5" />
                          <span>
                            {lang === 'uz' ? 'Trening Yuboriş' : 'Отправить тренинг'}
                          </span>
                        </>
                      )}
                    </button>
                  </article>
                );
              })}
            </div>
          </section>

          {/* 2-Column Split: AI Card Yaratuvçi (Left) + Team & Masters Council Chats (Right) */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
            {/* 2. AI Card Yaratuvçi (Voice/Text AI Chatbot) */}
            <section className="rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col h-[590px]">
              <div className="px-4 sm:px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 bg-slate-50/70 dark:bg-[#0D1424]">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center shrink-0">
                    <Bot className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-slate-50 truncate">
                      {lang === 'uz'
                        ? 'AI Card Yaratuvçi'
                        : 'AI-генератор карточек ТБ'}
                    </h2>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {lang === 'uz'
                        ? `Ovozli tajriba → Kartoçka #${nextCardNum} · Gemini 2.5 Flash`
                        : `Голосовой опыт → Карточка #${nextCardNum} · Gemini 2.5 Flash`}
                    </p>
                  </div>
                </div>
                <span className="text-[11px] font-mono px-2 py-0.5 rounded-md bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 shrink-0">
                  {cards.length} {lang === 'uz' ? 'kartoçka' : 'карт.'}
                </span>
              </div>

              <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3.5">
                {masterAiMsgs.map((msg) => {
                  const isMe = msg.sender === 'master';
                  const isSpeaking = speakingId === msg.id;
                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
                    >
                      <div
                        className={`max-w-[92%] rounded-2xl px-3.5 py-2.5 text-xs sm:text-[13px] leading-relaxed border ${
                          isMe
                            ? 'bg-amber-500/15 dark:bg-amber-500/20 border-amber-500/35 text-slate-900 dark:text-slate-100 rounded-br-sm'
                            : 'bg-slate-100/90 dark:bg-[#161F31] border-slate-200 dark:border-slate-700/80 text-slate-800 dark:text-slate-100 rounded-bl-sm'
                        }`}
                      >
                        {msg.isVoice && (
                          <div className="flex items-center gap-2 mb-1.5 pb-1.5 border-b border-amber-500/20">
                            <span className="text-[10px] font-mono font-bold uppercase text-amber-700 dark:text-amber-300">
                              🎤 {lang === 'uz' ? 'Ovozli' : 'Голос'}
                            </span>
                            <AudioWaveform active={false} tone="amber" barCount={10} />
                            <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
                              {msg.duration || '0:05'}
                            </span>
                          </div>
                        )}

                        <p>{msg.text}</p>

                        {/* AI Voice Playback Waveform Bubble */}
                        {!isMe && msg.spokenText && (
                          <button
                            type="button"
                            onClick={() => triggerSpeak(msg.id, msg.spokenText!, true)}
                            className={`mt-2 inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold transition-colors cursor-pointer ${
                              isSpeaking
                                ? 'bg-amber-500/20 border-amber-500/50 text-amber-800 dark:text-amber-200'
                                : 'bg-white/80 dark:bg-[#0B1120]/80 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-amber-500/50'
                            }`}
                          >
                            {isSpeaking ? (
                              <Square className="w-3 h-3 fill-current text-amber-600 dark:text-amber-400" />
                            ) : (
                              <Volume2 className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                            )}
                            <AudioWaveform active={isSpeaking} tone="amber" barCount={8} />
                            <span className="font-mono text-[10px]">
                              {isSpeaking
                                ? lang === 'uz'
                                  ? 'Eşitilmoqda'
                                  : 'Говорит'
                                : lang === 'uz'
                                ? 'Tinglaş'
                                : 'Слушать'}
                            </span>
                          </button>
                        )}

                        {/* Structured Official Safety Card Preview */}
                        {msg.draftCard && (
                          <div className="mt-3 rounded-xl bg-white dark:bg-[#0B1120] border border-emerald-500/40 p-3 space-y-2.5 text-left">
                            <div className="flex items-start justify-between gap-2">
                              <div>
                                <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold uppercase text-emerald-700 dark:text-emerald-400">
                                  <ShieldCheck className="w-3.5 h-3.5" />
                                  {lang === 'uz'
                                    ? `KARTOÇKA #${msg.draftCard.number} · SAQLANDI`
                                    : `КАРТОЧКА #${msg.draftCard.number} · В БАЗЕ`}
                                </span>
                                <h3 className="font-display text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-50 mt-0.5">
                                  {msg.draftCard.data.title}
                                </h3>
                              </div>
                              <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30 shrink-0">
                                {msg.draftCard.data.lotoCode}
                              </span>
                            </div>

                            <ol className="space-y-1 text-[11px] sm:text-xs text-slate-700 dark:text-slate-300 list-decimal list-inside">
                              {msg.draftCard.data.steps.map((st, i) => (
                                <li key={i}>{st}</li>
                              ))}
                            </ol>

                            <div className="flex flex-wrap items-center gap-1 pt-1 border-t border-slate-200 dark:border-slate-800">
                              {msg.draftCard.data.ppe.map((p) => (
                                <span
                                  key={p}
                                  className="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 dark:bg-[#161F31] text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700"
                                >
                                  {p}
                                </span>
                              ))}
                            </div>

                            <div className="flex items-center justify-between gap-2 text-[10px] text-slate-500 dark:text-slate-400">
                              <span>{msg.draftCard.data.citation}</span>
                              <button
                                type="button"
                                onClick={() => handleSwitchRole('worker')}
                                className="inline-flex items-center gap-1 font-semibold text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
                              >
                                <span>
                                  {lang === 'uz'
                                    ? 'Sardorda köriş'
                                    : 'Открыть у Сардора'}
                                </span>
                                <ArrowRight className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                      <span className="text-[10px] font-mono text-slate-400 mt-1 px-1">
                        {isMe
                          ? lang === 'uz'
                            ? 'Rustam aka'
                            : 'Рустам ака'
                          : 'Xavfsiz Ustoz AI'}{' '}
                        · {msg.timestamp}
                      </span>
                    </div>
                  );
                })}

                {masterAiBusy && (
                  <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-100 dark:bg-[#161F31] border border-slate-200 dark:border-slate-700 w-fit text-xs text-slate-600 dark:text-slate-300">
                    <AudioWaveform active tone="amber" barCount={6} />
                    <span>
                      {lang === 'uz'
                        ? 'AI kartoçka tuzmoqda...'
                        : 'AI оформляет карточку...'}
                    </span>
                  </div>
                )}
                <div ref={masterAiEndRef} />
              </div>

              <VoiceChatInput
                lang={lang}
                accent="amber"
                busy={masterAiBusy}
                micLabel={lang === 'uz' ? 'Ovozli Xabar' : 'Голосовое'}
                placeholder={
                  lang === 'uz'
                    ? 'Tajribangizni ayting yoki yozing...'
                    : 'Продиктуйте или напишите опыт...'
                }
                demoVoiceText={
                  lang === 'uz'
                    ? '3-konveyer rolikini moylaşdan oldin avval rubilnikni öçirib LOTO qulfini osiş şart, söng sinov pusk bilan nol energiyani tekşiring.'
                    : 'Перед смазкой ролика конвейера №3 обязательно отключить рубильник, повесить замок LOTO и проверить нулевую энергию пробным пуском.'
                }
                chips={
                  lang === 'uz'
                    ? [
                        {
                          label: '3-konveyer rolik moylaş',
                          value:
                            '3-konveyer rolikini moylaşdan oldin avval rubilnikni öçirib LOTO qulfini osiş şart, söng pusk tugmasi bilan nol energiyani tekşiring.',
                        },
                        {
                          label: 'MŞR tegirmon bolt tekşiruvi',
                          value:
                            'Şarli tegirmon MŞR boltlarini tortişdan oldin barabanni mexanik stoporga qöying, tokni öçirib LOTO-ML-02 osing.',
                        },
                      ]
                    : [
                        {
                          label: 'Смазка ролика конвейера №3',
                          value:
                            'Перед смазкой ролика конвейера №3 обязательно отключите рубильник, повесьте замок LOTO и проверьте нулевую энергию.',
                        },
                        {
                          label: 'Болты мельницы МШР',
                          value:
                            'Перед протяжкой болтов шаровой мельницы МШР поставьте барабан на механический стопор и установите LOTO-ML-02.',
                        },
                      ]
                }
                onSend={handleMasterAiSend}
              />
            </section>

            {/* 3. Masterlar Çati & Öz Jamoasi Guruhi (2 Tabs) */}
            <section className="rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col h-[590px]">
              {/* 2-Tab Header */}
              <div className="p-2.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0D1424]">
                <div className="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-200/70 dark:bg-[#0B1120] border border-slate-200 dark:border-slate-800">
                  <button
                    type="button"
                    onClick={() => setMasterChatTab('team')}
                    className={`inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg text-[11px] sm:text-xs font-bold transition-colors cursor-pointer ${
                      masterChatTab === 'team'
                        ? 'bg-white dark:bg-[#161F31] text-slate-900 dark:text-amber-400 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    <Users className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">
                      {lang === 'uz'
                        ? '3-Sex Jamoa Guruhi'
                        : 'Группа 3-го цеха'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setMasterChatTab('council')}
                    className={`inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-lg text-[11px] sm:text-xs font-bold transition-colors cursor-pointer ${
                      masterChatTab === 'council'
                        ? 'bg-white dark:bg-[#161F31] text-slate-900 dark:text-sky-400 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                  >
                    <MessageSquare className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">
                      {lang === 'uz'
                        ? 'Masterlar Kengaşi'
                        : 'Совет мастеров'}
                    </span>
                  </button>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 px-1.5 pt-2">
                  {masterChatTab === 'team'
                    ? lang === 'uz'
                      ? 'Master + İşçilar (Sardor, Jamşid, Bobur) · İşçi Paneli bilan jonli sinxronlangan'
                      : 'Мастер + Рабочие (Сардор, Джамшид, Бобур) · синхронизировано с панелью рабочего'
                    : lang === 'uz'
                    ? 'Boşqa smena masterlari: Alişer usta (1-sex), Dilşod usta (2-sex)'
                    : 'Мастера других цехов: Алишер уста (1-й цех), Дилшод уста (2-й цех)'}
                </p>
              </div>

              {masterChatTab === 'team' ? (
                <>
                  <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
                    {teamMsgs.map((m) => {
                      const isMe = m.senderRole === 'master';
                      return (
                        <div
                          key={m.id}
                          className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
                        >
                          <div
                            className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs sm:text-[13px] leading-relaxed border ${
                              m.isAlert
                                ? 'bg-amber-500/15 border-amber-500/50 text-amber-950 dark:text-amber-100 rounded-br-sm'
                                : isMe
                                ? 'bg-amber-500/12 dark:bg-amber-500/20 border-amber-500/35 text-slate-900 dark:text-slate-100 rounded-br-sm'
                                : 'bg-slate-100 dark:bg-[#161F31] border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 rounded-bl-sm'
                            }`}
                          >
                            {m.isVoice && (
                              <div className="flex items-center gap-2 mb-1 pb-1 border-b border-slate-300/40 dark:border-slate-600/40">
                                <span className="text-[10px] font-mono font-bold text-amber-700 dark:text-amber-300">
                                  🎤 {m.duration || '0:05'}
                                </span>
                                <AudioWaveform active={false} tone="amber" barCount={9} />
                              </div>
                            )}
                            <p>{m.text}</p>
                          </div>
                          <span className="text-[10px] font-mono text-slate-400 mt-1 px-1">
                            {m.senderName}
                            {m.badge ? ` (${m.badge})` : ''} · {m.timestamp}
                          </span>
                        </div>
                      );
                    })}
                    <div ref={teamEndRef} />
                  </div>

                  <VoiceChatInput
                    lang={lang}
                    accent="amber"
                    micLabel={lang === 'uz' ? 'Ovozli Xabar' : 'Голосовое'}
                    placeholder={
                      lang === 'uz'
                        ? '3-sex jamoasiga körsatma yoki ogohlantiriş...'
                        : 'Инструктаж или оповещение 3-му цеху...'
                    }
                    demoVoiceText={
                      lang === 'uz'
                        ? 'Diqqat 3-sex! Soat 14:00 da 3-konveyerda rejali moylaş böladi, hamma şaxsiy LOTO qulfini olsin.'
                        : 'Внимание, 3-й цех! В 14:00 плановая смазка конвейера №3, всем взять личные замки LOTO.'
                    }
                    chips={
                      lang === 'uz'
                        ? [
                            {
                              label: '⚠️ LOTO ogohlantiriş',
                              value:
                                '⚠️ Diqqat! 3-konveyerda ta’mir vaqtida faqat şaxsiy LOTO qulfi bilan işlang.',
                            },
                            {
                              label: 'Sardor, yangi kartoçkani öqi',
                              value: `Sardor, #${cards[0]?.number ?? 14}-kartoçkani öqib AI Ustozda mini-test topşiring.`,
                            },
                          ]
                        : [
                            {
                              label: '⚠️ Напоминание LOTO',
                              value:
                                '⚠️ Внимание! При работах на конвейере №3 обязательно используйте личный замок LOTO.',
                            },
                            {
                              label: 'Сардор, проверь карточку',
                              value: `Сардор, изучи карточку #${cards[0]?.number ?? 14} и пройди мини-тест у AI-наставника.`,
                            },
                          ]
                    }
                    onSend={(t, v) => handleTeamSend(t, v, 'master')}
                  />
                </>
              ) : (
                <>
                  <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
                    {councilMsgs.map((m) => {
                      const isMe = m.senderRole === 'master';
                      const isSpeaking = speakingId === m.id;
                      return (
                        <div
                          key={m.id}
                          className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
                        >
                          <div
                            className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs sm:text-[13px] leading-relaxed border ${
                              isMe
                                ? 'bg-sky-500/12 dark:bg-sky-500/20 border-sky-500/35 text-slate-900 dark:text-slate-100 rounded-br-sm'
                                : 'bg-slate-100 dark:bg-[#161F31] border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 rounded-bl-sm'
                            }`}
                          >
                            {m.isVoice && (
                              <div className="flex items-center gap-2 mb-1 pb-1 border-b border-slate-300/40 dark:border-slate-600/40">
                                <span className="text-[10px] font-mono font-bold text-sky-700 dark:text-sky-300">
                                  🎤 {m.duration || '0:06'}
                                </span>
                                <AudioWaveform active={false} tone="sky" barCount={9} />
                              </div>
                            )}
                            <p>{m.text}</p>
                            {!isMe && (
                              <button
                                type="button"
                                onClick={() => triggerSpeak(m.id, `${m.senderName}: ${m.text}`, true)}
                                className="mt-1.5 inline-flex items-center gap-1.5 text-[10px] font-mono text-sky-700 dark:text-sky-300 hover:underline cursor-pointer"
                              >
                                {isSpeaking ? (
                                  <Square className="w-2.5 h-2.5 fill-current" />
                                ) : (
                                  <Volume2 className="w-3 h-3" />
                                )}
                                <span>
                                  {isSpeaking
                                    ? lang === 'uz'
                                      ? 'Töxtatiş'
                                      : 'Стоп'
                                    : lang === 'uz'
                                    ? 'Ovozda tinglaş'
                                    : 'Прослушать'}
                                </span>
                              </button>
                            )}
                          </div>
                          <span className="text-[10px] font-mono text-slate-400 mt-1 px-1">
                            {m.senderName}
                            {m.badge ? ` · ${m.badge}` : ''} · {m.timestamp}
                          </span>
                        </div>
                      );
                    })}

                    {councilBusy && (
                      <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-100 dark:bg-[#161F31] border border-slate-200 dark:border-slate-700 w-fit text-xs text-slate-600 dark:text-slate-300">
                        <AudioWaveform active tone="sky" barCount={6} />
                        <span>
                          {lang === 'uz'
                            ? 'Smena ustasi yozmoqda...'
                            : 'Мастер смены печатает...'}
                        </span>
                      </div>
                    )}
                    <div ref={councilEndRef} />
                  </div>

                  <VoiceChatInput
                    lang={lang}
                    accent="sky"
                    busy={councilBusy}
                    micLabel={lang === 'uz' ? 'Ovozli Xabar' : 'Голосовое'}
                    placeholder={
                      lang === 'uz'
                        ? 'Alişer va Dilşod ustaga xabar yozing...'
                        : 'Напишите Алишеру и Дилшоду уста...'
                    }
                    demoVoiceText={
                      lang === 'uz'
                        ? 'Hamkasblar, 3-konveyer orqa roligida qiziş sezildi — moylaşdan oldin LOTO böyiça yangi kartoçka qöşdim.'
                        : 'Коллеги, на заднем ролике конвейера №3 замечен нагрев — добавил новую карточку по LOTO перед смазкой.'
                    }
                    chips={
                      lang === 'uz'
                        ? [
                            {
                              label: '3-konveyer rolik qizişi',
                              value:
                                '3-konveyerda rolik podşipnigi qiziyapti, 1- va 2-sexlarda teplovizor bormi?',
                            },
                            {
                              label: 'Smena LOTO xulosasi',
                              value:
                                'Ertalabki smenada 3-sexda barça LOTO qulflari tekşirildi, stajyorlarga trening yubordim.',
                            },
                          ]
                        : [
                            {
                              label: 'Нагрев ролика №3',
                              value:
                                'На конвейере №3 греется подшипник ролика, у кого свободен тепловизор?',
                            },
                            {
                              label: 'Сводка по LOTO',
                              value:
                                'В 3-м цехе все замки LOTO проверены, назначил тренинг стажёрам.',
                            },
                          ]
                    }
                    onSend={handleCouncilSend}
                  />
                </>
              )}
            </section>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* VIEW B: İŞÇİ PANELI (Sardor — Stajyor / Operator)                     */}
      {/* ===================================================================== */}
      {role === 'worker' && (
        <div className="space-y-6">
          {/* Pending Training Banner if Master sent one */}
          {sardor.trainingSent && (
            <div className="rounded-xl bg-amber-500/12 border border-amber-500/40 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 text-xs sm:text-sm text-amber-950 dark:text-amber-100">
                <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                <span>
                  {lang === 'uz'
                    ? `Master Rustam aka (${sardor.lastSentAt}) sizga qayta LOTO treningi yubordi.`
                    : `Мастер Рустам ака (${sardor.lastSentAt}) назначил вам повторный LOTO-тренинг.`}
                </span>
              </div>
              <button
                type="button"
                onClick={() => onOpenSimulator('eq_belt_conveyor')}
                className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-bold shrink-0 cursor-pointer"
              >
                <span>
                  {lang === 'uz' ? '3D Simulyatorni Oçiş' : 'Открыть 3D-симулятор'}
                </span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Top Row: Şaxsiy Reyting + Biriktirilgan Kartoçkalar */}
          <div className="grid grid-cols-1 lg:grid-cols-[4fr_8fr] gap-6 items-stretch">
            {/* Personal Rating Card */}
            <section className="rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-5 sm:p-6 flex flex-col justify-between gap-5">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-600 dark:text-emerald-400 shrink-0">
                  <HardHat className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-50">
                    {lang === 'uz' ? 'Şaxsiy Reyting' : 'Личный рейтинг'}
                  </h2>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                    Sardor Alimov · {lang === 'uz' ? '3-sex stajyori' : 'Стажёр 3-го цеха'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-5">
                <div className="relative w-24 h-24 shrink-0">
                  <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
                    <circle
                      cx="50"
                      cy="50"
                      r={ringRadius}
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="9"
                      className="text-slate-200 dark:text-slate-800"
                    />
                    <circle
                      cx="50"
                      cy="50"
                      r={ringRadius}
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="9"
                      strokeLinecap="round"
                      strokeDasharray={ringCircumference}
                      strokeDashoffset={ringOffset}
                      className={`${sardorRisk.textClass} transition-all duration-500`}
                    />
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center">
                    <span className="font-display font-mono tabular-nums text-xl font-extrabold text-slate-900 dark:text-slate-50 leading-none">
                      {sardor.score}
                    </span>
                    <span className="text-[10px] font-mono text-slate-500">/100</span>
                  </div>
                </div>

                <div className="space-y-2 min-w-0">
                  <span
                    className={`inline-flex items-center px-2.5 py-1 rounded-md border text-[11px] font-bold ${sardorRisk.badgeClass}`}
                  >
                    {sardorRisk.label}
                  </span>
                  <p className="text-xs text-slate-600 dark:text-slate-400 leading-snug">
                    {lang === 'uz'
                      ? `${completedQuizzes} ta mini-test bajarildi · Har bir töğri javob +6 ball beradi.`
                      : `Пройдено ${completedQuizzes} мини-тестов · каждый верный ответ даёт +6 баллов.`}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onOpenSimulator('eq_belt_conveyor')}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-amber-500/12 hover:bg-amber-500 text-amber-800 dark:text-amber-300 hover:text-slate-950 border border-amber-500/35 text-xs font-bold transition-colors cursor-pointer"
              >
                <span>
                  {lang === 'uz' ? '3D LOTO Maşqini Oçiş' : 'Открыть 3D LOTO-тренажёр'}
                </span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </section>

            {/* Assigned Safety Cards (Live-synced from Master Panel!) */}
            <section className="rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 p-5 sm:p-6 flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  <h2 className="font-display text-base font-bold text-slate-900 dark:text-slate-50">
                    {lang === 'uz'
                      ? 'Biriktirilgan Kartoçkalar (Rustam aka)'
                      : 'Назначенные карточки (Рустам ака)'}
                  </h2>
                </div>
                <div className="flex items-center gap-2 text-[11px] font-mono">
                  {newCardsCount > 0 && (
                    <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 font-bold">
                      +{newCardsCount} {lang === 'uz' ? 'YANGI' : 'НОВ.'}
                    </span>
                  )}
                  <span className="text-slate-500 dark:text-slate-400">
                    {cards.length} {lang === 'uz' ? 'ta' : 'шт.'}
                  </span>
                </div>
              </div>

              <div className="space-y-2 max-h-[260px] overflow-y-auto pr-1">
                {cards.map((card) => {
                  const open = expandedCardId === card.id;
                  const cardSpeakId = `card_read_${card.id}`;
                  const isReading = speakingId === cardSpeakId;
                  return (
                    <div
                      key={card.id}
                      className={`rounded-xl border transition-colors ${
                        card.isNew
                          ? 'bg-emerald-500/[0.05] border-emerald-500/40'
                          : 'bg-slate-50/80 dark:bg-[#0B1120]/70 border-slate-200 dark:border-slate-800'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => setExpandedCardId(open ? null : card.id)}
                        className="w-full px-3.5 py-2.5 flex items-center justify-between gap-3 text-left cursor-pointer"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30 shrink-0">
                            #{card.number}
                          </span>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-slate-100 truncate">
                                {card.title}
                              </p>
                              {card.isNew && (
                                <span className="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded bg-emerald-500 text-slate-950 shrink-0">
                                  {lang === 'uz' ? 'YANGI' : 'НОВАЯ'}
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                              {card.equipment} · {card.lotoCode} · {card.createdAt}
                            </p>
                          </div>
                        </div>
                        {open ? (
                          <ChevronUp className="w-4 h-4 text-slate-400 shrink-0" />
                        ) : (
                          <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                        )}
                      </button>

                      {open && (
                        <div className="px-3.5 pb-3 pt-1 border-t border-slate-200/80 dark:border-slate-800 space-y-2.5">
                          <ol className="space-y-1 text-xs text-slate-700 dark:text-slate-300 list-decimal list-inside">
                            {card.steps.map((st, idx) => (
                              <li key={idx}>{st}</li>
                            ))}
                          </ol>
                          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                            <div className="flex flex-wrap items-center gap-1">
                              {card.ppe.map((p) => (
                                <span
                                  key={p}
                                  className="text-[10px] px-1.5 py-0.5 rounded bg-white dark:bg-[#161F31] text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700"
                                >
                                  {p}
                                </span>
                              ))}
                            </div>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() =>
                                  triggerSpeak(
                                    cardSpeakId,
                                    `${card.title}. ${card.steps.join(' ')}`,
                                    true
                                  )
                                }
                                className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-white dark:bg-[#161F31] border border-slate-200 dark:border-slate-700 text-[11px] font-semibold text-amber-700 dark:text-amber-300 hover:border-amber-500/50 cursor-pointer"
                              >
                                {isReading ? (
                                  <Square className="w-3 h-3 fill-current" />
                                ) : (
                                  <Volume2 className="w-3 h-3" />
                                )}
                                <span>
                                  {isReading
                                    ? lang === 'uz'
                                      ? 'Töxtatiş'
                                      : 'Стоп'
                                    : lang === 'uz'
                                    ? 'Öqib beriş'
                                    : 'Озвучить'}
                                </span>
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  handleWorkerTutorSend(
                                    lang === 'uz'
                                      ? `#${card.number}-kartoçka (${card.title}) böyiça qadamlarni tuşuntirib mini-test ber.`
                                      : `Объясни шаги по карточке #${card.number} (${card.title}) и задай мини-тест.`,
                                    false
                                  )
                                }
                                className="inline-flex items-center gap-1 px-2 py-1 rounded-md bg-emerald-500/15 border border-emerald-500/35 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/25 cursor-pointer"
                              >
                                <Sparkles className="w-3 h-3" />
                                <span>
                                  {lang === 'uz' ? 'AI Test' : 'AI-тест'}
                                </span>
                              </button>
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          </div>

          {/* Bottom 2-Column Split: AI Ustoz Voice Tutor (Left) + Synced 3-Sex Team Group Chat (Right) */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
            {/* 2. AI Ustoz Bilan Ovozli Örganiş */}
            <section className="rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col h-[590px]">
              <div className="px-4 sm:px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 bg-slate-50/70 dark:bg-[#0D1424]">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-emerald-500 text-slate-950 flex items-center justify-center shrink-0">
                    <Bot className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-slate-50 truncate">
                      {lang === 'uz'
                        ? 'AI Ustoz Bilan Ovozli Örganiş'
                        : 'Голосовой AI-наставник'}
                    </h2>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {lang === 'uz'
                        ? `Rustam aka bazasi (${cards.length} kartoçka) + mini-test`
                        : `База Рустам ака (${cards.length} карточек) + мини-тест`}
                    </p>
                  </div>
                </div>
                <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded-md bg-emerald-500/12 text-emerald-700 dark:text-emerald-300 border border-emerald-500/30 shrink-0">
                  {sardor.score}%
                </span>
              </div>

              <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3.5">
                {workerTutorMsgs.map((msg) => {
                  const isMe = msg.sender === 'worker';
                  const isSpeaking = speakingId === msg.id;
                  return (
                    <div
                      key={msg.id}
                      className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
                    >
                      <div
                        className={`max-w-[92%] rounded-2xl px-3.5 py-2.5 text-xs sm:text-[13px] leading-relaxed border ${
                          isMe
                            ? 'bg-emerald-500/15 dark:bg-emerald-500/20 border-emerald-500/35 text-slate-900 dark:text-slate-100 rounded-br-sm'
                            : 'bg-slate-100/90 dark:bg-[#161F31] border-slate-200 dark:border-slate-700/80 text-slate-800 dark:text-slate-100 rounded-bl-sm'
                        }`}
                      >
                        {msg.isVoice && (
                          <div className="flex items-center gap-2 mb-1.5 pb-1.5 border-b border-emerald-500/20">
                            <span className="text-[10px] font-mono font-bold uppercase text-emerald-700 dark:text-emerald-300">
                              🎤 {lang === 'uz' ? 'Ovozli' : 'Голос'}
                            </span>
                            <AudioWaveform active={false} tone="emerald" barCount={10} />
                            <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400">
                              {msg.duration || '0:04'}
                            </span>
                          </div>
                        )}

                        <p className="font-medium">{msg.text}</p>

                        {msg.steps && msg.steps.length > 0 && (
                          <ol className="mt-2 space-y-1.5 text-xs text-slate-700 dark:text-slate-200 list-decimal list-inside">
                            {msg.steps.map((st, i) => (
                              <li key={i}>{st}</li>
                            ))}
                          </ol>
                        )}

                        {msg.citation && (
                          <p className="mt-2 text-[10px] font-mono text-amber-700 dark:text-amber-300">
                            📌 {msg.citation}
                          </p>
                        )}

                        {/* Animated AI Voice Playback Bubble */}
                        {!isMe && msg.spokenText && (
                          <button
                            type="button"
                            onClick={() => triggerSpeak(msg.id, msg.spokenText!, true)}
                            className={`mt-2.5 inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg border text-[11px] font-semibold transition-colors cursor-pointer ${
                              isSpeaking
                                ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-800 dark:text-emerald-200'
                                : 'bg-white/80 dark:bg-[#0B1120]/80 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-emerald-500/50'
                            }`}
                          >
                            {isSpeaking ? (
                              <Square className="w-3 h-3 fill-current text-emerald-600 dark:text-emerald-400" />
                            ) : (
                              <Volume2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                            )}
                            <AudioWaveform active={isSpeaking} tone="emerald" barCount={9} />
                            <span className="font-mono text-[10px]">
                              {isSpeaking
                                ? lang === 'uz'
                                  ? 'AI gapirmoqda'
                                  : 'AI говорит'
                                : lang === 'uz'
                                ? 'Qayta tinglaş'
                                : 'Повторить'}
                            </span>
                          </button>
                        )}

                        {/* Interactive Safety Mini-Quiz to Boost Rating */}
                        {msg.quiz && (
                          <div className="mt-3 rounded-xl bg-white dark:bg-[#0B1120] border border-slate-200 dark:border-slate-700 p-3 space-y-2">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-[10px] font-mono font-bold uppercase text-amber-600 dark:text-amber-400">
                                {lang === 'uz'
                                  ? '⚡ MINI-TEST (+6 BALL)'
                                  : '⚡ МИНИ-ТЕСТ (+6 БАЛЛОВ)'}
                              </span>
                              {msg.quiz.selectedIndex !== null && (
                                <span
                                  className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded ${
                                    msg.quiz.selectedIndex === msg.quiz.correctIndex
                                      ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                                      : 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                                  }`}
                                >
                                  {msg.quiz.selectedIndex === msg.quiz.correctIndex
                                    ? `${lang === 'uz' ? 'Töğri' : 'Верно'} +6%`
                                    : `${lang === 'uz' ? 'Xato' : 'Ошибка'} -3%`}
                                </span>
                              )}
                            </div>
                            <p className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                              {msg.quiz.question}
                            </p>
                            <div className="space-y-1.5">
                              {msg.quiz.options.map((opt, idx) => {
                                const answered = msg.quiz!.selectedIndex !== null;
                                const isPicked = msg.quiz!.selectedIndex === idx;
                                const isRight = idx === msg.quiz!.correctIndex;
                                let optStyle =
                                  'bg-slate-50 dark:bg-[#161F31] border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-amber-500/60';
                                if (answered) {
                                  if (isRight) {
                                    optStyle =
                                      'bg-emerald-500/15 border-emerald-500/50 text-emerald-900 dark:text-emerald-200 font-semibold';
                                  } else if (isPicked) {
                                    optStyle =
                                      'bg-rose-500/15 border-rose-500/50 text-rose-900 dark:text-rose-200';
                                  } else {
                                    optStyle =
                                      'bg-slate-50/50 dark:bg-[#111827]/50 border-slate-200/60 dark:border-slate-800 text-slate-400';
                                  }
                                }
                                return (
                                  <button
                                    key={idx}
                                    type="button"
                                    disabled={answered}
                                    onClick={() => handleAnswerQuiz(msg.id, idx)}
                                    className={`w-full text-left px-2.5 py-2 rounded-lg border text-[11px] sm:text-xs transition-colors ${optStyle} ${
                                      answered ? 'cursor-default' : 'cursor-pointer'
                                    }`}
                                  >
                                    <span className="font-mono font-bold mr-1.5">
                                      {String.fromCharCode(65 + idx)}.
                                    </span>
                                    {opt}
                                  </button>
                                );
                              })}
                            </div>
                            {msg.quiz.selectedIndex !== null && (
                              <p className="text-[11px] text-slate-600 dark:text-slate-300 pt-1 border-t border-slate-200 dark:border-slate-800">
                                {msg.quiz.explanation}
                              </p>
                            )}
                          </div>
                        )}
                      </div>
                      <span className="text-[10px] font-mono text-slate-400 mt-1 px-1">
                        {isMe ? 'Sardor' : 'AI Ustoz'} · {msg.timestamp}
                      </span>
                    </div>
                  );
                })}

                {workerTutorBusy && (
                  <div className="flex items-center gap-2 px-3 py-2 rounded-xl bg-slate-100 dark:bg-[#161F31] border border-slate-200 dark:border-slate-700 w-fit text-xs text-slate-600 dark:text-slate-300">
                    <AudioWaveform active tone="emerald" barCount={6} />
                    <span>
                      {lang === 'uz'
                        ? 'AI Ustoz javob tayyorlamoqda...'
                        : 'AI-наставник готовит ответ...'}
                    </span>
                  </div>
                )}
                <div ref={workerTutorEndRef} />
              </div>

              <VoiceChatInput
                lang={lang}
                accent="emerald"
                busy={workerTutorBusy}
                micLabel={lang === 'uz' ? 'Ovoz bilan söraş' : 'Спросить голосом'}
                placeholder={
                  lang === 'uz'
                    ? 'Savolingizni ovozda ayting yoki yozing...'
                    : 'Задайте вопрос голосом или текстом...'
                }
                demoVoiceText={
                  lang === 'uz'
                    ? 'Konveyer ta’mirini nimadan boşlay?'
                    : 'С чего начать ремонт конвейера?'
                }
                chips={
                  lang === 'uz'
                    ? [
                        {
                          label: 'Konveyer ta’mirini nimadan boşlay?',
                          value: 'Konveyer ta’mirini nimadan boşlay?',
                        },
                        {
                          label: 'Rolikdan tutun çiqyapti',
                          value: 'Rolik ostidan tutun çiqyapti, nima qilay?',
                        },
                        {
                          label: `#${cards[0]?.number ?? 14}-kartoçka testi`,
                          value: `#${cards[0]?.number ?? 14}-kartoçka böyiça qisqa tuşuntiriş va test ber.`,
                        },
                      ]
                    : [
                        {
                          label: 'С чего начать ремонт конвейера?',
                          value: 'С чего начать ремонт конвейера?',
                        },
                        {
                          label: 'Дым из-под ролика',
                          value: 'Из-под ролика идёт дым, что делать?',
                        },
                        {
                          label: `Тест по карточке #${cards[0]?.number ?? 14}`,
                          value: `Объясни карточку #${cards[0]?.number ?? 14} и дай мини-тест.`,
                        },
                      ]
                }
                onSend={handleWorkerTutorSend}
              />
            </section>

            {/* 3. Synced 3-Sex Jamoa Guruhi (Worker Side) */}
            <section className="rounded-2xl bg-white dark:bg-[#111827] border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col h-[590px]">
              <div className="px-4 sm:px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3 bg-slate-50/70 dark:bg-[#0D1424]">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-amber-500/15 border border-amber-500/35 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                    <Users className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-slate-50 truncate">
                      {lang === 'uz'
                        ? '3-Sex Jamoa Guruhi'
                        : 'Группа 3-го цеха'}
                    </h2>
                    <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                      {lang === 'uz'
                        ? 'Rustam aka e’lonlari · Master Paneli bilan jonli sinxronlangan'
                        : 'Объявления Рустам ака · синхронизировано с панелью мастера'}
                    </p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1.5 text-[11px] font-mono text-emerald-600 dark:text-emerald-400 shrink-0">
                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                  <span>4 {lang === 'uz' ? 'onlayn' : 'онлайн'}</span>
                </span>
              </div>

              <div className="flex-1 overflow-y-auto px-4 py-4 space-y-3">
                {teamMsgs.map((m) => {
                  const isMe = m.senderRole === 'sardor';
                  const isMasterMsg = m.senderRole === 'master';
                  return (
                    <div
                      key={m.id}
                      className={`flex flex-col ${isMe ? 'items-end' : 'items-start'}`}
                    >
                      <div
                        className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-xs sm:text-[13px] leading-relaxed border ${
                          m.isAlert
                            ? 'bg-amber-500/15 border-amber-500/50 text-amber-950 dark:text-amber-100 rounded-bl-sm'
                            : isMe
                            ? 'bg-emerald-500/15 dark:bg-emerald-500/20 border-emerald-500/35 text-slate-900 dark:text-slate-100 rounded-br-sm'
                            : isMasterMsg
                            ? 'bg-amber-500/10 border-amber-500/30 text-slate-900 dark:text-slate-100 rounded-bl-sm'
                            : 'bg-slate-100 dark:bg-[#161F31] border-slate-200 dark:border-slate-700 text-slate-800 dark:text-slate-100 rounded-bl-sm'
                        }`}
                      >
                        {m.isVoice && (
                          <div className="flex items-center gap-2 mb-1 pb-1 border-b border-slate-300/40 dark:border-slate-600/40">
                            <span className="text-[10px] font-mono font-bold text-amber-700 dark:text-amber-300">
                              🎤 {m.duration || '0:05'}
                            </span>
                            <AudioWaveform
                              active={false}
                              tone={isMe ? 'emerald' : 'amber'}
                              barCount={9}
                            />
                          </div>
                        )}
                        <p>{m.text}</p>
                      </div>
                      <span className="text-[10px] font-mono text-slate-400 mt-1 px-1">
                        {m.senderName}
                        {m.badge ? ` (${m.badge})` : ''} · {m.timestamp}
                      </span>
                    </div>
                  );
                })}
                <div ref={teamEndRef} />
              </div>

              <VoiceChatInput
                lang={lang}
                accent="emerald"
                micLabel={lang === 'uz' ? 'Ovozli Xabar' : 'Голосовое'}
                placeholder={
                  lang === 'uz'
                    ? 'Rustam akaga javob yozing yoki ovoz yuboring...'
                    : 'Ответьте Рустам ака текстом или голосом...'
                }
                demoVoiceText={
                  lang === 'uz'
                    ? 'Tuşunarli, Rustam aka! Yangi kartoçkani öqidim, LOTO qulfini osib keyin işni boşlayman.'
                    : 'Понял, Рустам ака! Изучил новую карточку, начну работу только после установки замка LOTO.'
                }
                chips={
                  lang === 'uz'
                    ? [
                        {
                          label: 'Tuşunarli, Rustam aka!',
                          value: 'Tuşunarli, Rustam aka! LOTO qulfini tekşirdim.',
                        },
                        {
                          label: 'Mini-testni topşirdim',
                          value: `Rustam aka, AI Ustoz mini-testini topşirdim — reytingim hozir ${sardor.score}%.`,
                        },
                      ]
                    : [
                        {
                          label: 'Понял, Рустам ака!',
                          value: 'Понял, Рустам ака! Замок LOTO проверил.',
                        },
                        {
                          label: 'Прошёл мини-тест',
                          value: `Рустам ака, прошёл мини-тест у AI-наставника — мой рейтинг сейчас ${sardor.score}%.`,
                        },
                      ]
                }
                onSend={(t, v) => handleTeamSend(t, v, 'worker')}
              />
            </section>
          </div>
        </div>
      )}
    </div>
  );
}
