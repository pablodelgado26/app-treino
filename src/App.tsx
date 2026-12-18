import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as FileSystem from 'expo-file-system/legacy';
import * as Haptics from 'expo-haptics';
import * as ImagePicker from 'expo-image-picker';
import * as Sharing from 'expo-sharing';
import { StatusBar } from 'expo-status-bar';
import {
  ComponentRef,
  createContext,
  ReactNode,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  ActivityIndicator,
  Alert,
  Animated,
  Easing,
  Image,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { captureRef } from 'react-native-view-shot';

import {
  addDays,
  AppState,
  Body,
  buildMission,
  challengeProgress,
  CheckIn,
  computeAchievements,
  constancyLevel,
  dateKey,
  DayRecord,
  defaultState,
  flexibleStreak,
  formatLongDate,
  Level,
  lighterMission,
  MissionType,
  missionTypeLabel,
  parseDateKey,
  phraseOfDay,
  Place,
  Profile,
  Sleep,
  startOfWeek,
} from './logic';
import { cancelReminder, scheduleDailyReminder } from './notifications';

const STORAGE_KEY = '@so-hoje/state-v1';
const GREEN = '#22A447';
const INK = '#17211A';
const MUTED = '#68736B';
const BG = '#FAFAF7';
const CARD = '#FFFFFF';
const SOFT = '#EAF6ED';
const BORDER = '#E3E9E2';

type Tab = 'hoje' | 'semana' | 'progresso' | 'empresa' | 'voce';
type IconName = keyof typeof Ionicons.glyphMap;

const levelOptions: { value: Level; label: string; hint: string }[] = [
  { value: 'comecando', label: 'Começando', hint: 'Caminhada e trotes leves' },
  { value: 'ja-corre', label: 'Já corro', hint: 'Corridas leves regulares' },
  { value: 'experiente', label: 'Experiente', hint: 'Intervalos quando o dia permite' },
];

type AppTheme = {
  brand: string;
  styles: ReturnType<typeof createStyles>;
};

const ThemeContext = createContext<AppTheme>({
  brand: GREEN,
  styles: createStyles(GREEN, SOFT),
});

function BrandLogo({
  size,
  radius,
  brand,
  name,
  logoUri,
  companyMode,
}: {
  size: number;
  radius: number;
  brand: string;
  name: string;
  logoUri: string | null;
  companyMode: boolean;
}) {
  if (companyMode && logoUri) {
    return (
      <Image
        source={logoUri === 'exemplo' ? require('../assets/icon.png') : { uri: logoUri }}
        style={{ width: size, height: size, borderRadius: radius }}
        resizeMode="cover"
      />
    );
  }
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: radius,
        backgroundColor: brand,
        alignItems: 'center',
        justifyContent: 'center',
        overflow: 'hidden',
      }}>
      {companyMode ? (
        <Text style={{ fontSize: size * 0.46, fontWeight: '900', color: '#fff' }}>
          {(name.trim()[0] ?? 'E').toUpperCase()}
        </Text>
      ) : (
        <Ionicons name="leaf" size={size * 0.56} color="#fff" />
      )}
    </View>
  );
}

function hapticSelection() {
  Haptics.selectionAsync().catch(() => undefined);
}

function hapticImpact() {
  Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
}

function hapticSuccess() {
  Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
}

