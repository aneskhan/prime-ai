/**
 * Copy for the whole app. Russian is the source language — the product targets
 * Kazakhstan first — with an English fallback for the store listing markets.
 *
 * Keys are typed, so a missing translation fails the build rather than
 * rendering a key at runtime.
 */

export const ru = {
  common: {
    appName: 'Prime AI',
    tagline: 'Узнай своё тело. Улучши форму.',
    cancel: 'Отмена',
    close: 'Закрыть',
    retry: 'Повторить',
    save: 'Сохранить',
    next: 'Далее',
    done: 'Готово',
    back: 'Назад',
    more: 'Подробнее',
    seeAll: 'Смотреть все',
    of10: '/10',
    cm: 'см',
    unavailable: '—',
  },

  tabs: {
    home: 'Главная',
    analysis: 'Анализ',
    scan: 'Скан',
    progress: 'Прогресс',
    profile: 'Профиль',
  },

  home: {
    greeting: (name: string) => `Привет, ${name} 👋`,
    titleLine1: 'Узнай свой',
    titleLine2: 'Prime Score',
    subtitle: 'AI анализирует пропорции тела и даёт персональные рекомендации',
    yourScore: 'Твой Prime Score',
    scanCta: 'Скан тела',
    lastAnalysis: 'Последний анализ',
    quickActions: 'Быстрые действия',
    emptyTitle: 'Ещё нет сканов',
    emptyBody: 'Сделай первый скан — это займёт меньше минуты.',
    actions: {
      history: 'История сканов',
      compare: 'Сравнение прогресса',
      advice: 'Рекомендации AI',
      nutrition: 'Советы по питанию',
    },
  },

  scan: {
    title: 'Скан тела',
    guideTitle: 'Встань прямо, руки слегка отведены',
    guideBody: 'Хорошее освещение. Камера на уровне груди.',
    instructions: 'Инструкция по съёмке',
    instructionsList: [
      'Поставь телефон на опору на уровне груди, в 2–3 метрах.',
      'Встань прямо, ступни на ширине плеч, вес на обеих ногах.',
      'Отведи руки от корпуса на 20–30° — так видно линию талии.',
      'Облегающая одежда или её отсутствие: свободная ткань искажает замер.',
      'Ровный свет спереди, однотонный фон, всё тело в кадре.',
    ],
    permissionTitle: 'Нужен доступ к камере',
    permissionBody: 'Съёмка и анализ проходят на устройстве. Фото никуда не отправляется.',
    permissionCta: 'Разрешить доступ',
    permissionDenied: 'Доступ запрещён. Включи камеру для Prime AI в настройках.',
    openSettings: 'Открыть настройки',
    fromGallery: 'Выбрать из галереи',
    analysing: 'Анализируем…',
    analysingSteps: [
      'Ищем тело в кадре',
      'Строим силуэт',
      'Считаем пропорции',
      'Формируем рекомендации',
    ],
    needProfileTitle: 'Укажи рост',
    needProfileBody:
      'Рост — единственная опора для перевода пикселей в сантиметры. Без него замеры невозможны.',
    needProfileCta: 'Заполнить профиль',
  },

  result: {
    title: 'Результат анализа',
    scoreCaption: (verdict: string) => verdict,
    verdicts: {
      excellent: 'Отличная форма!',
      good: 'Хорошая форма!',
      fair: 'Есть над чем работать',
      low: 'Начало положено',
    },
    potential: 'Есть потенциал 💪',
    proportions: 'Пропорции тела',
    metrics: {
      shoulderToWaist: 'Плечи / Талия',
      chestToWaist: 'Грудь / Талия',
      waistToHip: 'Талия / Бёдра',
      symmetry: 'Симметрия',
      muscleIndex: 'Мышечный индекс (оценка)',
      bodyFat: 'Процент жира (оценка)',
    },
    bodyTypeTitle: 'Тип телосложения',
    saveCta: 'Сохранить результат',
    savedToast: 'Скан сохранён',
    shareCta: 'Поделиться',
    estimateNote:
      'Обхваты и состав тела — оценка по одному фронтальному кадру, а не замер сантиметровой лентой.',
  },

  proportions: {
    title: 'Диаграмма пропорций',
    yourType: 'Твой тип',
    primeRange: 'Prime диапазон',
    howToImprove: 'Как улучшить ещё больше',
    seeRecommendations: 'Посмотреть рекомендации',
    sites: {
      shoulders: 'Плечи',
      chest: 'Грудь',
      waist: 'Талия',
      hips: 'Бёдра',
    },
  },

  progress: {
    title: 'Прогресс',
    dynamics: 'Динамика Prime Score',
    history: 'История сканов',
    allScans: 'Все сканы',
    ranges: { all: 'Все сканы', year: 'За год', halfYear: 'Полгода', quarter: '3 месяца' },
    emptyTitle: 'Пока нечего показывать',
    emptyBody: 'После второго скана здесь появится динамика.',
    delta: (value: string) => `${value} с прошлого скана`,
  },

  profile: {
    title: 'Профиль',
    personal: 'Данные для расчёта',
    name: 'Имя',
    sex: 'Пол',
    male: 'Мужской',
    female: 'Женский',
    height: 'Рост, см',
    heightShort: 'Рост',
    weight: 'Вес, кг',
    weightOptional: 'Вес, кг (необязательно)',
    birthYear: 'Год рождения',
    heightHint: 'Рост задаёт масштаб: ошибка в 2 см смещает все обхваты.',
    subscription: 'Подписка',
    dataSection: 'Данные',
    exportData: 'Экспортировать сканы',
    deleteAll: 'Удалить все сканы',
    deleteAllConfirm: 'Удалить все сканы? Это действие необратимо.',
    about: 'О приложении',
    language: 'Язык',
    privacy: 'Приватность',
    privacyBody:
      'Все вычисления идут на устройстве. Фотографии и замеры не покидают телефон и не отправляются на сервер.',
    version: 'Версия',
  },

  premium: {
    badge: 'Premium',
    free: 'Бесплатно',
    title: 'Prime AI Premium',
    subtitle: 'Полная аналитика тела и персональные планы',
    freeFeatures: ['Базовый анализ тела', 'Prime Score', 'История сканов'],
    premiumFeatures: [
      'Расширенная аналитика',
      'AI-рекомендации',
      'Персональные планы тренировок',
      'Отчёты о прогрессе',
      'Сравнение сканов',
    ],
    cta: 'Оформить Premium',
    restore: 'Восстановить покупку',
    lockedTitle: 'Только в Premium',
    lockedBody: 'Оформи Premium, чтобы открыть этот раздел.',
    scanLimitTitle: 'Лимит бесплатных сканов',
    scanLimitBody: (limit: number) =>
      `В бесплатной версии доступно ${limit} сканов в месяц. Premium снимает ограничение.`,
    notConfigured:
      'Покупки ещё не подключены к магазину. Подписка активируется локально для проверки интерфейса.',
    storeNotReady:
      'Подписка ещё не опубликована в Google Play. Оплата станет доступна после настройки магазина.',
    activeUntil: (date: string) => `Активна до ${date}`,
  },

  recommendations: {
    title: 'Рекомендации',
    subtitle: 'Приоритеты подобраны по твоим пропорциям',
    items: {
      narrowWaist: {
        title: 'Сделать талию уже',
        body: 'Удели внимание питанию и кардио: дефицит калорий плюс 2–3 сессии в неделю.',
      },
      widenShoulders: {
        title: 'Добавить ширины плечам и спине',
        body: 'Тяговые движения, подтягивания, средние дельты — 2 раза в неделю.',
      },
      buildChest: {
        title: 'Добавить объём груди',
        body: 'Жимы под разными углами и разводки, 8–12 повторений.',
      },
      improvePosture: {
        title: 'Улучшить осанку',
        body: 'Держи спину ровной, раскрывай грудь. Работа над задней дельтой и мобильностью.',
      },
      fixSymmetry: {
        title: 'Выровнять симметрию',
        body: 'Односторонние упражнения: гантели, выпады, тяги по одной руке.',
      },
      addLowerBody: {
        title: 'Добавить работы на низ тела',
        body: 'Приседания, тяги, ягодичный мостик — 2 раза в неделю.',
      },
      maintain: {
        title: 'Поддерживай текущую форму',
        body: 'Пропорции в целевом диапазоне. Держи объём тренировок и питание.',
      },
    },
  },

  bodyTypes: {
    invertedTriangle: {
      name: 'Перевёрнутый треугольник',
      body: 'Широкие плечи и узкая талия — идеальная V-форма. Отличная база для атлетического силуэта.',
    },
    hourglass: {
      name: 'Песочные часы',
      body: 'Плечи и бёдра сбалансированы, талия выражена. Гармоничные пропорции.',
    },
    rectangle: {
      name: 'Прямоугольник',
      body: 'Плечи, талия и бёдра близки по ширине. Работа над плечами и спиной даст форму.',
    },
    triangle: {
      name: 'Треугольник',
      body: 'Бёдра шире плеч. Развитие верха тела уравновесит силуэт.',
    },
    oval: {
      name: 'Овал',
      body: 'Основной объём в области талии. Приоритет — снижение процента жира.',
    },
  },

  quality: {
    title: 'Качество съёмки',
    warnings: {
      lowKeypointConfidence: 'Тело плохо распознано — попробуй более ровный свет и однотонный фон.',
      armsTouchingTorso: 'Руки прижаты к корпусу: линия талии оценена приблизительно.',
      bodyCropped: 'Тело обрезано кадром — встань дальше от камеры.',
      notFacingCamera: 'Развернись строго лицом к камере.',
      smallSubject: 'Ты слишком далеко: тело должно занимать большую часть кадра.',
      symmetryUnavailable: 'Симметрию оценить не удалось — отведи руки от корпуса.',
    },
  },

  errors: {
    noPersonDetected: 'Не нашли человека в кадре. Попробуй ещё раз.',
    poseIncomplete: 'Не видно корпус целиком. Встань дальше и повтори.',
    segmentationFailed: 'Не удалось выделить силуэт. Нужен более контрастный фон.',
    modelLoadFailed: 'Не удалось загрузить модель анализа.',
    imageDecodeFailed: 'Не удалось прочитать снимок.',
    unknown: 'Что-то пошло не так.',
    storage: 'Не удалось сохранить скан.',
  },

  onboarding: {
    skip: 'Пропустить',
    start: 'Начать',
    slides: [
      {
        title: 'Вес не отражает реальность',
        body: 'Весы и зеркало вводят в заблуждение. Пропорции — честнее.',
      },
      {
        title: 'Одно фото — полный разбор',
        body: 'Компьютерное зрение измеряет плечи, грудь, талию и бёдра меньше чем за минуту.',
      },
      {
        title: 'Всё остаётся на телефоне',
        body: 'Анализ идёт на устройстве. Фото не уходит в облако.',
      },
    ],
  },
};

