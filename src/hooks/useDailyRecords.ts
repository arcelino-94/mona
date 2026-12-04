import { useCallback, useEffect, useMemo, useState } from 'react';
import { getDateAndTimeInTimezone } from '../services/conversation.service';
import {
  listActivityLogs,
  listBodyMetricLogs,
  listHydrationLogs,
  listMoodLogs,
  listNutritionLogs,
  listSleepLogs,
  subscribeRecordsChanged,
} from '../services/records.service';
import {
  DEFAULT_TIMEZONE,
  type ActivityLog,
  type BodyMetricLog,
  type HydrationLog,
  type MoodLog,
  type NutritionLog,
  type SleepLog,
} from '../types/mona';
import {
  buildDailyRecordsSnapshot,
  type DailyRecordsSnapshot,
} from '../utils/habitProgress';

export function useDailyRecords(uid: string | undefined, timezone = DEFAULT_TIMEZONE): {
  snapshot: DailyRecordsSnapshot;
  loading: boolean;
  refresh: () => Promise<void>;
} {
  const { dateKey } = getDateAndTimeInTimezone(timezone);
  const [loading, setLoading] = useState(true);
  const [nutritionLogs, setNutritionLogs] = useState<NutritionLog[]>([]);
  const [hydrationLogs, setHydrationLogs] = useState<HydrationLog[]>([]);
  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>([]);
  const [sleepLogs, setSleepLogs] = useState<SleepLog[]>([]);
  const [moodLogs, setMoodLogs] = useState<MoodLog[]>([]);
  const [bodyMetricLogs, setBodyMetricLogs] = useState<BodyMetricLog[]>([]);

  const load = useCallback(async () => {
    if (!uid) {
      setLoading(false);
      return;
    }
    try {
      const [nut, hyd, act, slp, mood, body] = await Promise.all([
        listNutritionLogs(uid, { limitCount: 60 }),
        listHydrationLogs(uid, { limitCount: 60 }),
        listActivityLogs(uid, { limitCount: 60 }),
        listSleepLogs(uid, { limitCount: 30 }),
        listMoodLogs(uid, { limitCount: 30 }),
        listBodyMetricLogs(uid, { limitCount: 30 }),
      ]);
      setNutritionLogs(nut);
      setHydrationLogs(hyd);
      setActivityLogs(act);
      setSleepLogs(slp);
      setMoodLogs(mood);
      setBodyMetricLogs(body);
    } catch {
      // Erros de permissão já têm fallback local em records.service.ts
    } finally {
      setLoading(false);
    }
  }, [uid]);

  useEffect(() => {
    setLoading(true);
    void load();
  }, [load]);

  useEffect(() => {
    if (!uid) return undefined;
    return subscribeRecordsChanged((changedUid) => {
      if (changedUid === uid) {
        void load();
      }
    });
  }, [uid, load]);

  const snapshot = useMemo(
    () =>
      buildDailyRecordsSnapshot({
        dateKey,
        nutritionLogs,
        hydrationLogs,
        activityLogs,
        sleepLogs,
        moodLogs,
        bodyMetricLogs,
      }),
    [
      dateKey,
      nutritionLogs,
      hydrationLogs,
      activityLogs,
      sleepLogs,
      moodLogs,
      bodyMetricLogs,
    ]
  );

  return {
    snapshot,
    loading,
    refresh: load,
  };
}