function FadeIn({ children, delay = 0 }: { children: ReactNode; delay?: number }) {
  const opacity = useState(() => new Animated.Value(0))[0];
  const translateY = useState(() => new Animated.Value(14))[0];

  useEffect(() => {
    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 420,
        delay,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.timing(translateY, {
        toValue: 0,
        duration: 420,
        delay,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();
  }, [delay, opacity, translateY]);

  return <Animated.View style={{ opacity, transform: [{ translateY }] }}>{children}</Animated.View>;
}

function OpeningSplash({
  onDone,
  appName,
  slogan,
  logoUri,
  companyMode,
}: {
  onDone: () => void;
  appName: string;
  slogan: string;
  logoUri: string | null;
  companyMode: boolean;
}) {
  const { brand, styles } = useContext(ThemeContext);
  const scale = useState(() => new Animated.Value(0.68))[0];
  const opacity = useState(() => new Animated.Value(0))[0];
  const leafRotate = useState(() => new Animated.Value(0))[0];
  const textOpacity = useState(() => new Animated.Value(0))[0];
  const textY = useState(() => new Animated.Value(16))[0];

  useEffect(() => {
    Animated.sequence([
      Animated.parallel([
        Animated.spring(scale, { toValue: 1, friction: 6, tension: 70, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 1, duration: 450, useNativeDriver: true }),
        Animated.timing(leafRotate, {
          toValue: 1,
          duration: 900,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]),
      Animated.parallel([
        Animated.timing(textOpacity, { toValue: 1, duration: 450, useNativeDriver: true }),
        Animated.timing(textY, {
          toValue: 0,
          duration: 450,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]),
      Animated.delay(950),
      Animated.timing(opacity, { toValue: 0, duration: 450, useNativeDriver: true }),
    ]).start(() => onDone());
  }, [leafRotate, onDone, opacity, scale, textOpacity, textY]);

  const rotate = leafRotate.interpolate({ inputRange: [0, 1], outputRange: ['-16deg', '0deg'] });

  return (
    <Animated.View style={[styles.openingSplash, { opacity }]}>
      <Animated.View style={{ transform: [{ scale }, { rotate }] }}>
        <BrandLogo
          size={112}
          radius={36}
          brand={brand}
          name={appName}
          logoUri={logoUri}
          companyMode={companyMode}
        />
      </Animated.View>
      <Animated.View
        style={{ opacity: textOpacity, transform: [{ translateY: textY }], alignItems: 'center', gap: 8 }}>
        <Text style={[styles.openingTitle, { textAlign: 'center', paddingHorizontal: 28 }]}>{appName}</Text>
        <Text style={styles.openingSubtitle}>{slogan}</Text>
      </Animated.View>
    </Animated.View>
  );
}

function ConfettiLeaves() {
  const { brand, styles } = useContext(ThemeContext);
  const pieces = useMemo(
    () =>
      Array.from({ length: 22 }, (_, index) => ({
        left: `${(index * 47) % 100}%`,
        delay: (index % 7) * 90,
        size: 7 + (index % 4) * 3,
        color: [brand, '#FFD166', brand, '#8FD6A2'][index % 4],
        drift: ((index % 5) - 2) * 14,
      })),
    [brand],
  );
  const progress = useState(() => new Animated.Value(0))[0];

  useEffect(() => {
    Animated.timing(progress, {
      toValue: 1,
      duration: 1600,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [progress]);

  return (
    <View pointerEvents="none" style={styles.confettiLayer}>
      {pieces.map((piece, index) => {
        const translateY = progress.interpolate({
          inputRange: [0, 1],
          outputRange: [-20, 240],
        });
        const translateX = progress.interpolate({
          inputRange: [0, 1],
          outputRange: [0, piece.drift],
        });
        const rotate = progress.interpolate({
          inputRange: [0, 1],
          outputRange: ['0deg', `${180 + index * 24}deg`],
        });
        const opacity = progress.interpolate({
          inputRange: [0, 0.75, 1],
          outputRange: [1, 1, 0],
        });
        return (
          <Animated.View
            key={index}
            style={[
              styles.confettiPiece,
              {
                left: piece.left as `${number}%`,
                width: piece.size,
                height: piece.size * 0.55,
                backgroundColor: piece.color,
                opacity,
                transform: [{ translateY }, { translateX }, { rotate }],
              },
            ]}
          />
        );
      })}
    </View>
  );
}

function Chip({
  label,
  icon,
  selected,
  onPress,
}: {
  label: string;
  icon?: IconName;
  selected: boolean;
  onPress: () => void;
}) {
  const { brand, styles } = useContext(ThemeContext);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={() => {
        hapticSelection();
        onPress();
      }}
      style={({ pressed }) => [
        styles.chip,
        selected && styles.chipSelected,
        pressed && styles.pressed,
      ]}>
      {icon ? <Ionicons name={icon} size={17} color={selected ? '#fff' : brand} /> : null}
      <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{label}</Text>
      {selected ? <Ionicons name="checkmark-circle" size={16} color="#fff" /> : null}
    </Pressable>
  );
}

function SectionLabel({ children }: { children: string }) {
  const { styles } = useContext(ThemeContext);
  return <Text style={styles.sectionLabel}>{children}</Text>;
}

function PrimaryButton({
  label,
  icon,
  onPress,
  disabled,
  color,
}: {
  label: string;
  icon?: IconName;
  onPress: () => void;
  disabled?: boolean;
  color?: string;
}) {
  const { brand, styles } = useContext(ThemeContext);
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={() => {
        hapticImpact();
        onPress();
      }}
      style={({ pressed }) => [
        styles.primaryButton,
        { backgroundColor: color ?? brand },
        disabled && styles.buttonDisabled,
        pressed && styles.pressed,
      ]}>
      <Text style={styles.primaryButtonText}>{label}</Text>
      {icon ? <Ionicons name={icon} size={20} color="#fff" /> : null}
    </Pressable>
  );
}

function GhostButton({ label, icon, onPress }: { label: string; icon?: IconName; onPress: () => void }) {
  const { brand, styles } = useContext(ThemeContext);
  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => {
        hapticSelection();
        onPress();
      }}
      style={({ pressed }) => [styles.ghostButton, pressed && styles.pressed]}>
      {icon ? <Ionicons name={icon} size={18} color={brand} /> : null}
      <Text style={styles.ghostButtonText}>{label}</Text>
    </Pressable>
  );
}

function missionIcon(type: MissionType): IconName {
  const icons: Record<MissionType, IconName> = {
    corrida: 'flash-outline',
    caminhada: 'walk-outline',
    mobilidade: 'leaf-outline',
    fortalecimento: 'barbell-outline',
    descanso: 'bed-outline',
  };
  return icons[type];
}

function formatTimer(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

function exampleRecord(offset: number, type: MissionType, minutes: number, effort: number): DayRecord {
  const date = addDays(new Date(), offset);
  const key = dateKey(date);
  const titles: Record<MissionType, string> = {
    corrida: `${minutes} min de corrida leve`,
    caminhada: `${minutes} min de caminhada leve`,
    mobilidade: `${minutes} min de mobilidade`,
    fortalecimento: `${minutes} min de fortalecimento`,
    descanso: 'Descanso de verdade',
  };
  return {
    dateKey: key,
    status: 'concluido',
    completedAt: date.toISOString(),
    actualMinutes: minutes,
    effort,
    mission: {
      id: `exemplo-${key}`,
      dateKey: key,
      type,
      title: titles[type],
      minutes,
      subtitle: 'Dia de exemplo para você ver o app cheio.',
      reason: 'Registro de exemplo.',
      steps: [],
      adapted: type !== 'corrida',
      checkIn: { sleep: 'bem', minutes, body: 'ok', place: type === 'mobilidade' ? 'casa' : 'rua' },
      createdAt: date.toISOString(),
    },
  };
}

export default function App() {
  const [loaded, setLoaded] = useState(false);
  const [state, setState] = useState<AppState>(defaultState);
  const [tab, setTab] = useState<Tab>('hoje');
  const [checkIn, setCheckIn] = useState<CheckIn>({ sleep: 'bem', minutes: 20, body: 'ok', place: 'rua' });
  const [active, setActive] = useState(false);
  const [running, setRunning] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const [finishing, setFinishing] = useState(false);
  const [effort, setEffort] = useState(3);
  const [note, setNote] = useState('');
  const [distance, setDistance] = useState('');
  const [confirmClear, setConfirmClear] = useState(false);
  const [reminderBusy, setReminderBusy] = useState(false);
  const [splashDone, setSplashDone] = useState(false);
  const shareCardRef = useRef<ComponentRef<typeof View>>(null);

  const todayKey = dateKey();
  const today = state.records[todayKey];
  const yesterday = state.records[dateKey(addDays(new Date(), -1))];
  const profile = state.profile;
  const companyMode = profile.companyModeEnabled;
  const brand =
    companyMode && /^#[0-9A-Fa-f]{6}$/.test(profile.companyColor) ? profile.companyColor : GREEN;
  const brandSoft = companyMode ? `${brand}1A` : SOFT;
  const appName = companyMode && profile.companyName.trim() ? profile.companyName.trim() : 'Só Hoje';
  const appSlogan =
    companyMode && profile.companySlogan.trim() ? profile.companySlogan.trim() : 'constância sem pressão';
  const styles = useMemo(() => createStyles(brand, brandSoft), [brand, brandSoft]);
  const theme = useMemo<AppTheme>(() => ({ brand, styles }), [brand, styles]);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (!raw) return;
        const parsed = JSON.parse(raw) as AppState;
        setState({
          profile: { ...defaultState.profile, ...parsed.profile },
          records: parsed.records ?? {},
        });
      })
      .catch(() => undefined)
      .finally(() => setLoaded(true));
  }, []);

  useEffect(() => {
    if (!loaded) return;
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(state)).catch(() => undefined);
  }, [loaded, state]);

  const totalSeconds = (today?.mission.minutes ?? 0) * 60;

  useEffect(() => {
    if (!running) return;
    const timer = setInterval(() => {
      setElapsed((value) => {
        const next = value + 1;
        if (next >= totalSeconds) {
          setRunning(false);
          setFinishing(true);
          return totalSeconds;
        }
        return next;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [running, totalSeconds]);

  const completed = useMemo(
    () =>
      Object.values(state.records)
        .filter((record) => record.status === 'concluido')
        .sort((a, b) => b.dateKey.localeCompare(a.dateKey)),
    [state.records],
  );

  const weekDays = useMemo(() => {
    const monday = startOfWeek();
    return Array.from({ length: 7 }, (_, index) => addDays(monday, index));
  }, []);

  const weekCompleted = weekDays.filter(
    (day) => state.records[dateKey(day)]?.status === 'concluido',
  ).length;

  const monthMinutes = completed
    .filter((record) => record.dateKey.startsWith(todayKey.slice(0, 7)))
    .reduce((sum, record) => sum + (record.actualMinutes ?? record.mission.minutes), 0);
  const averageEffort = completed.length
    ? (completed.reduce((sum, record) => sum + (record.effort ?? 0), 0) / completed.length).toFixed(1)
    : '—';
  const streak = flexibleStreak(state.records);
  const achievements = computeAchievements(state.records, profile.weeklyGoal);
  const unlockedAchievements = achievements.filter((achievement) => achievement.unlocked);
  const level = constancyLevel(completed.length);
  const challenge = challengeProgress(state.records, profile.challengeStart);

  function updateProfile(patch: Partial<Profile>) {
    setState((current) => ({ ...current, profile: { ...current.profile, ...patch } }));
  }

  function returnToBaseMode() {
    hapticSuccess();
    updateProfile({ companyModeEnabled: false });
    setSplashDone(false);
  }

  async function pickCompanyLogo() {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      Alert.alert(
        'Permissão necessária',
        'Para escolher a foto ou logo da empresa, permita o acesso às fotos do celular.',
      );
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.9,
    });
    if (result.canceled || !result.assets[0]?.uri) return;

    let logoUri = result.assets[0].uri;
    try {
      if (FileSystem.documentDirectory) {
        const destination = `${FileSystem.documentDirectory}company-logo-${Date.now()}.jpg`;
        await FileSystem.copyAsync({ from: logoUri, to: destination });
        logoUri = destination;
      }
    } catch {
      // Se a cópia falhar, mantém o URI escolhido para a demonstração.
    }
    hapticSuccess();
    updateProfile({ companyLogoUri: logoUri, companyModeEnabled: true });
    setSplashDone(false);
  }

  function saveToday(record: DayRecord | null) {
    setState((current) => {
      const records = { ...current.records };
      if (record) records[todayKey] = record;
      else delete records[todayKey];
      return { ...current, records };
    });
  }

  function resetTimer() {
    setActive(false);
    setRunning(false);
    setElapsed(0);
    setFinishing(false);
    setEffort(3);
    setNote('');
    setDistance('');
  }

  function createMission() {
    hapticSuccess();
    const mission = buildMission(checkIn, profile, yesterday);
    resetTimer();
    saveToday({ dateKey: todayKey, mission, status: 'planejado' });
  }

  function swapLighter() {
    if (!today || today.status === 'concluido') return;
    resetTimer();
    saveToday({ ...today, mission: lighterMission(today.mission) });
  }

  function redoCheckIn() {
    resetTimer();
    saveToday(null);
  }

  function startMission() {
    hapticImpact();
    setElapsed(0);
    setFinishing(false);
    setActive(true);
    setRunning(true);
  }

  function saveCompletion() {
    if (!today) return;
    const actualMinutes =
      elapsed >= totalSeconds ? today.mission.minutes : Math.max(1, Math.round(elapsed / 60));
    const parsedDistance = Number(distance.replace(',', '.'));
    saveToday({
      ...today,
      status: 'concluido',
      completedAt: new Date().toISOString(),
      actualMinutes,
      effort,
      note: note.trim() || undefined,
      distanceKm: Number.isFinite(parsedDistance) && parsedDistance > 0 ? parsedDistance : undefined,
    });
    hapticSuccess();
    resetTimer();
  }

  function undoCompletion() {
    if (!today) return;
    const { completedAt: _completedAt, actualMinutes: _actual, effort: _effort, note: _note, distanceKm: _distance, ...rest } = today;
    saveToday({ ...rest, status: 'planejado' });
  }

  async function shareWeek() {
    try {
      if (shareCardRef.current && (await Sharing.isAvailableAsync())) {
        const uri = await captureRef(shareCardRef, {
          format: 'png',
          quality: 1,
          result: 'tmpfile',
        });
        await Sharing.shareAsync(uri, {
          mimeType: 'image/png',
          dialogTitle: 'Compartilhar minha semana',
          UTI: 'public.png',
        });
        return;
      }
      throw new Error('sharing-unavailable');
    } catch {
      const lines = weekDays.map((day) => {
        const record = state.records[dateKey(day)];
        const label = new Intl.DateTimeFormat('pt-BR', { weekday: 'short' }).format(day);
        return record?.status === 'concluido'
          ? `✅ ${label}: ${record.mission.title}`
          : `▫️ ${label}: —`;
      });
      await Share.share({
        message: `Minha semana no ${appName} 🌱\n${weekCompleted} de ${profile.weeklyGoal} dias cuidados\n\n${lines.join('\n')}\n\nAdaptar não quebra a constância.`,
      });
    }
  }

  async function shareCompanyReport() {
    await Share.share({
      message: `${profile.companyName || 'Sua empresa'} · Powered by Só Hoje\n\nTurma demonstrativa: 24 alunos\nConstância da semana: 78%\nDias cuidados: 96\nAlunos que precisam de atenção: 3\n\nAdaptar não quebra a constância.`,
    });
  }

  function loadExample() {
    const examples = [
      exampleRecord(-6, 'caminhada', 20, 2),
      exampleRecord(-5, 'corrida', 25, 3),
      exampleRecord(-4, 'mobilidade', 12, 1),
      exampleRecord(-3, 'corrida', 30, 4),
      exampleRecord(-2, 'descanso', 10, 1),
      exampleRecord(-1, 'caminhada', 15, 2),
    ];
    setState((current) => {
      const records = { ...current.records };
      examples.forEach((record) => {
        records[record.dateKey] = record;
      });
      return { ...current, records };
    });
    Alert.alert('Semana de exemplo carregada', 'Abre as abas Semana e Progresso para ver como fica.');
  }

  function clearHistory() {
    if (!confirmClear) {
      setConfirmClear(true);
      return;
    }
    setConfirmClear(false);
    resetTimer();
    setState((current) => ({ ...current, records: {} }));
  }

  async function toggleReminder(enabled: boolean) {
    if (reminderBusy) return;
    setReminderBusy(true);
    try {
      if (!enabled) {
        await cancelReminder(profile.reminderId);
        updateProfile({ reminderEnabled: false, reminderId: null });
        return;
      }
      const id = await scheduleDailyReminder(profile.reminderHour, profile.reminderMinute);
      if (!id && Platform.OS !== 'web') {
        Alert.alert(
          'Permissão negada',
          'Para receber o lembrete, permita notificações do Expo Go nas configurações do celular.',
        );
        return;
      }
      updateProfile({ reminderEnabled: true, reminderId: id });
      if (Platform.OS === 'web') {
        Alert.alert('Lembrete salvo', 'Na web ele fica só registrado. No celular, a notificação chega de verdade.');
      }
    } finally {
      setReminderBusy(false);
    }
  }

  async function changeReminderTime(hour: number) {
    if (!profile.reminderEnabled) {
      updateProfile({ reminderHour: hour, reminderMinute: 0 });
      return;
    }
    setReminderBusy(true);
    try {
      await cancelReminder(profile.reminderId);
      const id = await scheduleDailyReminder(hour, 0);
      updateProfile({ reminderHour: hour, reminderMinute: 0, reminderId: id });
    } finally {
      setReminderBusy(false);
    }
  }

  function renderHeader(title: string, subtitle: string) {
    return (
      <View style={styles.header}>
        <View style={styles.brandRow}>
          <BrandLogo
            size={34}
            radius={11}
            brand={brand}
            name={appName}
            logoUri={profile.companyLogoUri}
            companyMode={companyMode}
          />
          <Text style={[styles.brand, styles.flex]} numberOfLines={1}>
            {appName}
          </Text>
          <Text style={styles.brandTag} numberOfLines={1}>
            {appSlogan}
          </Text>
        </View>
        <Text style={styles.screenTitle}>{title}</Text>
        <Text style={styles.screenSubtitle}>{subtitle}</Text>
      </View>
    );
  }

  function renderOnboarding() {
    return (
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <View style={styles.heroLogoWrap}>
          <BrandLogo
            size={76}
            radius={24}
            brand={brand}
            name={appName}
            logoUri={profile.companyLogoUri}
            companyMode={companyMode}
          />
        </View>
        <Text style={styles.onboardingTitle}>{appName}</Text>
        <Text style={styles.onboardingSubtitle}>
          {companyMode
            ? appSlogan
            : `Não precisa treinar perfeito.\nSó precisa caber no seu dia.`}
        </Text>

        <View style={styles.card}>
          <SectionLabel>Como posso te chamar?</SectionLabel>
          <TextInput
            value={profile.name}
            onChangeText={(name) => updateProfile({ name })}
            placeholder="Seu nome (opcional)"
            placeholderTextColor="#9AA69D"
            style={styles.input}
          />

          <SectionLabel>Seu momento com corrida</SectionLabel>
          <View style={styles.optionStack}>
            {levelOptions.map((option) => (
              <Pressable
                key={option.value}
                accessibilityRole="button"
                onPress={() => updateProfile({ level: option.value })}
                style={[styles.levelOption, profile.level === option.value && styles.levelOptionSelected]}>
                <View style={styles.flex}>
                  <Text style={styles.levelTitle}>{option.label}</Text>
                  <Text style={styles.levelHint}>{option.hint}</Text>
                </View>
                {profile.level === option.value ? (
                  <Ionicons name="checkmark-circle" size={24} color={brand} />
                ) : null}
              </Pressable>
            ))}
          </View>

          <SectionLabel>Meta de dias cuidados por semana</SectionLabel>
          <View style={styles.chipRow}>
            {[3, 4, 5, 6].map((goal) => (
              <Chip
                key={goal}
                label={`${goal} dias`}
                selected={profile.weeklyGoal === goal}
                onPress={() => updateProfile({ weeklyGoal: goal })}
              />
            ))}
          </View>
          <Text style={styles.helperText}>
            Dia cuidado inclui corrida, caminhada, mobilidade e descanso ativo. Adaptar conta.
          </Text>
        </View>

        <PrimaryButton
          label="Começar meu dia"
          icon="arrow-forward"
          onPress={() => updateProfile({ onboarded: true })}
        />
        <Text style={styles.disclaimer}>
          O Só Hoje sugere movimento leve e descanso. Ele não diagnostica nada: dor forte ou sintomas
          pedem parar e procurar um profissional de saúde.
        </Text>
      </ScrollView>
    );
  }

  function renderCheckIn() {
    const sleepOptions: { value: Sleep; label: string; icon: IconName }[] = [
      { value: 'bem', label: 'Dormi bem', icon: 'moon-outline' },
      { value: 'mais-ou-menos', label: 'Mais ou menos', icon: 'cloudy-night-outline' },
      { value: 'mal', label: 'Dormi mal', icon: 'bed-outline' },
    ];
    const bodyOptions: { value: Body; label: string; icon: IconName }[] = [
      { value: 'ok', label: 'Corpo ok', icon: 'heart-outline' },
      { value: 'cansado', label: 'Cansado', icon: 'battery-half-outline' },
      { value: 'dor-leve', label: 'Dor leve', icon: 'bandage-outline' },
      { value: 'dor-forte', label: 'Dor forte / mal-estar', icon: 'warning-outline' },
    ];

    return (
      <View style={styles.card}>
        <View style={styles.cardTitleRow}>
          <View style={styles.flex}>
            <Text style={styles.cardTitle}>Como você tá hoje?</Text>
            <Text style={styles.cardSubtitle}>Responde rápido. A gente monta o dia pra você.</Text>
          </View>
          <Ionicons name="sunny-outline" size={38} color={brand} />
        </View>

        <SectionLabel>Sono</SectionLabel>
        <View style={styles.chipRow}>
          {sleepOptions.map((option) => (
            <Chip
              key={option.value}
              {...option}
              selected={checkIn.sleep === option.value}
              onPress={() => setCheckIn({ ...checkIn, sleep: option.value })}
            />
          ))}
        </View>

        <SectionLabel>Tempo que você tem</SectionLabel>
        <View style={styles.chipRow}>
          {[10, 20, 30, 45].map((minutes) => (
            <Chip
              key={minutes}
              label={`${minutes} min`}
              icon="time-outline"
              selected={checkIn.minutes === minutes}
              onPress={() => setCheckIn({ ...checkIn, minutes })}
            />
          ))}
        </View>

        <SectionLabel>Corpo</SectionLabel>
        <View style={styles.chipRow}>
          {bodyOptions.map((option) => (
            <Chip
              key={option.value}
              {...option}
              selected={checkIn.body === option.value}
              onPress={() => setCheckIn({ ...checkIn, body: option.value })}
            />
          ))}
        </View>

        <SectionLabel>Onde dá pra fazer?</SectionLabel>
        <View style={styles.chipRow}>
          <Chip
            label="Na rua"
            icon="walk-outline"
            selected={checkIn.place === 'rua'}
            onPress={() => setCheckIn({ ...checkIn, place: 'rua' as Place })}
          />
          <Chip
            label="Em casa / chovendo"
            icon="home-outline"
            selected={checkIn.place === 'casa'}
            onPress={() => setCheckIn({ ...checkIn, place: 'casa' as Place })}
          />
        </View>

        {checkIn.body === 'dor-forte' ? (
          <View style={styles.warningBox}>
            <Ionicons name="heart-outline" size={20} color={brand} />
            <Text style={styles.warningText}>
              Com dor forte ou mal-estar, a missão vai ser descansar. Se persistir, procura um
              profissional de saúde.
            </Text>
          </View>
        ) : (
          <View style={styles.softBox}>
            <Ionicons name="sparkles-outline" size={19} color={brand} />
            <Text style={styles.softBoxText}>Sem treino pesado por obrigação. Só o que cabe na sua rotina.</Text>
          </View>
        )}

        <PrimaryButton label="Montar meu dia" icon="arrow-forward" onPress={createMission} />
        <Text style={styles.centerHelper}>Leva menos de 10 segundos</Text>
      </View>
    );
  }

  function renderFinishing() {
    if (!today) return null;
    const showDistance = today.mission.type === 'corrida' || today.mission.type === 'caminhada';
    return (
      <View style={styles.card}>
        <Text style={styles.cardTitle}>Como foi?</Text>
        <Text style={styles.cardSubtitle}>Fecha o dia em 5 segundos. Isso ajuda a montar amanhã.</Text>
        <SectionLabel>Esforço percebido</SectionLabel>
        <View style={styles.effortRow}>
          {[1, 2, 3, 4, 5].map((value) => (
            <Pressable
              key={value}
              accessibilityRole="button"
              onPress={() => setEffort(value)}
              style={[styles.effortButton, effort === value && styles.effortButtonSelected]}>
              <Text style={[styles.effortText, effort === value && styles.effortTextSelected]}>{value}</Text>
            </Pressable>
          ))}
        </View>
        <Text style={styles.helperText}>1 = bem leve · 5 = muito puxado</Text>
        {showDistance ? (
          <>
            <SectionLabel>Distância (opcional)</SectionLabel>
            <TextInput
              value={distance}
              onChangeText={setDistance}
              placeholder="Ex.: 2,5 km"
              placeholderTextColor="#9AA69D"
              keyboardType="decimal-pad"
              style={styles.input}
            />
          </>
        ) : null}
        <SectionLabel>Uma frase sobre hoje (opcional)</SectionLabel>
        <TextInput
          value={note}
          onChangeText={setNote}
          placeholder="Ex.: saí sem vontade e voltei melhor"
          placeholderTextColor="#9AA69D"
          style={styles.input}
        />
        <PrimaryButton label="Salvar e fechar o dia" icon="checkmark" onPress={saveCompletion} />
        <GhostButton label="Voltar para a missão" onPress={() => setFinishing(false)} />
      </View>
    );
  }

  function renderMission() {
    if (!today) return renderCheckIn();
    const mission = today.mission;

    if (today.status === 'concluido') {
      return (
        <View style={[styles.card, styles.celebrationCard]}>
          <ConfettiLeaves />
          <View style={styles.completedIcon}>
            <Ionicons name="checkmark" size={34} color="#fff" />
          </View>
          <Text style={styles.completedTitle}>Dia cuidado ✓</Text>
          <Text style={styles.completedSubtitle}>
            {mission.title}
            {today.actualMinutes ? ` · ${today.actualMinutes} min` : ''}
            {today.effort ? ` · esforço ${today.effort}/5` : ''}
            {today.distanceKm ? ` · ${String(today.distanceKm).replace('.', ',')} km` : ''}
          </Text>
          {today.note ? <Text style={styles.noteQuote}>“{today.note}”</Text> : null}
          <View style={styles.softBox}>
            <Ionicons name="leaf-outline" size={20} color={brand} />
            <Text style={styles.softBoxText}>
              {mission.adapted
                ? 'Você adaptou e mesmo assim cuidou do dia. É exatamente assim que a constância nasce.'
                : 'Missão cumprida. Amanhã a gente monta de novo, do tamanho do seu dia.'}
            </Text>
          </View>
          {unlockedAchievements.length ? (
            <View style={styles.achievementBanner}>
              <Ionicons name="trophy-outline" size={24} color="#8A6100" />
              <View style={styles.flex}>
                <Text style={styles.achievementBannerTitle}>
                  Conquista: {unlockedAchievements[unlockedAchievements.length - 1].title}
                </Text>
                <Text style={styles.achievementBannerSub}>
                  Nível {level.name} · {completed.length} dias cuidados
                </Text>
              </View>
            </View>
          ) : null}
          <PrimaryButton label="Ver minha semana" icon="calendar-outline" onPress={() => setTab('semana')} />
          <GhostButton label="Desfazer conclusão" icon="refresh-outline" onPress={undoCompletion} />
        </View>
      );
    }

    if (finishing) return renderFinishing();

    const remaining = Math.max(0, totalSeconds - elapsed);
    const progress = totalSeconds ? Math.min(100, (elapsed / totalSeconds) * 100) : 0;

    return (
      <View style={styles.card}>
        <View style={styles.missionTopRow}>
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{active ? 'MISSÃO EM ANDAMENTO' : 'MISSÃO DE HOJE'}</Text>
          </View>
          <View style={styles.missionIconCircle}>
            <Ionicons name={missionIcon(mission.type)} size={30} color={brand} />
          </View>
        </View>
        <Text style={styles.missionTitle}>{mission.title}</Text>
        <Text style={styles.missionSubtitle}>{mission.subtitle}</Text>

        <View style={styles.timerBox}>
          <Text style={styles.timerText}>{formatTimer(active ? remaining : totalSeconds)}</Text>
          <Text style={styles.timerLabel}>{active ? 'TEMPO RESTANTE' : 'TEMPO SUGERIDO'}</Text>
          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: `${active ? progress : 0}%` }]} />
          </View>
          <View style={styles.metaRow}>
            <View style={styles.metaItem}>
              <Ionicons name={missionIcon(mission.type)} size={19} color={brand} />
              <Text style={styles.metaText}>{missionTypeLabel(mission.type)}</Text>
            </View>
            <View style={styles.metaItem}>
              <Ionicons name="heart-outline" size={19} color={brand} />
              <Text style={styles.metaText}>Esforço conversável</Text>
            </View>
            <View style={styles.metaItem}>
              <Ionicons name="calendar-outline" size={19} color={brand} />
              <Text style={styles.metaText}>Hoje</Text>
            </View>
          </View>
        </View>

        <View style={styles.softBox}>
          <Ionicons name="bulb-outline" size={20} color={brand} />
          <Text style={styles.softBoxText}>{mission.reason}</Text>
        </View>

        <SectionLabel>Como fazer</SectionLabel>
        {mission.steps.map((step, index) => (
          <View key={`${step}-${index}`} style={styles.stepRow}>
            <View style={styles.stepNumber}>
              <Text style={styles.stepNumberText}>{index + 1}</Text>
            </View>
            <Text style={styles.stepText}>{step}</Text>
          </View>
        ))}

        {!active ? (
          <>
            <PrimaryButton label="Começar" icon="play" onPress={startMission} />
            {mission.type !== 'descanso' ? (
              <GhostButton label="Trocar por algo mais leve" icon="arrow-down-outline" onPress={swapLighter} />
            ) : null}
            <GhostButton label="Refazer check-in" icon="refresh-outline" onPress={redoCheckIn} />
            <Text style={styles.centerHelper}>Você pode adaptar a qualquer momento.</Text>
          </>
        ) : (
          <>
            <PrimaryButton
              label={running ? 'Pausar' : 'Continuar'}
              icon={running ? 'pause' : 'play'}
              onPress={() => setRunning(!running)}
            />
            <GhostButton
              label="Concluir agora"
              icon="checkmark-circle-outline"
              onPress={() => {
                setRunning(false);
                setFinishing(true);
              }}
            />
            <GhostButton label="Parar e voltar" icon="close-outline" onPress={resetTimer} />
          </>
        )}
      </View>
    );
  }

  function renderToday() {
    const greeting = profile.name.trim() ? `Oi, ${profile.name.trim()}` : 'Oi';
    return (
      <>
        {renderHeader('Hoje', `${greeting} · ${formatLongDate()}`)}
        <FadeIn>
          <View style={styles.phraseCard}>
            <Ionicons name="sunny-outline" size={22} color={brand} />
            <Text style={styles.phraseText}>{phraseOfDay()}</Text>
          </View>
        </FadeIn>
        <FadeIn delay={90}>{renderMission()}</FadeIn>
        <FadeIn delay={170}>
          <Pressable
            accessibilityRole="button"
            onPress={() => setTab('progresso')}
            style={({ pressed }) => [styles.levelStrip, pressed && styles.pressed]}>
            <View style={styles.levelBadge}>
              <Ionicons name="leaf" size={20} color="#fff" />
            </View>
            <View style={styles.flex}>
              <Text style={styles.levelStripTitle}>
                Nível {level.name} · {streak} {streak === 1 ? 'dia seguido' : 'dias seguidos'}
              </Text>
              <Text style={styles.levelStripSub}>
                {challenge.active
                  ? `Desafio de 7 dias: ${challenge.done}/7 dias cuidados`
                  : 'Toque para ver conquistas e começar o desafio de 7 dias'}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={MUTED} />
          </Pressable>
        </FadeIn>
      </>
    );
  }

  function renderWeek() {
    const monday = weekDays[0];
    const sunday = weekDays[6];
    const range = `${monday.getDate()} a ${sunday.getDate()} de ${new Intl.DateTimeFormat('pt-BR', {
      month: 'long',
    }).format(sunday)}`;
    const goalProgress = Math.min(100, (weekCompleted / profile.weeklyGoal) * 100);

    return (
      <>
        {renderHeader('Sua semana', range)}
        <View style={styles.card}>
          <View style={styles.weekDaysRow}>
            {weekDays.map((day) => {
              const key = dateKey(day);
              const record = state.records[key];
              const done = record?.status === 'concluido';
              const isToday = key === todayKey;
              const weekday = new Intl.DateTimeFormat('pt-BR', { weekday: 'narrow' }).format(day);
              return (
                <View key={key} style={styles.weekDay}>
                  <Text style={styles.weekdayText}>{weekday.toUpperCase()}</Text>
                  <View
                    style={[
                      styles.dayCircle,
                      done && styles.dayCircleDone,
                      isToday && !done && styles.dayCircleToday,
                    ]}>
                    {done ? (
                      <Ionicons name="checkmark" size={19} color="#fff" />
                    ) : (
                      <Text style={[styles.dayNumber, isToday && styles.dayNumberToday]}>{day.getDate()}</Text>
                    )}
                  </View>
                </View>
              );
            })}
          </View>

          <View style={styles.legendStack}>
            {weekDays.map((day) => {
              const record = state.records[dateKey(day)];
              if (!record) return null;
              const label = new Intl.DateTimeFormat('pt-BR', { weekday: 'short' }).format(day);
              return (
                <View key={dateKey(day)} style={styles.legendRow}>
                  <View style={[styles.legendDot, record.mission.adapted && styles.legendDotSoft]} />
                  <Text style={styles.legendText}>
                    {record.mission.adapted ? 'Adaptado' : missionTypeLabel(record.mission.type)} ·{' '}
                    {record.mission.title}
                  </Text>
                  <Text style={styles.legendDay}>{label}</Text>
                </View>
              );
            })}
            {Object.keys(state.records).length === 0 ? (
              <Text style={styles.helperText}>
                Ainda não há dias registrados. Faz o check-in de hoje ou carrega a semana de exemplo na aba Você.
              </Text>
            ) : null}
          </View>
        </View>

        <View ref={shareCardRef} collapsable={false} style={[styles.shareCard, { backgroundColor: brand }]}>
          <View style={styles.shareCardTop}>
            <BrandLogo
              size={46}
              radius={15}
              brand="#FFFFFF33"
              name={appName}
              logoUri={profile.companyLogoUri}
              companyMode={companyMode}
            />
            <View style={styles.flex}>
              <Text style={styles.shareBrand} numberOfLines={1}>
                {appName}
              </Text>
              <Text style={styles.shareBrandSub} numberOfLines={1}>
                {appSlogan}
              </Text>
            </View>
            <Text style={styles.shareStreak}>🔥 {streak}</Text>
          </View>
          <Text style={styles.shareBig}>
            {weekCompleted} de {profile.weeklyGoal} dias cuidados
          </Text>
          <Text style={styles.sharePhrase}>{phraseOfDay()}</Text>
          <View style={styles.shareDays}>
            {weekDays.map((day) => {
              const done = state.records[dateKey(day)]?.status === 'concluido';
              return (
                <View key={dateKey(day)} style={[styles.shareDay, done && styles.shareDayDone]}>
                  <Text style={[styles.shareDayText, done && styles.shareDayTextDone]}>
                    {done ? '✓' : day.getDate()}
                  </Text>
                </View>
              );
            })}
          </View>
          <Text style={styles.shareFooter}>
            Nível {level.name} · {unlockedAchievements.length} conquistas · Powered by Só Hoje
          </Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.goalTitle}>
            <Text style={styles.goalNumber}>{weekCompleted}</Text> de {profile.weeklyGoal} dias cuidados
          </Text>
          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: `${goalProgress}%` }]} />
          </View>
          <Text style={styles.helperText}>
            {weekCompleted >= profile.weeklyGoal
              ? 'Meta da semana batida. O resto é bônus, sem cobrança.'
              : 'Você está indo bem. Continue no seu ritmo.'}
          </Text>
          <PrimaryButton label="Compartilhar card da semana" icon="share-social-outline" onPress={shareWeek} />
        </View>

        <View style={styles.quoteCard}>
          <Text style={styles.quoteText}>“Adaptar não quebra sua constância.”</Text>
          <Text style={styles.quoteSub}>Descanso ativo e missão leve contam igual.</Text>
        </View>
      </>
    );
  }

  function renderProgress() {
    const stats = [
      { icon: 'flame-outline' as IconName, value: String(streak), label: 'dias seguidos cuidando' },
      { icon: 'time-outline' as IconName, value: String(monthMinutes), label: 'minutos neste mês' },
      { icon: 'calendar-outline' as IconName, value: String(completed.length), label: 'dias cuidados no total' },
      { icon: 'heart-outline' as IconName, value: averageEffort, label: 'esforço médio (1 a 5)' },
    ];
    return (
      <>
        {renderHeader('Progresso', 'Sem ranking. Só você contra a desistência.')}
        <View style={styles.statsGrid}>
          {stats.map((stat) => (
            <View key={stat.label} style={styles.statCard}>
              <Ionicons name={stat.icon} size={24} color={brand} />
              <Text style={styles.statValue}>{stat.value}</Text>
              <Text style={styles.statLabel}>{stat.label}</Text>
            </View>
          ))}
        </View>


        <FadeIn>
          <View style={styles.card}>
            <View style={styles.levelHeader}>
              <View style={styles.levelBadgeLarge}>
                <Ionicons name="leaf" size={28} color="#fff" />
              </View>
              <View style={styles.flex}>
                <Text style={styles.cardTitle}>Nível {level.name}</Text>
                <Text style={styles.cardSubtitle}>
                  {level.nextAt
                    ? `${completed.length} de ${level.nextAt} dias para o próximo nível`
                    : 'Você chegou ao nível máximo da constância.'}
                </Text>
              </View>
            </View>
            <View style={styles.progressTrack}>
              <View style={[styles.progressFill, { width: `${level.progress}%` }]} />
            </View>
          </View>
        </FadeIn>

        <View style={styles.card}>
          <View style={styles.cardTitleRow}>
            <View style={styles.flex}>
              <Text style={styles.cardTitle}>Desafio de 7 dias</Text>
              <Text style={styles.cardSubtitle}>
                {challenge.active
                  ? `Dia ${challenge.dayNumber} de 7 · ${challenge.done} dias cuidados`
                  : challenge.finished
                    ? `Desafio encerrado com ${challenge.done} de 7 dias cuidados.`
                    : 'Sete dias cuidando, do tamanho que cada dia permitir.'}
              </Text>
            </View>
            <Ionicons name="flag-outline" size={30} color={brand} />
          </View>
          <View style={styles.challengeDots}>
            {Array.from({ length: 7 }, (_, index) => (
              <View
                key={index}
                style={[styles.challengeDot, index < challenge.done && styles.challengeDotDone]}>
                {index < challenge.done ? <Ionicons name="checkmark" size={16} color="#fff" /> : null}
              </View>
            ))}
          </View>
          {!challenge.active ? (
            <PrimaryButton
              label={challenge.finished ? 'Começar novo desafio' : 'Começar desafio de 7 dias'}
              icon="flag-outline"
              onPress={() => updateProfile({ challengeStart: todayKey })}
            />
          ) : (
            <GhostButton
              label="Encerrar desafio"
              icon="close-outline"
              onPress={() => updateProfile({ challengeStart: null })}
            />
          )}
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Conquistas</Text>
          <Text style={styles.cardSubtitle}>
            {unlockedAchievements.length} de {achievements.length} desbloqueadas
          </Text>
          <View style={styles.achievementsGrid}>
            {achievements.map((achievement) => (
              <View
                key={achievement.id}
                style={[styles.achievementCard, !achievement.unlocked && styles.achievementLocked]}>
                <Ionicons
                  name={achievement.unlocked ? 'trophy' : 'lock-closed-outline'}
                  size={24}
                  color={achievement.unlocked ? '#D99A00' : '#9AA69D'}
                />
                <Text style={styles.achievementTitle}>{achievement.title}</Text>
                <Text style={styles.achievementDescription}>{achievement.description}</Text>
              </View>
            ))}
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>
            {new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' }).format(new Date())}
          </Text>
          <View style={styles.monthGrid}>
            {Array.from(
              { length: new Date(new Date().getFullYear(), new Date().getMonth() + 1, 0).getDate() },
              (_, index) => {
                const day = new Date(new Date().getFullYear(), new Date().getMonth(), index + 1);
                const key = dateKey(day);
                const done = state.records[key]?.status === 'concluido';
                const isToday = key === todayKey;
                return (
                  <View
                    key={key}
                    style={[
                      styles.monthDay,
                      done && styles.monthDayDone,
                      isToday && !done && styles.monthDayToday,
                    ]}>
                    <Text style={[styles.monthDayText, done && styles.monthDayTextDone]}>
                      {done ? '✓' : index + 1}
                    </Text>
                  </View>
                );
              },
            )}
          </View>
          <Text style={styles.helperText}>Cada folha verde é um dia que coube na sua vida real.</Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Histórico</Text>
          {completed.length === 0 ? (
            <Text style={styles.helperText}>
              Quando você fechar o primeiro dia, ele aparece aqui. Se quiser ver o app cheio antes,
              carrega a semana de exemplo na aba Você.
            </Text>
          ) : (
            completed.slice(0, 14).map((record) => (
              <View key={record.dateKey} style={styles.historyRow}>
                <View style={styles.historyIcon}>
                  <Ionicons name={missionIcon(record.mission.type)} size={20} color={brand} />
                </View>
                <View style={styles.flex}>
                  <Text style={styles.historyTitle}>{record.mission.title}</Text>
                  <Text style={styles.historySub}>
                    {new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'short' }).format(
                      parseDateKey(record.dateKey),
                    )}
                    {record.actualMinutes ? ` · ${record.actualMinutes} min` : ''}
                    {record.effort ? ` · esforço ${record.effort}/5` : ''}
                    {record.mission.adapted ? ' · adaptado' : ''}
                  </Text>
                  {record.note ? <Text style={styles.historyNote}>“{record.note}”</Text> : null}
                </View>
                <Ionicons name="checkmark-circle" size={22} color={brand} />
              </View>
            ))
          )}
        </View>
      </>
    );
  }


  function renderCompany() {
    const students = [
      { name: 'Marina S.', days: '6/7', percent: 92, status: 'Constante', color: profile.companyColor },
      { name: 'Carlos E.', days: '5/7', percent: 84, status: 'Constante', color: profile.companyColor },
      { name: 'Juliana R.', days: '4/7', percent: 71, status: 'Adaptando bem', color: '#D99A00' },
      { name: 'Rafael T.', days: '2/7', percent: 38, status: 'Precisa de atenção', color: '#D9534F' },
      { name: 'Beatriz L.', days: '1/7', percent: 22, status: 'Sumindo', color: '#D9534F' },
    ];
    const colorOptions = ['#22A447', '#2563EB', '#7C3AED', '#EA580C', '#111827', '#DB2777'];

    return (
      <>
        {renderHeader('Empresa', 'Demonstração para assessorias, academias e studios.')}
        <FadeIn>
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Marca da empresa</Text>
            <Text style={styles.cardSubtitle}>
              Troque foto, nome, slogan e cor. Com a marca aplicada, o app inteiro muda na hora.
            </Text>
            <SectionLabel>Nome da empresa</SectionLabel>
            <TextInput
              value={profile.companyName}
              onChangeText={(companyName) => updateProfile({ companyName })}
              placeholder="Ex.: Corre Campinas Assessoria"
              placeholderTextColor="#9AA69D"
              style={styles.input}
            />
            <SectionLabel>Slogan</SectionLabel>
            <TextInput
              value={profile.companySlogan}
              onChangeText={(companySlogan) => updateProfile({ companySlogan })}
              placeholder="Ex.: Constância sem pressão"
              placeholderTextColor="#9AA69D"
              style={styles.input}
            />
            <SectionLabel>Cor da marca</SectionLabel>
            <View style={styles.colorRow}>
              {colorOptions.map((color) => (
                <Pressable
                  key={color}
                  accessibilityRole="button"
                  accessibilityState={{ selected: profile.companyColor === color }}
                  onPress={() => {
                    hapticSelection();
                    updateProfile({ companyColor: color });
                  }}
                  style={[
                    styles.colorSwatch,
                    { backgroundColor: color },
                    profile.companyColor === color && styles.colorSwatchSelected,
                  ]}>
                  {profile.companyColor === color ? (
                    <Ionicons name="checkmark" size={20} color="#fff" />
                  ) : null}
                </Pressable>
              ))}
            </View>

            <SectionLabel>Foto ou logo da empresa</SectionLabel>
            <View style={styles.companyLogoRow}>
              <BrandLogo
                size={64}
                radius={20}
                brand={profile.companyColor}
                name={profile.companyName || 'Sua empresa'}
                logoUri={profile.companyLogoUri}
                companyMode
              />
              <Text style={styles.companyLogoHint}>
                {profile.companyLogoUri
                  ? 'Logo aplicada no cabeçalho, na abertura e no card da semana.'
                  : 'Escolha uma imagem da galeria para testar como ficaria a marca do cliente.'}
              </Text>
            </View>
            <PrimaryButton
              label="Escolher foto ou logo"
              icon="image-outline"
              color={profile.companyColor}
              onPress={pickCompanyLogo}
            />
            <GhostButton
              label="Usar logo de exemplo"
              icon="sparkles-outline"
              onPress={() => {
                updateProfile({ companyLogoUri: 'exemplo', companyModeEnabled: true });
                setSplashDone(false);
              }}
            />
            {profile.companyLogoUri ? (
              <GhostButton
                label="Remover logo"
                icon="trash-outline"
                onPress={() => updateProfile({ companyLogoUri: null })}
              />
            ) : null}

            <View style={styles.applyBrandRow}>
              <View style={styles.flex}>
                <Text style={styles.cardTitle}>Aplicar no app inteiro</Text>
                <Text style={styles.cardSubtitle}>
                  {companyMode
                    ? `Agora o app está como ${appName}: nome, logo, cor e abertura.`
                    : 'Ative para ver Hoje, Semana, Progresso e a abertura com a marca da empresa.'}
                </Text>
              </View>
              <Switch
                value={companyMode}
                onValueChange={(enabled) => {
                  hapticSuccess();
                  updateProfile({ companyModeEnabled: enabled });
                  if (enabled) setSplashDone(false);
                }}
                trackColor={{ false: '#D8E0D8', true: profile.companyColor }}
                thumbColor="#fff"
              />
            </View>
            {companyMode ? (
              <PrimaryButton
                label="Voltar ao Só Hoje (modo base)"
                icon="leaf-outline"
                color={GREEN}
                onPress={returnToBaseMode}
              />
            ) : null}
            <GhostButton
              label="Ver animação de entrada"
              icon="play-circle-outline"
              onPress={() => setSplashDone(false)}
            />
            <Text style={styles.helperText}>
              Na demonstração, o nome muda dentro do app e na abertura. No app final da empresa, o nome e o
              ícone da tela inicial do celular também vão com a marca dela.
            </Text>
          </View>
        </FadeIn>

        <View style={styles.phonePreview}>
          <View style={styles.phonePreviewHeader}>
            <BrandLogo
              size={52}
              radius={17}
              brand={profile.companyColor}
              name={profile.companyName || 'Sua empresa'}
              logoUri={profile.companyLogoUri}
              companyMode
            />
            <View style={styles.flex}>
              <Text style={styles.companyPreviewName}>{profile.companyName || 'Sua empresa'}</Text>
              <Text style={styles.companyPreviewSlogan}>{profile.companySlogan}</Text>
            </View>
            <Ionicons name="notifications-outline" size={22} color={MUTED} />
          </View>
          <Text style={styles.companyPreviewHello}>Oi, aluno 👋</Text>
          <Text style={styles.companyPreviewMission}>Sua missão de hoje cabe no seu dia.</Text>
          <View style={[styles.companyMissionCard, { borderColor: profile.companyColor }]}>
            <Text style={[styles.companyMissionBadge, { color: profile.companyColor }]}>
              MISSÃO DE HOJE
            </Text>
            <Text style={styles.companyMissionTitle}>20 min de corrida leve</Text>
            <Text style={styles.companyMissionSub}>Sem cobrança de pace. Só caber no dia.</Text>
            <View style={[styles.companyMissionButton, { backgroundColor: profile.companyColor }]}>
              <Text style={styles.companyMissionButtonText}>Começar</Text>
              <Ionicons name="play" size={17} color="#fff" />
            </View>
          </View>
          <Text style={styles.companyPreviewFooter}>Powered by Só Hoje</Text>
        </View>

        <View style={styles.statsGrid}>
          <View style={styles.statCard}>
            <Ionicons name="people-outline" size={24} color={profile.companyColor} />
            <Text style={styles.statValue}>24</Text>
            <Text style={styles.statLabel}>alunos no piloto</Text>
          </View>
          <View style={styles.statCard}>
            <Ionicons name="trending-up-outline" size={24} color={profile.companyColor} />
            <Text style={styles.statValue}>78%</Text>
            <Text style={styles.statLabel}>constância da semana</Text>
          </View>
          <View style={styles.statCard}>
            <Ionicons name="leaf-outline" size={24} color={profile.companyColor} />
            <Text style={styles.statValue}>96</Text>
            <Text style={styles.statLabel}>dias cuidados pela turma</Text>
          </View>
          <View style={styles.statCard}>
            <Ionicons name="alert-circle-outline" size={24} color="#D9534F" />
            <Text style={styles.statValue}>3</Text>
            <Text style={styles.statLabel}>alunos precisando de atenção</Text>
          </View>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Painel do treinador</Text>
          <Text style={styles.cardSubtitle}>
            Quem está constante, quem adaptou e quem está sumindo — antes de cancelar.
          </Text>
          {students.map((student, index) => (
            <View key={student.name} style={styles.studentRow}>
              <Text style={styles.studentRank}>{index + 1}</Text>
              <View style={styles.flex}>
                <View style={styles.studentTopRow}>
                  <Text style={styles.studentName}>{student.name}</Text>
                  <Text style={[styles.studentStatus, { color: student.color }]}>{student.status}</Text>
                </View>
                <View style={styles.studentTrack}>
                  <View
                    style={[
                      styles.studentFill,
                      { width: `${student.percent}%`, backgroundColor: student.color },
                    ]}
                  />
                </View>
              </View>
              <Text style={styles.studentDays}>{student.days}</Text>
            </View>
          ))}
          <PrimaryButton
            label="Compartilhar relatório da turma"
            icon="share-social-outline"
            color={profile.companyColor}
            onPress={shareCompanyReport}
          />
          <Text style={styles.helperText}>
            Dados demonstrativos. No piloto pago, este painel passa a mostrar os alunos reais da empresa.
          </Text>
        </View>

        <View style={styles.quoteCard}>
          <Text style={styles.quoteText}>Piloto de 30 dias com a marca da empresa.</Text>
          <Text style={styles.quoteSub}>
            A empresa prova a constância dos alunos antes de fechar a mensalidade.
          </Text>
        </View>
      </>
    );
  }

  function renderProfile() {
    return (
      <>
        {renderHeader('Você', 'Seu ritmo, suas regras.')}
        {companyMode ? (
          <View style={styles.card}>
            <Text style={styles.cardTitle}>Modo empresa ativo</Text>
            <Text style={styles.cardSubtitle}>
              O app está com a marca {appName}. A logo, o nome e a cor ficam salvos para a próxima
              demonstração.
            </Text>
            <PrimaryButton
              label="Voltar ao Só Hoje (modo base)"
              icon="leaf-outline"
              color={GREEN}
              onPress={returnToBaseMode}
            />
          </View>
        ) : null}
        <View style={styles.card}>
          <SectionLabel>Nome</SectionLabel>
          <TextInput
            value={profile.name}
            onChangeText={(name) => updateProfile({ name })}
            placeholder="Seu nome"
            placeholderTextColor="#9AA69D"
            style={styles.input}
          />
          <SectionLabel>Seu momento com corrida</SectionLabel>
          <View style={styles.chipRow}>
            {levelOptions.map((option) => (
              <Chip
                key={option.value}
                label={option.label}
                selected={profile.level === option.value}
                onPress={() => updateProfile({ level: option.value })}
              />
            ))}
          </View>
          <SectionLabel>Meta semanal</SectionLabel>
          <View style={styles.chipRow}>
            {[3, 4, 5, 6].map((goal) => (
              <Chip
                key={goal}
                label={`${goal} dias`}
                selected={profile.weeklyGoal === goal}
                onPress={() => updateProfile({ weeklyGoal: goal })}
              />
            ))}
          </View>
        </View>

        <View style={styles.card}>
          <View style={styles.switchRow}>
            <View style={styles.flex}>
              <Text style={styles.cardTitle}>Lembrete diário</Text>
              <Text style={styles.cardSubtitle}>Um empurrão gentil para fazer o check-in.</Text>
            </View>
            <Switch
              value={profile.reminderEnabled}
              disabled={reminderBusy}
              onValueChange={toggleReminder}
              trackColor={{ false: '#D8E0D8', true: brand }}
              thumbColor="#fff"
            />
          </View>
          <SectionLabel>Horário</SectionLabel>
          <View style={styles.chipRow}>
            {[6, 7, 8, 12, 18, 19].map((hour) => (
              <Chip
                key={hour}
                label={`${String(hour).padStart(2, '0')}:00`}
                icon="notifications-outline"
                selected={profile.reminderHour === hour}
                onPress={() => changeReminderTime(hour)}
              />
            ))}
          </View>
          <Text style={styles.helperText}>
            {profile.reminderEnabled
              ? `Ativado para ${String(profile.reminderHour).padStart(2, '0')}:00 todos os dias.`
              : 'Desativado. Ativa quando quiser, sem spam.'}
          </Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Para testar o app</Text>
          <Text style={styles.cardSubtitle}>
            Carrega 6 dias de exemplo para ver Semana e Progresso cheios. Não apaga o dia de hoje.
          </Text>
          <GhostButton label="Carregar semana de exemplo" icon="sparkles-outline" onPress={loadExample} />
          <GhostButton
            label={confirmClear ? 'Tem certeza? Toque de novo para apagar' : 'Apagar histórico'}
            icon="trash-outline"
            onPress={clearHistory}
          />
        </View>

        <View style={styles.card}>
          <Text style={styles.cardTitle}>Sobre o {appName}</Text>
          <Text style={styles.aboutText}>
            v1.2.1 demo white-label · sem GPS e sem conta. Seus dados ficam só neste aparelho. A ideia é simples:
            adaptar não quebra a constância.
          </Text>
          <Text style={styles.disclaimer}>
            Sugestões de movimento leve, não orientação médica. Dor forte ou sintomas: pare e procure
            um profissional de saúde.
          </Text>
        </View>
      </>
    );
  }

  if (!loaded) {
    return (
      <SafeAreaView style={styles.loading}>
        <StatusBar style="dark" />
        <ActivityIndicator size="large" color={brand} />
        <Text style={styles.loadingText}>Montando seu dia…</Text>
      </SafeAreaView>
    );
  }

  if (!profile.onboarded) {
    return (
      <ThemeContext.Provider value={theme}>
        <SafeAreaView style={styles.safeArea}>
          <StatusBar style="dark" />
          {renderOnboarding()}
        {!splashDone ? (
          <OpeningSplash
            onDone={() => setSplashDone(true)}
            appName={appName}
            slogan={appSlogan}
            logoUri={profile.companyLogoUri}
            companyMode={companyMode}
          />
        ) : null}
        </SafeAreaView>
      </ThemeContext.Provider>
    );
  }

  const tabs: { value: Tab; label: string; icon: IconName }[] = [
    { value: 'hoje', label: 'Hoje', icon: 'home-outline' },
    { value: 'semana', label: 'Semana', icon: 'stats-chart-outline' },
    { value: 'progresso', label: 'Progresso', icon: 'trending-up-outline' },
    { value: 'empresa', label: 'Empresa', icon: 'briefcase-outline' },
    { value: 'voce', label: 'Você', icon: 'person-outline' },
  ];

  return (
    <ThemeContext.Provider value={theme}>
      <SafeAreaView style={styles.safeArea}>
        <StatusBar style="dark" />
        <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <FadeIn key={tab}>
          <View style={styles.tabContent}>
            {tab === 'hoje' ? renderToday() : null}
            {tab === 'semana' ? renderWeek() : null}
            {tab === 'progresso' ? renderProgress() : null}
            {tab === 'empresa' ? renderCompany() : null}
            {tab === 'voce' ? renderProfile() : null}
          </View>
        </FadeIn>
      </ScrollView>
      {!splashDone ? (
          <OpeningSplash
            onDone={() => setSplashDone(true)}
            appName={appName}
            slogan={appSlogan}
            logoUri={profile.companyLogoUri}
            companyMode={companyMode}
          />
        ) : null}
      <View style={styles.tabBar}>
        {tabs.map((item) => {
          const selected = tab === item.value;
          return (
            <Pressable
              key={item.value}
              accessibilityRole="button"
              accessibilityState={{ selected }}
              onPress={() => {
                hapticSelection();
                setTab(item.value);
              }}
              style={styles.tabItem}>
              <Ionicons name={item.icon} size={23} color={selected ? brand : '#8A958D'} />
              <Text style={[styles.tabLabel, selected && styles.tabLabelSelected]}>{item.label}</Text>
              {selected ? <View style={styles.tabDot} /> : <View style={styles.tabDotPlaceholder} />}
            </Pressable>
          );
        })}
        </View>
      </SafeAreaView>
    </ThemeContext.Provider>
  );
}

