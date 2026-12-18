export type Level = 'comecando' | 'ja-corre' | 'experiente';
export type Sleep = 'bem' | 'mais-ou-menos' | 'mal';
export type Body = 'ok' | 'cansado' | 'dor-leve' | 'dor-forte';
export type Place = 'rua' | 'casa';
export type MissionType = 'corrida' | 'caminhada' | 'mobilidade' | 'fortalecimento' | 'descanso';

export interface Profile {
  name: string;
  level: Level;
  weeklyGoal: number;
  reminderEnabled: boolean;
  reminderHour: number;
  reminderMinute: number;
  reminderId: string | null;
  onboarded: boolean;
  challengeStart: string | null;
  companyName: string;
  companyColor: string;
  companySlogan: string;
  companyLogoUri: string | null;
  companyModeEnabled: boolean;
}

export interface CheckIn {
  sleep: Sleep;
  minutes: number;
  body: Body;
  place: Place;
}

export interface Mission {
  id: string;
  dateKey: string;
  type: MissionType;
  title: string;
  minutes: number;
  subtitle: string;
  reason: string;
  steps: string[];
  adapted: boolean;
  checkIn: CheckIn;
  createdAt: string;
}

export interface DayRecord {
  dateKey: string;
  mission: Mission;
  status: 'planejado' | 'concluido';
  completedAt?: string;
  actualMinutes?: number;
  effort?: number;
  note?: string;
  distanceKm?: number;
}

export interface AppState {
  profile: Profile;
  records: Record<string, DayRecord>;
}

export const defaultState: AppState = {
  profile: {
    name: '',
    level: 'comecando',
    weeklyGoal: 4,
    reminderEnabled: false,
    reminderHour: 7,
    reminderMinute: 0,
    reminderId: null,
    onboarded: false,
    challengeStart: null,
    companyName: 'Sua Assessoria',
    companyColor: '#22A447',
    companySlogan: 'Constância sem pressão',
    companyLogoUri: null,
    companyModeEnabled: false,
  },
  records: {},
};