export type Strings = typeof ru;

/**
 * English mirrors the Russian structure. Deliberately a full copy rather than a
 * partial override so `Strings` type-checks both locales identically.
 */
export const en: Strings = {
  common: {
    appName: 'Prime AI',
    tagline: 'Know your body. Improve your shape.',
    cancel: 'Cancel',
    close: 'Close',
    retry: 'Retry',
    save: 'Save',
    next: 'Next',
    done: 'Done',
    back: 'Back',
    more: 'Learn more',
    seeAll: 'See all',
    of10: '/10',
    cm: 'cm',
    unavailable: '—',
  },

  tabs: {
    home: 'Home',
    analysis: 'Analysis',
    scan: 'Scan',
    progress: 'Progress',
    profile: 'Profile',
  },

  home: {
    greeting: (name: string) => `Hi, ${name} 👋`,
    titleLine1: 'Discover your',
    titleLine2: 'Prime Score',
    subtitle: 'AI reads your body proportions and turns them into a plan',
    yourScore: 'Your Prime Score',
    scanCta: 'Scan body',
    lastAnalysis: 'Latest analysis',
    quickActions: 'Quick actions',
    emptyTitle: 'No scans yet',
    emptyBody: 'Take your first scan — it takes under a minute.',
    actions: {
      history: 'Scan history',
      compare: 'Compare progress',
      advice: 'AI recommendations',
      nutrition: 'Nutrition tips',
    },
  },

  scan: {
    title: 'Body scan',
    guideTitle: 'Stand tall, arms slightly out',
    guideBody: 'Even lighting. Camera at chest height.',
    instructions: 'Shooting guide',
    instructionsList: [
      'Prop the phone at chest height, 2–3 metres away.',
      'Stand straight, feet shoulder-width, weight on both legs.',
      'Hold your arms 20–30° away from your body so the waist is visible.',
      'Wear fitted clothing or none — loose fabric distorts the measurement.',
      'Flat frontal light, plain background, whole body in frame.',
    ],
    permissionTitle: 'Camera access needed',
    permissionBody: 'Capture and analysis happen on device. The photo never leaves your phone.',
    permissionCta: 'Allow access',
    permissionDenied: 'Access denied. Enable the camera for Prime AI in Settings.',
    openSettings: 'Open Settings',
    fromGallery: 'Choose from gallery',
    analysing: 'Analysing…',
    analysingSteps: [
      'Finding the body',
      'Building the silhouette',
      'Measuring proportions',
      'Preparing recommendations',
    ],
    needProfileTitle: 'Add your height',
    needProfileBody:
      'Height is the only reference that turns pixels into centimetres. Without it there is nothing to measure against.',
    needProfileCta: 'Complete profile',
  },

  result: {
    title: 'Analysis result',
    scoreCaption: (verdict: string) => verdict,
    verdicts: {
      excellent: 'Excellent shape!',
      good: 'Good shape!',
      fair: 'Room to work',
      low: 'A start has been made',
    },
    potential: 'There is potential 💪',
    proportions: 'Body proportions',
    metrics: {
      shoulderToWaist: 'Shoulders / Waist',
      chestToWaist: 'Chest / Waist',
      waistToHip: 'Waist / Hips',
      symmetry: 'Symmetry',
      muscleIndex: 'Muscle index (est.)',
      bodyFat: 'Body fat (est.)',
    },
    bodyTypeTitle: 'Body type',
    saveCta: 'Save result',
    savedToast: 'Scan saved',
    shareCta: 'Share',
    estimateNote:
      'Girths and composition are estimated from a single frontal frame, not measured with a tape.',
  },

  proportions: {
    title: 'Proportion chart',
    yourType: 'Your type',
    primeRange: 'Prime range',
    howToImprove: 'How to improve further',
    seeRecommendations: 'See recommendations',
    sites: { shoulders: 'Shoulders', chest: 'Chest', waist: 'Waist', hips: 'Hips' },
  },

  progress: {
    title: 'Progress',
    dynamics: 'Prime Score over time',
    history: 'Scan history',
    allScans: 'All scans',
    ranges: { all: 'All scans', year: 'Past year', halfYear: '6 months', quarter: '3 months' },
    emptyTitle: 'Nothing to show yet',
    emptyBody: 'Your trend appears after the second scan.',
    delta: (value: string) => `${value} since last scan`,
  },

  profile: {
    title: 'Profile',
    personal: 'Measurement inputs',
    name: 'Name',
    sex: 'Sex',
    male: 'Male',
    female: 'Female',
    height: 'Height, cm',
    heightShort: 'Height',
    weight: 'Weight, kg',
    weightOptional: 'Weight, kg (optional)',
    birthYear: 'Year of birth',
    heightHint: 'Height sets the scale: a 2 cm error shifts every girth.',
    subscription: 'Subscription',
    dataSection: 'Data',
    exportData: 'Export scans',
    deleteAll: 'Delete all scans',
    deleteAllConfirm: 'Delete every scan? This cannot be undone.',
    about: 'About',
    language: 'Language',
    privacy: 'Privacy',
    privacyBody:
      'Everything is computed on device. Photos and measurements never leave your phone.',
    version: 'Version',
  },

  premium: {
    badge: 'Premium',
    free: 'Free',
    title: 'Prime AI Premium',
    subtitle: 'Full body analytics and personal plans',
    freeFeatures: ['Basic body analysis', 'Prime Score', 'Scan history'],
    premiumFeatures: [
      'Advanced analytics',
      'AI recommendations',
      'Personal training plans',
      'Progress reports',
      'Scan comparison',
    ],
    cta: 'Get Premium',
    restore: 'Restore purchase',
    lockedTitle: 'Premium only',
    lockedBody: 'Upgrade to Premium to open this section.',
    scanLimitTitle: 'Free scan limit',
    scanLimitBody: (limit: number) =>
      `The free plan includes ${limit} scans per month. Premium removes the cap.`,
    notConfigured:
      'Store purchases are not wired up yet. The subscription is toggled locally so the UI can be reviewed.',
    storeNotReady:
      'The subscription is not live in Google Play yet. Purchases will be available once the store is set up.',
    activeUntil: (date: string) => `Active until ${date}`,
  },

  recommendations: {
    title: 'Recommendations',
    subtitle: 'Ordered by what your proportions need most',
    items: {
      narrowWaist: {
        title: 'Bring the waist in',
        body: 'Focus on nutrition and cardio: a calorie deficit plus 2–3 sessions a week.',
      },
      widenShoulders: {
        title: 'Widen shoulders and back',
        body: 'Rows, pull-ups and lateral raises, twice a week.',
      },
      buildChest: { title: 'Build chest volume', body: 'Presses at varied angles and flyes, 8–12 reps.' },
      improvePosture: {
        title: 'Improve posture',
        body: 'Keep the spine tall and the chest open. Rear delts and thoracic mobility.',
      },
      fixSymmetry: {
        title: 'Even out symmetry',
        body: 'Unilateral work: dumbbells, lunges, single-arm rows.',
      },
      addLowerBody: {
        title: 'Add lower-body work',
        body: 'Squats, hinges and glute bridges, twice a week.',
      },
      maintain: {
        title: 'Hold your current shape',
        body: 'Proportions sit in the target range. Keep training volume and nutrition steady.',
      },
    },
  },

  bodyTypes: {
    invertedTriangle: {
      name: 'Inverted triangle',
      body: 'Broad shoulders over a narrow waist — the classic V-taper and a strong athletic base.',
    },
    hourglass: {
      name: 'Hourglass',
      body: 'Shoulders and hips balanced with a defined waist. Harmonious proportions.',
    },
    rectangle: {
      name: 'Rectangle',
      body: 'Shoulders, waist and hips are close in width. Shoulder and back work will shape it.',
    },
    triangle: {
      name: 'Triangle',
      body: 'Hips wider than shoulders. Upper-body development will balance the silhouette.',
    },
    oval: {
      name: 'Oval',
      body: 'Volume concentrated at the waist. Lowering body fat is the priority.',
    },
  },

  quality: {
    title: 'Capture quality',
    warnings: {
      lowKeypointConfidence: 'The body read poorly — try flatter light and a plain background.',
      armsTouchingTorso: 'Arms pressed to the body: the waistline is approximate.',
      bodyCropped: 'The body is cut off by the frame — step further back.',
      notFacingCamera: 'Turn to face the camera squarely.',
      smallSubject: 'Too far away: your body should fill most of the frame.',
      symmetryUnavailable: 'Symmetry could not be judged — move your arms away from your body.',
    },
  },

  errors: {
    noPersonDetected: 'No person found in the frame. Try again.',
    poseIncomplete: 'The torso is not fully visible. Step back and retry.',
    segmentationFailed: 'Could not isolate the silhouette. Use a higher-contrast background.',
    modelLoadFailed: 'The analysis model failed to load.',
    imageDecodeFailed: 'Could not read the photo.',
    unknown: 'Something went wrong.',
    storage: 'Could not save the scan.',
  },

  onboarding: {
    skip: 'Skip',
    start: 'Get started',
    slides: [
      { title: 'Weight hides the truth', body: 'Scales and mirrors mislead. Proportions do not.' },
      {
        title: 'One photo, full read-out',
        body: 'Computer vision measures shoulders, chest, waist and hips in under a minute.',
      },
      { title: 'It stays on your phone', body: 'Analysis runs on device. Nothing is uploaded.' },
    ],
  },
};