function createStyles(brand: string, brandSoft: string) {
  return StyleSheet.create({
  safeArea: { flex: 1, backgroundColor: BG },
  loading: { flex: 1, backgroundColor: BG, alignItems: 'center', justifyContent: 'center', gap: 14 },
  loadingText: { color: MUTED, fontSize: 16 },
  content: { paddingHorizontal: 20, paddingTop: 18, paddingBottom: 34, gap: 16 },
  flex: { flex: 1 },
  header: { gap: 4, marginBottom: 2 },
  brandRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 14 },
  logoMark: {
    width: 34,
    height: 34,
    borderRadius: 11,
    backgroundColor: brand,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brand: { fontSize: 21, fontWeight: '800', color: INK },
  brandTag: { fontSize: 12, color: MUTED, marginTop: 3 },
  screenTitle: { fontSize: 36, lineHeight: 40, fontWeight: '800', color: INK },
  screenSubtitle: { fontSize: 16, color: MUTED },
  heroLogo: {
    width: 76,
    height: 76,
    borderRadius: 24,
    backgroundColor: brand,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    marginTop: 18,
  },
  onboardingTitle: { fontSize: 44, fontWeight: '900', color: INK, textAlign: 'center' },
  onboardingSubtitle: { fontSize: 19, lineHeight: 27, color: MUTED, textAlign: 'center' },
  card: {
    backgroundColor: CARD,
    borderRadius: 26,
    borderWidth: 1,
    borderColor: BORDER,
    padding: 20,
    gap: 14,
    shadowColor: '#1B3A24',
    shadowOpacity: 0.05,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 2,
  },
  cardTitleRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 12 },
  cardTitle: { fontSize: 23, lineHeight: 28, fontWeight: '800', color: INK },
  cardSubtitle: { fontSize: 15, lineHeight: 21, color: MUTED, marginTop: 3 },
  sectionLabel: {
    fontSize: 12,
    fontWeight: '800',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    color: '#7A877D',
    marginTop: 4,
  },
  input: {
    backgroundColor: '#F7F9F6',
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 16,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    color: INK,
  },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 9 },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    backgroundColor: '#F4F8F4',
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 999,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  chipSelected: { backgroundColor: brand, borderColor: brand },
  chipText: { fontSize: 14, fontWeight: '700', color: INK },
  chipTextSelected: { color: '#fff' },
  optionStack: { gap: 10 },
  levelOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 18,
    padding: 16,
    backgroundColor: '#F9FBF8',
  },
  levelOptionSelected: { borderColor: brand, backgroundColor: brandSoft },
  levelTitle: { fontSize: 17, fontWeight: '800', color: INK },
  levelHint: { fontSize: 14, color: MUTED, marginTop: 2 },
  helperText: { fontSize: 14, lineHeight: 20, color: MUTED },
  centerHelper: { fontSize: 13, color: MUTED, textAlign: 'center' },
  disclaimer: { fontSize: 13, lineHeight: 19, color: MUTED, textAlign: 'center', paddingHorizontal: 8 },
  primaryButton: {
    backgroundColor: brand,
    borderRadius: 18,
    paddingVertical: 17,
    paddingHorizontal: 20,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 9,
    marginTop: 4,
  },
  primaryButtonText: { color: '#fff', fontSize: 17, fontWeight: '800' },
  buttonDisabled: { opacity: 0.5 },
  ghostButton: {
    borderRadius: 16,
    paddingVertical: 13,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: brandSoft,
  },
  ghostButtonText: { color: brand, fontSize: 15, fontWeight: '800', textAlign: 'center' },
  softBox: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'flex-start',
    backgroundColor: brandSoft,
    borderRadius: 17,
    padding: 15,
  },
  softBoxText: { flex: 1, fontSize: 14, lineHeight: 20, color: '#31533A' },
  warningBox: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'flex-start',
    backgroundColor: '#FFF4E5',
    borderRadius: 17,
    padding: 15,
  },
  warningText: { flex: 1, fontSize: 14, lineHeight: 20, color: '#6B4A16' },
  quoteCard: {
    backgroundColor: brandSoft,
    borderRadius: 24,
    padding: 20,
    gap: 4,
  },
  quoteText: { fontSize: 19, lineHeight: 25, fontWeight: '800', color: '#24452D' },
  quoteSub: { fontSize: 14, color: '#5E7564' },
  missionTopRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  badge: { backgroundColor: brandSoft, borderRadius: 999, paddingHorizontal: 12, paddingVertical: 7 },
  badgeText: { fontSize: 11, fontWeight: '900', letterSpacing: 0.7, color: brand },
  missionIconCircle: {
    width: 62,
    height: 62,
    borderRadius: 31,
    backgroundColor: brandSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  missionTitle: { fontSize: 32, lineHeight: 36, fontWeight: '900', color: INK },
  missionSubtitle: { fontSize: 16, lineHeight: 22, color: MUTED, marginTop: -6 },
  timerBox: {
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 22,
    padding: 20,
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#FCFDFC',
  },
  timerText: { fontSize: 58, lineHeight: 62, fontWeight: '900', color: INK, fontVariant: ['tabular-nums'] },
  timerLabel: { fontSize: 11, fontWeight: '900', letterSpacing: 1.1, color: MUTED },
  progressTrack: {
    width: '100%',
    height: 9,
    borderRadius: 999,
    backgroundColor: '#E7EFE7',
    overflow: 'hidden',
    marginVertical: 8,
  },
  progressFill: { height: '100%', borderRadius: 999, backgroundColor: brand },
  metaRow: { flexDirection: 'row', width: '100%', justifyContent: 'space-between', gap: 8 },
  metaItem: { flex: 1, alignItems: 'center', gap: 5 },
  metaText: { fontSize: 12, fontWeight: '700', color: MUTED, textAlign: 'center' },
  stepRow: { flexDirection: 'row', gap: 12, alignItems: 'flex-start' },
  stepNumber: {
    width: 27,
    height: 27,
    borderRadius: 14,
    backgroundColor: brandSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNumberText: { fontSize: 13, fontWeight: '900', color: brand },
  stepText: { flex: 1, fontSize: 15, lineHeight: 21, color: '#39463D', paddingTop: 3 },
  completedIcon: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: brand,
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
  },
  completedTitle: { fontSize: 30, fontWeight: '900', color: INK, textAlign: 'center' },
  completedSubtitle: { fontSize: 16, lineHeight: 22, color: MUTED, textAlign: 'center' },
  noteQuote: { fontSize: 16, lineHeight: 22, color: '#31533A', textAlign: 'center', fontStyle: 'italic' },
  effortRow: { flexDirection: 'row', gap: 9 },
  effortButton: {
    flex: 1,
    aspectRatio: 1,
    borderRadius: 17,
    borderWidth: 1,
    borderColor: BORDER,
    backgroundColor: '#F7F9F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  effortButtonSelected: { backgroundColor: brand, borderColor: brand },
  effortText: { fontSize: 19, fontWeight: '900', color: INK },
  effortTextSelected: { color: '#fff' },
  weekDaysRow: { flexDirection: 'row', justifyContent: 'space-between' },
  weekDay: { alignItems: 'center', gap: 8, flex: 1 },
  weekdayText: { fontSize: 12, fontWeight: '800', color: MUTED },
  dayCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 1,
    borderColor: BORDER,
    backgroundColor: '#F7F9F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dayCircleDone: { backgroundColor: brand, borderColor: brand },
  dayCircleToday: { borderColor: brand, borderWidth: 2, backgroundColor: brandSoft },
  dayNumber: { fontSize: 15, fontWeight: '800', color: MUTED },
  dayNumberToday: { color: brand },
  legendStack: { gap: 11 },
  legendRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  legendDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: brand },
  legendDotSoft: { backgroundColor: '#A9D8B4' },
  legendText: { flex: 1, fontSize: 14, color: '#39463D' },
  legendDay: { fontSize: 13, color: MUTED, textTransform: 'capitalize' },
  goalTitle: { fontSize: 22, fontWeight: '800', color: INK },
  goalNumber: { color: brand, fontSize: 28 },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  statCard: {
    width: '48%',
    flexGrow: 1,
    backgroundColor: CARD,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 24,
    padding: 18,
    gap: 7,
  },
  statValue: { fontSize: 34, fontWeight: '900', color: INK },
  statLabel: { fontSize: 14, lineHeight: 19, color: MUTED },
  historyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: '#EEF2EE',
  },
  historyIcon: {
    width: 44,
    height: 44,
    borderRadius: 15,
    backgroundColor: brandSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  historyTitle: { fontSize: 16, fontWeight: '800', color: INK },
  historySub: { fontSize: 13, color: MUTED, marginTop: 2, textTransform: 'capitalize' },
  historyNote: { fontSize: 13, color: '#5E7564', marginTop: 3, fontStyle: 'italic' },
  switchRow: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  aboutText: { fontSize: 15, lineHeight: 22, color: '#39463D' },

  pressed: { transform: [{ scale: 0.97 }], opacity: 0.92 },
  tabContent: { gap: 16 },
  openingSplash: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: BG,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
    zIndex: 20,
  },
  openingLogo: {
    width: 104,
    height: 104,
    borderRadius: 34,
    backgroundColor: brand,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: brand,
    shadowOpacity: 0.28,
    shadowRadius: 24,
    shadowOffset: { width: 0, height: 12 },
    elevation: 8,
  },
  openingTitle: { fontSize: 46, fontWeight: '900', color: INK },
  openingSubtitle: { fontSize: 15, color: MUTED, letterSpacing: 0.4 },
  phraseCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
    backgroundColor: '#FFF8E6',
    borderWidth: 1,
    borderColor: '#F3E3B3',
    borderRadius: 20,
    padding: 16,
  },
  phraseText: { flex: 1, fontSize: 16, lineHeight: 22, fontWeight: '700', color: '#5C4A12' },
  levelStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
    backgroundColor: CARD,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 22,
    padding: 16,
  },
  levelBadge: {
    width: 44,
    height: 44,
    borderRadius: 15,
    backgroundColor: brand,
    alignItems: 'center',
    justifyContent: 'center',
  },
  levelBadgeLarge: {
    width: 58,
    height: 58,
    borderRadius: 19,
    backgroundColor: brand,
    alignItems: 'center',
    justifyContent: 'center',
  },
  levelStripTitle: { fontSize: 16, fontWeight: '800', color: INK },
  levelStripSub: { fontSize: 13, lineHeight: 18, color: MUTED, marginTop: 2 },
  celebrationCard: { overflow: 'hidden' },
  confettiLayer: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 2,
  },
  confettiPiece: { position: 'absolute', top: -12, borderRadius: 999 },
  achievementBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: '#FFF4CC',
    borderWidth: 1,
    borderColor: '#F0D98C',
    borderRadius: 18,
    padding: 15,
  },
  achievementBannerTitle: { fontSize: 16, fontWeight: '900', color: '#6B4E00' },
  achievementBannerSub: { fontSize: 13, color: '#8A6D1F', marginTop: 2 },
  shareCard: {
    backgroundColor: '#12351F',
    borderRadius: 30,
    padding: 24,
    gap: 16,
    overflow: 'hidden',
  },
  shareCardTop: { flexDirection: 'row', alignItems: 'center', gap: 11 },
  shareLogo: {
    width: 46,
    height: 46,
    borderRadius: 15,
    backgroundColor: brand,
    alignItems: 'center',
    justifyContent: 'center',
  },
  shareBrand: { fontSize: 21, fontWeight: '900', color: '#fff' },
  shareBrandSub: { fontSize: 12, color: '#B9D8C1' },
  shareStreak: { marginLeft: 'auto', fontSize: 19, fontWeight: '900', color: '#FFD166' },
  shareBig: { fontSize: 34, lineHeight: 38, fontWeight: '900', color: '#fff' },
  sharePhrase: { fontSize: 16, lineHeight: 22, color: '#D9EEDF' },
  shareDays: { flexDirection: 'row', gap: 8 },
  shareDay: {
    flex: 1,
    aspectRatio: 1,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.35)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  shareDayDone: { backgroundColor: brand, borderColor: brand },
  shareDayText: { fontSize: 13, fontWeight: '800', color: '#B9D8C1' },
  shareDayTextDone: { color: '#fff' },
  shareFooter: { fontSize: 12, lineHeight: 17, color: '#B9D8C1' },
  levelHeader: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  challengeDots: { flexDirection: 'row', gap: 9 },
  challengeDot: {
    flex: 1,
    aspectRatio: 1,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: BORDER,
    backgroundColor: '#F4F8F4',
    alignItems: 'center',
    justifyContent: 'center',
  },
  challengeDotDone: { backgroundColor: brand, borderColor: brand },
  achievementsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 11 },
  achievementCard: {
    width: '48%',
    flexGrow: 1,
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderColor: '#F0D98C',
    borderRadius: 20,
    padding: 15,
    gap: 7,
  },
  achievementLocked: { backgroundColor: '#F7F9F6', borderColor: BORDER, opacity: 0.72 },
  achievementTitle: { fontSize: 15, lineHeight: 19, fontWeight: '900', color: INK },
  achievementDescription: { fontSize: 12, lineHeight: 17, color: MUTED },
  monthGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  monthDay: {
    width: '12%',
    aspectRatio: 1,
    borderRadius: 999,
    backgroundColor: '#F4F8F4',
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthDayDone: { backgroundColor: brand },
  monthDayToday: { borderWidth: 2, borderColor: brand, backgroundColor: brandSoft },
  monthDayText: { fontSize: 12, fontWeight: '800', color: MUTED },
  monthDayTextDone: { color: '#fff' },
  colorRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  colorSwatch: {
    width: 48,
    height: 48,
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  colorSwatchSelected: { borderWidth: 3, borderColor: INK },
  phonePreview: {
    backgroundColor: CARD,
    borderWidth: 1,
    borderColor: BORDER,
    borderRadius: 32,
    padding: 22,
    gap: 15,
    shadowColor: '#1B3A24',
    shadowOpacity: 0.08,
    shadowRadius: 22,
    shadowOffset: { width: 0, height: 10 },
    elevation: 4,
  },
  phonePreviewHeader: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  companyLogo: {
    width: 52,
    height: 52,
    borderRadius: 17,
    alignItems: 'center',
    justifyContent: 'center',
  },
  companyLogoText: { fontSize: 24, fontWeight: '900', color: '#fff' },
  companyPreviewName: { fontSize: 19, lineHeight: 23, fontWeight: '900', color: INK },
  companyPreviewSlogan: { fontSize: 13, color: MUTED, marginTop: 2 },
  companyPreviewHello: { fontSize: 28, fontWeight: '900', color: INK, marginTop: 4 },
  companyPreviewMission: { fontSize: 15, color: MUTED, marginTop: -8 },
  companyMissionCard: {
    borderWidth: 1.5,
    borderRadius: 24,
    padding: 19,
    gap: 8,
    backgroundColor: '#FCFDFC',
  },
  companyMissionBadge: { fontSize: 11, fontWeight: '900', letterSpacing: 0.8 },
  companyMissionTitle: { fontSize: 25, lineHeight: 29, fontWeight: '900', color: INK },
  companyMissionSub: { fontSize: 14, color: MUTED },
  companyMissionButton: {
    borderRadius: 16,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 7,
  },
  companyMissionButtonText: { fontSize: 16, fontWeight: '900', color: '#fff' },
  companyPreviewFooter: { fontSize: 12, color: MUTED, textAlign: 'center' },
  studentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderBottomColor: '#EEF2EE',
  },
  studentRank: { width: 24, fontSize: 16, fontWeight: '900', color: MUTED, textAlign: 'center' },
  studentTopRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 10 },
  studentName: { fontSize: 15, fontWeight: '800', color: INK },
  studentStatus: { fontSize: 12, fontWeight: '800' },
  studentTrack: {
    height: 8,
    borderRadius: 999,
    backgroundColor: '#E7EFE7',
    overflow: 'hidden',
    marginTop: 7,
  },
  studentFill: { height: '100%', borderRadius: 999 },
  studentDays: { width: 38, fontSize: 14, fontWeight: '900', color: INK, textAlign: 'right' },
  heroLogoWrap: { alignItems: 'center', marginTop: 18 },
  companyLogoRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  companyLogoHint: { flex: 1, fontSize: 13, lineHeight: 18, color: MUTED },
  applyBrandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    backgroundColor: brandSoft,
    borderRadius: 18,
    padding: 15,
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: BORDER,
    paddingTop: 9,
    paddingBottom: 7,
    paddingHorizontal: 8,
  },
  tabItem: { flex: 1, alignItems: 'center', gap: 3 },
  tabLabel: { fontSize: 12, fontWeight: '700', color: '#8A958D' },
  tabLabelSelected: { color: brand },
  tabDot: { width: 5, height: 5, borderRadius: 3, backgroundColor: brand },
  tabDotPlaceholder: { width: 5, height: 5 },
  });
}