export function dateKey(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseDateKey(key: string): Date {
  const [year, month, day] = key.split('-').map(Number);
  return new Date(year, month - 1, day);
}

export function addDays(date: Date, days: number): Date {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

export function startOfWeek(date = new Date()): Date {
  const day = date.getDay();
  const offset = day === 0 ? -6 : 1 - day;
  const monday = addDays(date, offset);
  monday.setHours(0, 0, 0, 0);
  return monday;
}

export function formatLongDate(date = new Date()): string {
  const text = new Intl.DateTimeFormat('pt-BR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  }).format(date);
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export function missionTypeLabel(type: MissionType): string {
  const labels: Record<MissionType, string> = {
    corrida: 'Corrida',
    caminhada: 'Caminhada',
    mobilidade: 'Mobilidade',
    fortalecimento: 'Fortalecimento',
    descanso: 'Descanso ativo',
  };
  return labels[type];
}

function stepsFor(type: MissionType, minutes: number): string[] {
  switch (type) {
    case 'corrida':
      return [
        'Comece andando por 3 minutos para aquecer.',
        'Corra leve, num ritmo em que você consegue conversar.',
        'Se apertar, caminhe 1 minuto e volte sem culpa.',
        'Termine andando devagar no último minuto.',
      ];
    case 'caminhada':
      return [
        'Comece num passo confortável por 2 minutos.',
        'Acelere um pouco, sem ficar sem fôlego.',
        'Mantenha os ombros relaxados e olhe para frente.',
        'Desacelere no final e respire fundo.',
      ];
    case 'mobilidade':
      return [
        'Gire pescoço, ombros e quadril com calma.',
        'Alongue panturrilhas, coxas e costas sem forçar.',
        'Faça movimentos lentos, respirando pelo nariz.',
        'Pare se qualquer movimento causar dor.',
      ];
    case 'fortalecimento':
      return [
        'Circuito leve: agachamento, apoio na parede e ponte de glúteo.',
        'Faça 40 segundos de cada exercício e descanse 20.',
        'Repita o circuito até completar o tempo.',
        'Técnica calma vale mais que velocidade.',
      ];
    case 'descanso':
      return [
        'Hoje cuidar também é descansar.',
        'Beba água, coma bem e tente dormir mais cedo.',
        'Se quiser, faça só uma caminhada bem leve dentro de casa.',
        `Use esses ${minutes} minutos sem cobrança.`,
      ];
  }
}

function makeMission(
  checkIn: CheckIn,
  type: MissionType,
  minutes: number,
  title: string,
  subtitle: string,
  reason: string,
  adapted: boolean,
): Mission {
  const today = dateKey();
  return {
    id: `${today}-${Date.now()}`,
    dateKey: today,
    type,
    title,
    minutes,
    subtitle,
    reason,
    steps: stepsFor(type, minutes),
    adapted,
    checkIn,
    createdAt: new Date().toISOString(),
  };
}

export function buildMission(checkIn: CheckIn, profile: Profile, yesterday?: DayRecord): Mission {
  const { sleep, minutes, body, place } = checkIn;
  const yesterdayWasHeavy =
    yesterday?.status === 'concluido' &&
    ((yesterday.effort ?? 0) >= 4 || (yesterday.actualMinutes ?? 0) >= 40);

  if (body === 'dor-forte') {
    return makeMission(
      checkIn,
      'descanso',
      10,
      'Descanso de verdade',
      'Sem treino hoje. Cuidar também conta.',
      'Você marcou dor forte ou mal-estar, então a missão é recuperar. Se persistir, procure um profissional de saúde.',
      true,
    );
  }

  if (yesterdayWasHeavy && (sleep === 'mal' || body !== 'ok')) {
    return makeMission(
      checkIn,
      place === 'casa' ? 'mobilidade' : 'caminhada',
      15,
      place === 'casa' ? '15 min de mobilidade' : '15 min de caminhada leve',
      'Ontem foi puxado. Hoje é para soltar o corpo.',
      'Seu corpo ainda está absorvendo o esforço de ontem. Leve hoje, constante amanhã.',
      true,
    );
  }

  if (sleep === 'mal' && (body === 'cansado' || body === 'dor-leve')) {
    return makeMission(
      checkIn,
      place === 'casa' ? 'mobilidade' : 'caminhada',
      12,
      place === 'casa' ? '12 min de mobilidade' : '12 min de caminhada leve',
      'Sono ruim pede gentileza, não cobrança.',
      'Você dormiu mal e o corpo está pedindo leveza. Essa missão mantém a rotina sem te quebrar.',
      true,
    );
  }

  if (place === 'casa') {
    if (minutes <= 15 || body !== 'ok' || sleep === 'mal') {
      return makeMission(
        checkIn,
        'mobilidade',
        Math.min(minutes, 15),
        `${Math.min(minutes, 15)} min de mobilidade`,
        'Em casa, sem equipamento e sem pressão.',
        'Hoje a missão cabe em casa. Chuva ou preguiça de sair não precisam cancelar o dia.',
        true,
      );
    }
    return makeMission(
      checkIn,
      'fortalecimento',
      Math.min(minutes, 30),
      `${Math.min(minutes, 30)} min de fortalecimento`,
      'Circuito curto, sem equipamento.',
      'Você tem tempo e está bem, mas prefere ficar em casa. Fortalecer também ajuda sua corrida.',
      true,
    );
  }

  if (minutes <= 10) {
    return makeMission(
      checkIn,
      'caminhada',
      10,
      '10 min de caminhada rápida',
      'Pouco tempo, missão cumprida do mesmo jeito.',
      'Dez minutos bem feitos valem mais que um treino perfeito que não acontece.',
      true,
    );
  }

  if (profile.level === 'comecando') {
    if (minutes >= 30 && sleep === 'bem' && body === 'ok' && !yesterdayWasHeavy) {
      return makeMission(
        checkIn,
        'caminhada',
        30,
        '30 min de caminhada com trotes',
        'Alterne 2 min andando e 1 min de trote leve.',
        'Você está bem e tem tempo. Os trotes entram aos poucos, sem cobrança de pace.',
        false,
      );
    }
    return makeMission(
      checkIn,
      'caminhada',
      Math.min(minutes, 25),
      `${Math.min(minutes, 25)} min de caminhada com trotes`,
      'Alterne caminhada e trote leve no seu ritmo.',
      'Para quem está começando, constância vem antes de distância.',
      minutes > 25,
    );
  }

  if (minutes >= 40 && sleep === 'bem' && body === 'ok' && !yesterdayWasHeavy) {
    return makeMission(
      checkIn,
      'corrida',
      40,
      profile.level === 'experiente' ? '40 min com intervalos leves' : '40 min de corrida leve',
      profile.level === 'experiente'
        ? 'Aqueça, faça blocos leves de ritmo e solte no final.'
        : 'Ritmo conversável do começo ao fim.',
      'Sono, corpo e tempo estão a favor hoje. É dia de aproveitar.',
      false,
    );
  }

  const runMinutes = Math.min(minutes, yesterdayWasHeavy ? 20 : 30);
  return makeMission(
    checkIn,
    'corrida',
    runMinutes,
    `${runMinutes} min de corrida leve`,
    'Sem cobrança de pace. Só caber no dia.',
    yesterdayWasHeavy
      ? 'Ontem foi puxado, então hoje a corrida fica mais curta.'
      : 'Tempo e corpo combinam com uma corrida leve hoje.',
    runMinutes !== minutes || yesterdayWasHeavy,
  );
}

export function lighterMission(mission: Mission): Mission {
  if (mission.type === 'descanso') return mission;

  const downgrade: Record<Exclude<MissionType, 'descanso'>, { type: MissionType; minutes: number; title: string }> = {
    corrida: {
      type: 'caminhada',
      minutes: Math.max(10, mission.minutes - 5),
      title: `${Math.max(10, mission.minutes - 5)} min de caminhada leve`,
    },
    caminhada: { type: 'mobilidade', minutes: 10, title: '10 min de mobilidade' },
    fortalecimento: { type: 'mobilidade', minutes: 12, title: '12 min de mobilidade' },
    mobilidade: { type: 'descanso', minutes: 10, title: 'Descanso de verdade' },
  };

  const next = downgrade[mission.type];
  return {
    ...mission,
    id: `${mission.dateKey}-${Date.now()}`,
    type: next.type,
    minutes: next.minutes,
    title: next.title,
    subtitle: 'Versão mais leve, mesma constância.',
    reason: 'Você pediu algo mais leve. Adaptar não quebra sua sequência.',
    steps: stepsFor(next.type, next.minutes),
    adapted: true,
    createdAt: new Date().toISOString(),
  };
}

export function flexibleStreak(records: Record<string, DayRecord>): number {
  let streak = 0;
  let cursor = new Date();
  if (records[dateKey(cursor)]?.status !== 'concluido') {
    cursor = addDays(cursor, -1);
  }
  while (records[dateKey(cursor)]?.status === 'concluido') {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

export interface Achievement {
  id: string;
  title: string;
  description: string;
  unlocked: boolean;
}

export function computeAchievements(
  records: Record<string, DayRecord>,
  weeklyGoal: number,
): Achievement[] {
  const completed = Object.values(records).filter((record) => record.status === 'concluido');
  const monday = startOfWeek();
  const weekCompleted = Array.from({ length: 7 }, (_, index) => dateKey(addDays(monday, index))).filter(
    (key) => records[key]?.status === 'concluido',
  ).length;
  const totalMinutes = completed.reduce(
    (sum, record) => sum + (record.actualMinutes ?? record.mission.minutes),
    0,
  );
  const streak = flexibleStreak(records);

  return [
    {
      id: 'primeiro-passo',
      title: 'Primeiro passo',
      description: 'Fechou o primeiro dia cuidado.',
      unlocked: completed.length >= 1,
    },
    {
      id: 'dia-ruim',
      title: 'Voltou no dia ruim',
      description: 'Adaptou a missão e mesmo assim cuidou do dia.',
      unlocked: completed.some((record) => record.mission.adapted),
    },
    {
      id: 'descanso-sem-culpa',
      title: 'Descanso sem culpa',
      description: 'Entendeu que descansar também é cuidar.',
      unlocked: completed.some((record) => record.mission.type === 'descanso'),
    },
    {
      id: 'meta-semana',
      title: 'Meta da semana',
      description: `Cuidou de ${weeklyGoal} dias nesta semana.`,
      unlocked: weekCompleted >= weeklyGoal,
    },
    {
      id: 'sequencia-3',
      title: 'Três dias seguidos',
      description: 'Três dias cuidando, um de cada vez.',
      unlocked: streak >= 3,
    },
    {
      id: 'sequencia-7',
      title: 'Uma semana de constância',
      description: 'Sete dias seguidos cuidando de você.',
      unlocked: streak >= 7,
    },
    {
      id: 'cem-minutos',
      title: '100 minutos de você',
      description: 'Somou 100 minutos de movimento e cuidado.',
      unlocked: totalMinutes >= 100,
    },
    {
      id: 'dez-dias',
      title: 'Dez dias cuidados',
      description: 'Dez dias que caberam na sua vida real.',
      unlocked: completed.length >= 10,
    },
  ];
}

export interface ConstancyLevel {
  name: string;
  nextAt: number | null;
  progress: number;
}

export function constancyLevel(totalDays: number): ConstancyLevel {
  const levels = [
    { name: 'Semente', at: 0 },
    { name: 'Broto', at: 3 },
    { name: 'Folha', at: 7 },
    { name: 'Árvore', at: 15 },
    { name: 'Floresta', at: 30 },
  ];
  let current = levels[0];
  let next: (typeof levels)[number] | null = null;
  for (let index = 0; index < levels.length; index += 1) {
    if (totalDays >= levels[index].at) {
      current = levels[index];
      next = levels[index + 1] ?? null;
    }
  }
  const progress = next
    ? Math.min(100, ((totalDays - current.at) / (next.at - current.at)) * 100)
    : 100;
  return { name: current.name, nextAt: next?.at ?? null, progress };
}

export function challengeProgress(
  records: Record<string, DayRecord>,
  challengeStart: string | null,
): { active: boolean; done: number; dayNumber: number; finished: boolean } {
  if (!challengeStart) return { active: false, done: 0, dayNumber: 0, finished: false };
  const start = parseDateKey(challengeStart);
  const today = parseDateKey(dateKey());
  const elapsedDays = Math.floor((today.getTime() - start.getTime()) / 86400000);
  const done = Array.from({ length: 7 }, (_, index) => dateKey(addDays(start, index))).filter(
    (key) => records[key]?.status === 'concluido',
  ).length;
  return {
    active: elapsedDays < 7,
    done,
    dayNumber: Math.min(7, Math.max(1, elapsedDays + 1)),
    finished: elapsedDays >= 7,
  };
}

const dailyPhrases = [
  'Hoje não precisa ser perfeito. Precisa ser possível.',
  'Um dia leve também é um dia cuidado.',
  'Constância é voltar, não nunca falhar.',
  'Seu ritmo de hoje é o ritmo certo de hoje.',
  'Pequenos passos, repetidos, viram caminho.',
  'Adaptar é inteligência, não desistência.',
  'Só hoje. Amanhã a gente monta de novo.',
];

export function phraseOfDay(date = new Date()): string {
  const start = new Date(date.getFullYear(), 0, 0);
  const dayOfYear = Math.floor((date.getTime() - start.getTime()) / 86400000);
  return dailyPhrases[dayOfYear % dailyPhrases.length];
}