/** Kazakh, informal register to match the Russian source. */
export const kk: Strings = {
  common: {
    appName: 'Prime AI',
    tagline: 'Денеңді танып біл. Пішініңді жақсарт.',
    cancel: 'Болдырмау',
    close: 'Жабу',
    retry: 'Қайталау',
    save: 'Сақтау',
    next: 'Әрі қарай',
    done: 'Дайын',
    back: 'Артқа',
    more: 'Толығырақ',
    seeAll: 'Барлығын көру',
    of10: '/10',
    cm: 'см',
    unavailable: '—',
  },

  tabs: {
    home: 'Басты',
    analysis: 'Талдау',
    scan: 'Скан',
    progress: 'Прогресс',
    profile: 'Профиль',
  },

  home: {
    greeting: (name: string) => `Сәлем, ${name} 👋`,
    titleLine1: 'Өз деңгейіңді біл —',
    titleLine2: 'Prime Score',
    subtitle: 'AI дене пропорцияларыңды талдап, жеке ұсыныстар береді',
    yourScore: 'Сенің Prime Score',
    scanCta: 'Дене сканы',
    lastAnalysis: 'Соңғы талдау',
    quickActions: 'Жылдам әрекеттер',
    emptyTitle: 'Әзірге скан жоқ',
    emptyBody: 'Алғашқы сканды жаса — бір минуттан аз уақыт алады.',
    actions: {
      history: 'Скан тарихы',
      compare: 'Прогресті салыстыру',
      advice: 'AI ұсыныстары',
      nutrition: 'Тамақтану кеңестері',
    },
  },

  scan: {
    title: 'Дене сканы',
    guideTitle: 'Түзу тұр, қолдарыңды сәл алшақтат',
    guideBody: 'Жарық жақсы болсын. Камера кеуде деңгейінде.',
    instructions: 'Түсіру нұсқаулығы',
    instructionsList: [
      'Телефонды кеуде деңгейіне, 2–3 метр қашықтыққа орнат.',
      'Түзу тұр, аяқтарың иық енінде, салмақ екі аяққа бірдей.',
      'Қолдарыңды денеден 20–30°-қа алшақтат — бел сызығы көрінуі керек.',
      'Денеге қонымды киім ки: кең киім өлшемді бұрмалайды.',
      'Алдыңғы жақтан біркелкі жарық, бір түсті фон, бүкіл дене кадрда.',
    ],
    permissionTitle: 'Камераға рұқсат керек',
    permissionBody: 'Түсіру мен талдау құрылғыда өтеді. Фото ешқайда жіберілмейді.',
    permissionCta: 'Рұқсат беру',
    permissionDenied: 'Рұқсат жоқ. Баптауларда Prime AI үшін камераны қос.',
    openSettings: 'Баптауларды ашу',
    fromGallery: 'Галереядан таңдау',
    analysing: 'Талдап жатырмыз…',
    analysingSteps: [
      'Кадрдан дене іздеп жатырмыз',
      'Силуэт құрып жатырмыз',
      'Пропорцияларды есептеп жатырмыз',
      'Ұсыныстар дайындап жатырмыз',
    ],
    needProfileTitle: 'Бойыңды көрсет',
    needProfileBody:
      'Бой — пиксельді сантиметрге айналдыратын жалғыз тірек. Онсыз өлшеу мүмкін емес.',
    needProfileCta: 'Профильді толтыру',
  },

  result: {
    title: 'Талдау нәтижесі',
    scoreCaption: (verdict: string) => verdict,
    verdicts: {
      excellent: 'Тамаша форма!',
      good: 'Жақсы форма!',
      fair: 'Жұмыс істейтін тұстар бар',
      low: 'Бастама жасалды',
    },
    potential: 'Әлеует бар 💪',
    proportions: 'Дене пропорциялары',
    metrics: {
      shoulderToWaist: 'Иық / Бел',
      chestToWaist: 'Кеуде / Бел',
      waistToHip: 'Бел / Жамбас',
      symmetry: 'Симметрия',
      muscleIndex: 'Бұлшықет индексі (бағалау)',
      bodyFat: 'Май пайызы (бағалау)',
    },
    bodyTypeTitle: 'Дене бітімі',
    saveCta: 'Нәтижені сақтау',
    savedToast: 'Скан сақталды',
    shareCta: 'Бөлісу',
    estimateNote:
      'Өлшемдер мен дене құрамы — бір фронталды кадр бойынша бағалау, сантиметр таспамен өлшеу емес.',
  },

  proportions: {
    title: 'Пропорциялар диаграммасы',
    yourType: 'Сенің типің',
    primeRange: 'Prime диапазоны',
    howToImprove: 'Қалай одан әрі жақсартуға болады',
    seeRecommendations: 'Ұсыныстарды көру',
    sites: { shoulders: 'Иық', chest: 'Кеуде', waist: 'Бел', hips: 'Жамбас' },
  },

  progress: {
    title: 'Прогресс',
    dynamics: 'Prime Score динамикасы',
    history: 'Скан тарихы',
    allScans: 'Барлық скандар',
    ranges: { all: 'Барлық скандар', year: 'Бір жыл', halfYear: 'Жарты жыл', quarter: '3 ай' },
    emptyTitle: 'Әзірге көрсететін ештеңе жоқ',
    emptyBody: 'Екінші сканнан кейін мұнда динамика пайда болады.',
    delta: (value: string) => `${value} өткен сканнан бері`,
  },

  profile: {
    title: 'Профиль',
    personal: 'Есептеу деректері',
    name: 'Аты',
    sex: 'Жынысы',
    male: 'Ер',
    female: 'Әйел',
    height: 'Бой, см',
    heightShort: 'Бой',
    weight: 'Салмақ, кг',
    weightOptional: 'Салмақ, кг (міндетті емес)',
    birthYear: 'Туған жылы',
    heightHint: 'Бой масштабты анықтайды: 2 см қателік барлық өлшемді ығыстырады.',
    subscription: 'Жазылым',
    dataSection: 'Деректер',
    exportData: 'Скандарды экспорттау',
    deleteAll: 'Барлық сканды өшіру',
    deleteAllConfirm: 'Барлық сканды өшіру керек пе? Бұл әрекетті қайтару мүмкін емес.',
    about: 'Қолданба туралы',
    language: 'Тіл',
    privacy: 'Құпиялылық',
    privacyBody:
      'Барлық есептеулер құрылғыда жүреді. Фотолар мен өлшемдер телефоннан шықпайды және серверге жіберілмейді.',
    version: 'Нұсқа',
  },

  premium: {
    badge: 'Premium',
    free: 'Тегін',
    title: 'Prime AI Premium',
    subtitle: 'Толық дене аналитикасы және жеке жоспарлар',
    freeFeatures: ['Базалық дене талдауы', 'Prime Score', 'Скан тарихы'],
    premiumFeatures: [
      'Кеңейтілген аналитика',
      'AI ұсыныстары',
      'Жеке жаттығу жоспарлары',
      'Прогресс есептері',
      'Скандарды салыстыру',
    ],
    cta: 'Premium алу',
    restore: 'Сатып алуды қалпына келтіру',
    lockedTitle: 'Тек Premium-да',
    lockedBody: 'Бұл бөлімді ашу үшін Premium рәсімде.',
    scanLimitTitle: 'Тегін скан лимиті',
    scanLimitBody: (limit: number) =>
      `Тегін нұсқада айына ${limit} скан қолжетімді. Premium шектеуді алып тастайды.`,
    notConfigured:
      'Сатып алулар дүкенге әлі қосылмаған. Жазылым интерфейсті тексеру үшін жергілікті түрде қосылады.',
    storeNotReady:
      'Жазылым Google Play-де әлі жарияланбаған. Төлем дүкен бапталғаннан кейін қолжетімді болады.',
    activeUntil: (date: string) => `${date} дейін белсенді`,
  },

  recommendations: {
    title: 'Ұсыныстар',
    subtitle: 'Басымдықтар сенің пропорцияларыңа қарай іріктелген',
    items: {
      narrowWaist: {
        title: 'Белді жіңішкерту',
        body: 'Тамақтану мен кардиоға көңіл бөл: калория тапшылығы және аптасына 2–3 жаттығу.',
      },
      widenShoulders: {
        title: 'Иық пен арқаны кеңейту',
        body: 'Тарту қозғалыстары, тартылу, орта дельта — аптасына 2 рет.',
      },
      buildChest: {
        title: 'Кеудеге көлем қосу',
        body: 'Әртүрлі бұрыштағы жимдер мен разводкалар, 8–12 қайталау.',
      },
      improvePosture: {
        title: 'Мүсінді түзеу',
        body: 'Арқаңды түзу ұста, кеудеңді аш. Артқы дельта мен мобильділікке жұмыс.',
      },
      fixSymmetry: {
        title: 'Симметрияны теңестіру',
        body: 'Бір жақты жаттығулар: гантельдер, выпадтар, бір қолмен тарту.',
      },
      addLowerBody: {
        title: 'Аяққа жұмыс қосу',
        body: 'Отырып-тұру, тартулар, жамбас көпіршесі — аптасына 2 рет.',
      },
      maintain: {
        title: 'Қазіргі форманы сақта',
        body: 'Пропорциялар мақсатты диапазонда. Жаттығу көлемі мен тамақтануды осы қалпында ұста.',
      },
    },
  },

  bodyTypes: {
    invertedTriangle: {
      name: 'Төңкерілген үшбұрыш',
      body: 'Кең иық пен жіңішке бел — мінсіз V-пішін. Атлетикалық силуэтке тамаша негіз.',
    },
    hourglass: {
      name: 'Құм сағат',
      body: 'Иық пен жамбас теңгерілген, бел айқын. Үйлесімді пропорциялар.',
    },
    rectangle: {
      name: 'Тіктөртбұрыш',
      body: 'Иық, бел және жамбас ені жақын. Иық пен арқаға жұмыс пішін береді.',
    },
    triangle: {
      name: 'Үшбұрыш',
      body: 'Жамбас иықтан кең. Дененің үстіңгі бөлігін дамыту силуэтті теңестіреді.',
    },
    oval: {
      name: 'Сопақша',
      body: 'Негізгі көлем бел аймағында. Басымдық — май пайызын азайту.',
    },
  },

  quality: {
    title: 'Түсіру сапасы',
    warnings: {
      lowKeypointConfidence: 'Дене нашар танылды — біркелкі жарық пен бір түсті фон қолданып көр.',
      armsTouchingTorso: 'Қолдар денеге қысылған: бел сызығы шамамен бағаланды.',
      bodyCropped: 'Дене кадрға сыймай қалды — камерадан алысырақ тұр.',
      notFacingCamera: 'Камераға тура қарап тұр.',
      smallSubject: 'Тым алыссың: дене кадрдың көп бөлігін алуы керек.',
      symmetryUnavailable: 'Симметрияны бағалау мүмкін болмады — қолдарыңды денеден алшақтат.',
    },
  },

  errors: {
    noPersonDetected: 'Кадрдан адам табылмады. Қайталап көр.',
    poseIncomplete: 'Дене толық көрінбейді. Алысырақ тұрып, қайтала.',
    segmentationFailed: 'Силуэтті бөліп алу мүмкін болмады. Контрасты фон керек.',
    modelLoadFailed: 'Талдау моделін жүктеу мүмкін болмады.',
    imageDecodeFailed: 'Суретті оқу мүмкін болмады.',
    unknown: 'Бірдеңе дұрыс болмады.',
    storage: 'Сканды сақтау мүмкін болмады.',
  },

  onboarding: {
    skip: 'Өткізіп жіберу',
    start: 'Бастау',
    slides: [
      {
        title: 'Салмақ шындықты көрсетпейді',
        body: 'Таразы мен айна алдайды. Пропорциялар — шыншыл.',
      },
      {
        title: 'Бір фото — толық талдау',
        body: 'Компьютерлік көру иық, кеуде, бел мен жамбасты бір минуттан аз уақытта өлшейді.',
      },
      {
        title: 'Бәрі телефонда қалады',
        body: 'Талдау құрылғыда жүреді. Фото бұлтқа кетпейді.',
      },
    ],
  },
};
